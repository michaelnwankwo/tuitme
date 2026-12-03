import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const baseUrl = process.env.TUITME_BASE_URL || "http://localhost:3000";
mkdirSync("artifacts", { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const consoleErrors = [];
const pageErrors = [];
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
await page.getByRole("textbox", { name: "Search tutors by course, topic, or department" }).fill("ACC 201");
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
await page.locator("textarea[maxlength='280']").fill("Browser test: offering a calm pointer walkthrough after lunch.");
await page.getByRole("button", { name: /Publish to Study Hall/i }).click();
await page.getByText("Browser test: offering a calm pointer walkthrough after lunch.").waitFor();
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
await page.screenshot({ path: "artifacts/sessions.png", fullPage: true });

await page.getByRole("button", { name: "Tutor", exact: true }).click();
await page.getByText("Tutor workspace", { exact: true }).waitFor();
assert.match(await page.locator("h1").first().innerText(), /Adaeze/);
pass("Persistent header switch swaps to the tutor dashboard without re-login");
await page.screenshot({ path: "artifacts/dashboard-tutor.png", fullPage: true });

await page.locator("aside").getByRole("button", { name: /My profile/i }).click();
await page.getByRole("heading", { name: "Make TuitMe yours." }).waitFor();
assert.ok(await page.getByText("Your campus ID is verified").isVisible());
pass("Profile shows verified identity and complete tutor editor");

await page.setViewportSize({ width: 390, height: 844 });
await page.locator("nav[aria-label='Mobile navigation']").waitFor();
const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
assert.ok(dimensions.width <= dimensions.viewport, `Horizontal overflow: ${JSON.stringify(dimensions)}`);
pass("Mobile navigation fits without horizontal overflow");
await page.screenshot({ path: "artifacts/profile-mobile.png", fullPage: true });

// A fresh student can register, self-verify, and enable tutor mode from the header.
await page.getByRole("button", { name: /Sign out/i }).first().click();
await page.locator("h1").filter({ hasText: "Matric-verified peer tutoring" }).waitFor();
await page.getByRole("button", { name: /Create your account/i }).first().click();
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
