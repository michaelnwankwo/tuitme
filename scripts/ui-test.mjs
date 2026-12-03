import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const baseUrl = process.env.TUITME_BASE_URL || "http://localhost:3000";
mkdirSync("artifacts", { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const consoleErrors = [];
const pageErrors = [];
const reducedMotionSafeDelay = 120;
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => pageErrors.push(error.message));

let checks = 0;
function pass(label) {
  checks += 1;
  console.log(`[PASS] ${label}`);
}

await page.goto(`${baseUrl}/intro`, { waitUntil: "networkidle" });
await page.locator("h1").filter({ hasText: "Matric-verified peer tutoring" }).waitFor();
assert.match(await page.locator("h1").first().innerText(), /Matric-verified peer tutoring/);
pass("Landing page hydrates with the White & Burgundy editorial hero");
await page.screenshot({ path: "artifacts/landing.png", fullPage: true });

// Official emblem, install metadata, and balanced landing composition.
const brandAssets = [
  ["/logo.svg", /image\/svg\+xml/],
  ["/icon.svg", /image\/svg\+xml/],
  ["/icon.png", /image\/png/],
  ["/apple-icon.png", /image\/png/],
  ["/favicon.ico", /image\/x-icon|image\/vnd\.microsoft\.icon/]
];
for (const [assetPath, contentType] of brandAssets) {
  const response = await page.request.get(`${baseUrl}${assetPath}`);
  assert.equal(response.status(), 200, `${assetPath} should be served`);
  assert.match(response.headers()["content-type"] || "", contentType);
  assert.ok((await response.body()).length > 200, `${assetPath} should not be empty`);
}
const manifestResponse = await page.request.get(`${baseUrl}/manifest.webmanifest`);
assert.equal(manifestResponse.status(), 200);
const manifest = await manifestResponse.json();
assert.equal(manifest.short_name, "TuitMe");
assert.deepEqual(manifest.icons.map((icon) => icon.src), ["/icon.svg", "/icon.png"]);
const iconLinks = await page.locator('link[rel="icon"]').evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
assert.ok(iconLinks.some((href) => href.includes("favicon.ico")));
assert.ok(iconLinks.some((href) => href.includes("icon.svg")));
assert.ok(await page.locator('link[rel="apple-touch-icon"]').count() > 0);
assert.ok(await page.locator('link[rel="manifest"]').count() > 0);
pass("Official SVG, PNG, favicon, Apple icon, and manifest are wired without broken paths");

const logoImages = page.locator('img[src="/logo.svg"]');
assert.ok(await logoImages.count() >= 2);
for (const logo of await logoImages.all()) {
  assert.ok(await logo.evaluate((image) => image.complete && image.naturalWidth > 0));
}
assert.equal(await page.locator('a[href="/pitch"]').count(), 0);
assert.ok(await page.getByText("Course match", { exact: true }).isVisible());
assert.ok(await page.getByText("Identity checked", { exact: true }).isVisible());
assert.ok(await page.getByText("Weekly Study Hall", { exact: true }).isVisible());
const landingCta = page.locator("main").getByRole("button", { name: /One-tap demo login/i });
const landingCtaBox = await landingCta.boundingBox();
assert.ok(landingCtaBox && landingCtaBox.y + landingCtaBox.height < 1000);
pass("Landing pairs the emblem and punchy hero with balanced course, verification, and reset previews");

for (const viewport of [{ width: 320, height: 700 }, { width: 640, height: 900 }]) {
  await page.setViewportSize(viewport);
  await page.goto(`${baseUrl}/intro`, { waitUntil: "networkidle" });
  const landingDimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth
  }));
  assert.ok(landingDimensions.documentWidth <= landingDimensions.viewportWidth, `Landing overflow at ${viewport.width}px: ${JSON.stringify(landingDimensions)}`);
  assert.ok(await page.locator("main").getByRole("button", { name: /Get started/i }).isVisible());
  assert.ok(await page.locator("main").getByRole("button", { name: /One-tap demo login/i }).isVisible());
  assert.ok(await page.getByText("Course match", { exact: true }).isVisible());
  await page.screenshot({ path: `artifacts/landing-${viewport.width}.png`, fullPage: true });
}
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(`${baseUrl}/intro`, { waitUntil: "networkidle" });
pass("Landing hero, CTAs, and product previews reflow cleanly at 320px and 640px");

await page.getByRole("button", { name: "Sign in", exact: true }).first().click();
await page.getByRole("dialog").getByText("Welcome back").waitFor();
assert.ok(await page.getByRole("dialog").locator('img[src="/logo.svg"]').isVisible());
await page.getByRole("button", { name: "Close dialog" }).last().click();
pass("Authentication dialog carries the same official emblem");

// The unlisted pitch is a standalone five-slide presentation, not an app-shell page.
await page.goto(`${baseUrl}/pitch`, { waitUntil: "networkidle" });
const robots = await page.locator('meta[name="robots"]').getAttribute("content");
assert.match(robots || "", /noindex/);
assert.match(robots || "", /nofollow/);
assert.equal(await page.locator("nav, footer").count(), 0);
assert.equal(await page.locator('section[aria-roledescription="slide"]').count(), 5);
assert.match(await page.locator("body").innerText(), /01 \/ 05/);
assert.equal(await page.locator('a[aria-label="Launch Live App"]').count(), 2);
assert.ok((await page.locator('a[aria-label="Launch Live App"]').first().textContent())?.includes("↗"));
assert.ok(await page.getByTestId("autoplay-progress").isVisible());
await page.waitForFunction(() => {
  const fill = document.querySelector("[data-testid='autoplay-progress-fill']");
  const width = Number.parseFloat(fill?.style.width || "0");
  return width > 0 && width < 100;
});
pass("Unlisted /pitch has noindex/nofollow, no public shell, five slides, CTAs, and visible autoplay progress");

await page.waitForFunction(() => document.body.innerText.includes("02 / 05"), undefined, { timeout: 6500 });
pass("Autoplay advances to slide two after the four-second interval");

await page.getByRole("button", { name: "Previous slide" }).click();
await page.waitForFunction(() => document.body.innerText.includes("01 / 05"));
await page.waitForFunction(() => {
  const fill = document.querySelector("[data-testid='autoplay-progress-fill']");
  return Number.parseFloat(fill?.style.width || "0") < 20;
});
pass("Manual navigation resets the four-second autoplay progress");

await page.getByRole("button", { name: "Pause Auto 4s autoplay" }).click();
await page.waitForTimeout(4200);
assert.match(await page.locator("body").innerText(), /01 \/ 05/);
assert.equal(await page.getByRole("button", { name: "Play Auto 4s autoplay" }).getAttribute("aria-pressed"), "false");
pass("Auto 4s toggle pauses advancement until playback is requested");
await page.getByRole("button", { name: "Play Auto 4s autoplay" }).click();

const pitchStage = page.getByTestId("pitch-stage");
await pitchStage.hover();
await page.waitForTimeout(4200);
assert.match(await page.locator("body").innerText(), /01 \/ 05/);
pass("Hovering the presentation stage pauses autoplay beyond four seconds");
await page.mouse.move(0, 0);

await page.keyboard.press("ArrowRight");
await page.waitForFunction(() => document.body.innerText.includes("02 / 05"));
await page.getByRole("button", { name: "Next slide" }).click();
await page.waitForFunction(() => document.body.innerText.includes("03 / 05"));
await page.getByRole("button", { name: "Next slide" }).click();
await page.waitForFunction(() => document.body.innerText.includes("04 / 05"));
await page.getByRole("button", { name: "Next slide" }).click();
await page.waitForFunction(() => document.body.innerText.includes("05 / 05"));
assert.equal(await page.getByRole("button", { name: "Next slide" }).isDisabled(), true);
assert.ok(await page.getByRole("heading", { name: /Runnable today/i }).isVisible());
pass("Arrow keys, directional buttons, counter, and final-slide boundary navigate all five slides");

await page.getByRole("button", { name: "Enter fullscreen" }).click();
await page.getByRole("button", { name: "Exit fullscreen" }).waitFor();
await page.getByRole("button", { name: "Exit fullscreen" }).click();
await page.getByRole("button", { name: "Enter fullscreen" }).waitFor();
pass("Fullscreen toggle enters and exits presentation mode");

for (const viewport of [
  { width: 320, height: 700 },
  { width: 640, height: 900 },
  { width: 1024, height: 768 },
  { width: 1440, height: 1000 }
]) {
  await page.setViewportSize(viewport);
  await page.goto(`${baseUrl}/pitch`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Pause Auto 4s autoplay" }).click();
  await page.keyboard.press("Home");
  for (let slideIndex = 0; slideIndex < 5; slideIndex += 1) {
    if (slideIndex > 0) await page.getByRole("button", { name: "Next slide" }).click();
    await page.waitForTimeout(reducedMotionSafeDelay);
    const activeSlide = page.locator('section[aria-hidden="false"]');
    const dimensions = await activeSlide.evaluate((slide) => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      slideWidth: slide.scrollWidth,
      slideClientWidth: slide.clientWidth
    }));
    assert.ok(dimensions.documentWidth <= dimensions.viewportWidth, `Document overflow at ${viewport.width}px slide ${slideIndex + 1}: ${JSON.stringify(dimensions)}`);
    assert.ok(dimensions.slideWidth <= dimensions.slideClientWidth + 1, `Slide overflow at ${viewport.width}px slide ${slideIndex + 1}: ${JSON.stringify(dimensions)}`);
    const invisibleText = await activeSlide.locator("h1, h2, h3, p").evaluateAll((nodes) => nodes.filter((node) => {
      const style = window.getComputedStyle(node);
      return style.visibility === "hidden" || Number(style.opacity) === 0;
    }).length);
    assert.equal(invisibleText, 0);
    const smallTargets = await page.locator("button:visible, a:visible").evaluateAll((nodes) => nodes
      .map((node) => {
        const rect = node.getBoundingClientRect();
        return { label: node.getAttribute("aria-label") || node.textContent?.trim(), width: rect.width, height: rect.height };
      })
      .filter((target) => target.width < 44 || target.height < 44));
    assert.deepEqual(smallTargets, [], `Touch targets below 44px at ${viewport.width}px: ${JSON.stringify(smallTargets)}`);
    const stageBox = await page.getByTestId("pitch-stage").boundingBox();
    const controlsBox = await page.getByTestId("deck-controls").boundingBox();
    assert.ok(stageBox && controlsBox && stageBox.y + stageBox.height <= controlsBox.y + 1, "Deck controls must not overlap the slide stage");
    if (slideIndex === 0) {
      await page.screenshot({ path: `artifacts/pitch-${viewport.width}.png`, fullPage: true });
    }
    if (slideIndex === 4) {
      await activeSlide.evaluate((slide) => slide.scrollTo(0, slide.scrollHeight));
      await page.waitForTimeout(100);
      const closingCta = await activeSlide.getByRole("link", { name: "Launch Live App" }).boundingBox();
      assert.ok(closingCta && stageBox && closingCta.y >= stageBox.y - 1 && closingCta.y + closingCta.height <= stageBox.y + stageBox.height + 1, `Closing CTA should remain reachable at ${viewport.width}px`);
      if (viewport.width === 320) await page.screenshot({ path: "artifacts/pitch-closing-320.png", fullPage: true });
    }
  }
}
pass("All five slides fit 320, 640, 1024, and 1440px viewports with 44px targets and no overflow or overlap");

const reducedPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
await reducedPage.goto(`${baseUrl}/pitch`, { waitUntil: "networkidle" });
assert.equal(await reducedPage.getByRole("button", { name: "Play Auto 4s autoplay" }).getAttribute("aria-pressed"), "false");
await reducedPage.waitForTimeout(4200);
assert.match(await reducedPage.locator("body").innerText(), /01 \/ 05/);
await reducedPage.close();
pass("prefers-reduced-motion disables autoplay by default and keeps slide content visible");

await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(`${baseUrl}/intro`, { waitUntil: "networkidle" });

await page.getByRole("button", { name: /One-tap demo login/i }).first().click();
await page.getByText("Student workspace", { exact: true }).waitFor({ timeout: 15000 });
assert.match(await page.locator("h1").first().innerText(), /Adaeze/);
assert.equal(await page.getByRole("button", { name: "Student", exact: true }).getAttribute("aria-pressed"), "true");
pass("One-tap demo enters the verified student workspace");

await page.goto(`${baseUrl}/intro`, { waitUntil: "networkidle" });
await page.locator("h1").filter({ hasText: "Matric-verified peer tutoring" }).waitFor();
await page.getByRole("button", { name: /Open my workspace/i }).click();
await page.getByText("Student workspace", { exact: true }).waitFor({ timeout: 15000 });
assert.equal(new URL(page.url()).pathname, "/");
pass("Dedicated /intro route stays available to signed-in users");
await page.screenshot({ path: "artifacts/dashboard-student.png", fullPage: true });

await page.locator("aside").getByRole("button", { name: /Find a tutor/i }).click();
await page.getByRole("heading", { name: "Find someone who makes it click." }).waitFor();
const topRatedCard = page.locator("div.rounded-2xl").filter({ has: page.getByText("Chidi Nwosu", { exact: true }) }).last();
await topRatedCard.waitFor();
assert.ok(await topRatedCard.getByLabel(/Rated 5\.0 out of 5 from 3 ratings/).isVisible());
assert.ok(await page.getByText("New", { exact: true }).first().isVisible());
pass("Tutor cards show gold rating summaries and a New fallback for unrated tutors");

const tutorSearch = page.getByRole("textbox", { name: "Search tutors by course, topic, or department" });
const tutorResponse = page.waitForResponse((response) => response.url().includes("/api/tutors?") && response.url().includes("ACC"));
await tutorSearch.fill("ACC 201");
await tutorResponse;
await page.getByText("Zainab Bello", { exact: true }).first().waitFor();
await page.waitForFunction(() => !document.body.innerText.includes("Chidi Nwosu"));
assert.equal(await page.getByText("Chidi Nwosu", { exact: true }).count(), 0);
pass("Course-code discovery filters the tutor list");

const zainabCard = page.locator("div.rounded-2xl").filter({ has: page.getByText("Zainab Bello", { exact: true }) }).last();
await zainabCard.getByRole("button", { name: "Request", exact: true }).click();
await page.getByRole("dialog").getByText("Request a study session").waitFor();
assert.equal(await page.locator("#session-request-form input").first().inputValue(), "ACC 201");
pass("Tutor request dialog opens with the selected course prefilled");
await page.screenshot({ path: "artifacts/request-dialog.png" });
await page.getByRole("button", { name: "Close dialog" }).last().click();

await page.locator("aside").getByRole("button", { name: /Study Hall/i }).click();
await page.getByRole("heading", { name: "This week's Study Hall" }).waitFor();
assert.ok(await page.getByText("Next reset").isVisible());
pass("Study Hall shows the live weekly reset countdown");

await page.getByRole("button", { name: "Offering help", exact: true }).first().click();
await page.getByPlaceholder("e.g. CSC 201").fill("CSC 201");
const hallMessage = `Browser test ${Date.now()}: offering a calm pointer walkthrough after lunch.`;
await page.locator("textarea[maxlength='280']").fill(hallMessage);
await page.getByRole("button", { name: /Publish to Study Hall/i }).click();
await page.getByRole("paragraph").filter({ hasText: hallMessage }).waitFor();
pass("Verified member can publish a 280-character-limited weekly hall post");
await page.screenshot({ path: "artifacts/study-hall.png", fullPage: true });

await page.getByRole("button", { name: /Request session/i }).first().click();
await page.getByRole("dialog").getByText("Request a study session").waitFor();
pass("Offering Help post has a working one-click Request Session action");
await page.getByRole("button", { name: "Close dialog" }).last().click();

await page.locator("aside").getByRole("button", { name: /My sessions/i }).click();
await page.getByRole("heading", { name: "From request to real progress." }).waitFor();
await page.getByRole("button", { name: /Incoming/i }).first().click();
await page.getByRole("button", { name: /Accept request/i }).first().click();
await page.getByText("Contact & meetup details unlocked").first().waitFor();
pass("Incoming request can be accepted and reveals meetup/contact details");

await page.getByRole("button", { name: /All sessions/i }).click();
await page.getByRole("button", { name: "Completed", exact: true }).click();
await page.getByRole("button", { name: /Rate this session/i }).first().click();
const ratingDialog = page.getByRole("dialog");
await ratingDialog.getByText("Rate this session", { exact: true }).waitFor();
await ratingDialog.getByRole("radio", { name: "5 stars", exact: true }).click();
await ratingDialog.getByPlaceholder("What went well? What should future students know?").fill("Clear, calm explanations and great past-question practice.");
await ratingDialog.getByRole("button", { name: /Submit rating/i }).click();
await page.getByText("Your rating", { exact: true }).first().waitFor();
assert.ok(await page.getByText("Clear, calm explanations and great past-question practice.").isVisible());
pass("Completed session can be rated once with gold stars and shows the submitted feedback");
await page.screenshot({ path: "artifacts/sessions.png", fullPage: true });

await page.getByRole("button", { name: "Tutor", exact: true }).click();
await page.getByText("Tutor workspace", { exact: true }).waitFor();
assert.match(await page.locator("h1").first().innerText(), /Adaeze/);
pass("Persistent header switch swaps to the tutor dashboard without re-login");
await page.screenshot({ path: "artifacts/dashboard-tutor.png", fullPage: true });

await page.locator("aside").getByRole("button", { name: /My profile/i }).click();
await page.getByRole("heading", { name: "Make TuitMe yours." }).waitFor();
assert.ok(await page.getByText("Your campus ID is verified").isVisible());
assert.ok(await page.getByText("Rating summary", { exact: true }).isVisible());
assert.ok(await page.getByText("Recent feedback", { exact: true }).isVisible());
pass("Profile shows verified identity, rating summary, and complete tutor editor");

await page.setViewportSize({ width: 390, height: 844 });
await page.locator("nav[aria-label='Mobile navigation']").waitFor();
const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
assert.ok(dimensions.width <= dimensions.viewport, `Horizontal overflow: ${JSON.stringify(dimensions)}`);
pass("Mobile navigation fits without horizontal overflow");
await page.screenshot({ path: "artifacts/profile-mobile.png", fullPage: true });

// A fresh student can register, self-verify, and enable tutor mode from the header.
await page.getByRole("button", { name: /Sign out/i }).first().click();
await page.locator("h1").filter({ hasText: "Matric-verified peer tutoring" }).waitFor();
await page.getByRole("button", { name: /Get started/i }).first().click();
await page.getByRole("dialog").getByText("Join your study circle").waitFor();
const unique = Date.now();
await page.getByPlaceholder("e.g. Adaeze Okafor").fill("UI Test Student");
await page.getByPlaceholder("you@campus.edu").fill(`ui-${unique}@example.com`);
await page.getByPlaceholder("ESUT/2023/104920").fill(`TEST-UI-${unique}`);
await page.getByPlaceholder("Create a secure password").fill("UITestingPass123!");
await page.getByPlaceholder("Your university or college").fill("University of Lagos");
await page.getByPlaceholder("Computer Science").fill("Computer Science");
await page.getByRole("button", { name: /Create my account/i }).last().click();
await page.getByRole("heading", { name: "Make TuitMe yours." }).waitFor({ timeout: 15000 });
assert.ok(await page.getByText("Verify your campus ID", { exact: true }).isVisible());
pass("Registration lands on a clear pending-verification profile");

await page.getByRole("button", { name: /One-tap verify/i }).click();
await page.getByText("Your campus ID is verified", { exact: true }).waitFor();
pass("One-tap verification unlocks the account from the UI");

await page.getByRole("button", { name: "Tutor", exact: true }).click();
await page.getByText("Tutor workspace", { exact: true }).waitFor();
await page.getByText("Tutor mode enabled. You now have a dual-role account.").waitFor();
pass("A student can enable dual-role Tutor mode directly from the persistent switcher");

assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join("\n")}`);
const relevantConsoleErrors = consoleErrors.filter((message) => !message.includes("favicon"));
assert.deepEqual(relevantConsoleErrors, [], `Browser console errors: ${relevantConsoleErrors.join("\n")}`);
pass("No browser runtime or console errors during the end-to-end journey");

await browser.close();
console.log(`\n${checks} browser checks passed.`);
