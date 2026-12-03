import assert from "node:assert/strict";

const baseUrl = process.env.TUITME_BASE_URL || "http://localhost:3000";
let sessionCookie = "";
let checks = 0;

function pass(label) {
  checks += 1;
  console.log(`[PASS] ${label}`);
}

async function request(path, { method = "GET", body, authenticated = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (authenticated && sessionCookie) headers.Cookie = sessionCookie;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) sessionCookie = setCookie.split(";")[0];
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

function expectStatus(actual, expected, label, detail) {
  assert.equal(actual, expected, `${label}: ${JSON.stringify(detail)}`);
  pass(label);
}

function futureDate(days = 3) {
  const date = new Date(Date.now() + days * 86400000);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Public shell and anonymous session.
const home = await fetch(`${baseUrl}/`);
assert.equal(home.status, 200);
assert.match(await home.text(), /TuitMe/);
pass("Landing page renders");

sessionCookie = "";
let result = await request("/api/auth/me", { authenticated: false });
expectStatus(result.status, 200, "Anonymous session endpoint is reachable", result.data);
assert.equal(result.data.user, null);
pass("Anonymous visitor has no user session");

// One-tap demo login and privacy-safe discovery.
result = await request("/api/auth/demo", { method: "POST" });
expectStatus(result.status, 200, "One-tap demo login", result.data);
assert.equal(result.data.user.fullName, "Adaeze Okafor");
assert.equal(result.data.user.verificationStatus, "verified");
assert.ok(sessionCookie.startsWith("tuitme_session="));
pass("Demo identity and HTTP-only session cookie are issued");

result = await request("/api/tutors?q=MTH%20201");
expectStatus(result.status, 200, "Tutor discovery is available to verified demo user", result.data);
assert.ok(result.data.tutors.length >= 1);
assert.ok(result.data.tutors.every((tutor) => tutor.verificationStatus === "verified"));
assert.ok(result.data.tutors.every((tutor) => !("email" in tutor) && !("matricNo" in tutor)));
pass("Discovery excludes email and matric ID from public profiles");

result = await request("/api/tutors");
expectStatus(result.status, 200, "Top-rated tutor ranking is available", result.data);
const rankingScores = result.data.tutors.map((tutor) => tutor.rankingScore);
assert.deepEqual(
  rankingScores,
  [...rankingScores].sort((a, b) => b - a),
  "Tutors are sorted by Bayesian ranking score descending"
);
const topRated = result.data.tutors[0];
assert.equal(topRated.fullName, "Chidi Nwosu");
assert.ok(topRated.ratingCount >= 3);
assert.ok(topRated.rankingScore > result.data.tutors.find((tutor) => tutor.fullName === "Zainab Bello").rankingScore);
assert.ok(result.data.tutors.filter((tutor) => tutor.ratingCount === 0).every((tutor) => tutor.rankingScore === 4.6));
pass("Consistent tutors rank first and unrated tutors keep the New baseline");

result = await request("/api/hall");
expectStatus(result.status, 200, "Weekly Study Hall loads", result.data);
assert.ok(result.data.messages.some((message) => message.isPinned));
assert.ok(result.data.messages.every((message) => message.body.length <= 280));
const reset = new Date(result.data.resetAt);
assert.equal(reset.getUTCDay(), 0, "Monday 00:00 WAT is Sunday 23:00 UTC");
assert.equal(reset.getUTCHours(), 23);
assert.ok(result.data.messages.filter((message) => !message.isPinned).every((message) => message.expiresAt === result.data.resetAt));
pass("Hall countdown reset is Monday 00:00 WAT and all weekly posts share the boundary");

result = await request("/api/hall", {
  method: "POST",
  body: { kind: "shoutout", courseCode: "", body: "x".repeat(281) }
});
expectStatus(result.status, 400, "Study Hall rejects posts over 280 characters", result.data);

result = await request("/api/hall", {
  method: "POST",
  body: { kind: "offering_help", courseCode: "CSC 201", body: "Integration test: offering a focused pointer review for anyone preparing for the lab." }
});
expectStatus(result.status, 201, "Verified member can publish a tagged hall post", result.data);
assert.equal(result.data.message.expiresAt, result.data.resetAt);
pass("New hall post expires at the current weekly boundary");

// Registration, unique normalized matric ID, pending access and self-verification.
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const testEmail = `tester-${suffix}@example.com`;
const testMatric = `TEST-${suffix}`;
const registration = {
  fullName: "Integration Tester",
  email: testEmail,
  password: "TestingPass123!",
  matricNo: testMatric.toLowerCase(),
  institution: "Enugu State University of Science and Technology",
  department: "Computer Science",
  level: "300 Level",
  role: "student"
};

result = await request("/api/auth/register", { method: "POST", body: registration });
expectStatus(result.status, 201, "New campus account registration", result.data);
assert.equal(result.data.user.matricNo, testMatric);
assert.equal(result.data.user.verificationStatus, "pending");
assert.equal(result.data.user.role, "student");
pass("Matric ID is normalized to UPPER(TRIM(...)) on registration");

result = await request("/api/hall");
expectStatus(result.status, 403, "Pending account cannot read verified-only Study Hall", result.data);

result = await request("/api/auth/register", {
  method: "POST",
  body: { ...registration, email: `duplicate-${suffix}@example.com` }
});
expectStatus(result.status, 409, "Duplicate normalized matric ID is rejected", result.data);

result = await request("/api/profile/verify", { method: "POST" });
expectStatus(result.status, 200, "One-tap local verification", result.data);
assert.equal(result.data.user.verificationStatus, "verified");
assert.equal(result.data.method, "demo-id");
pass("Verified status is persisted");

result = await request("/api/profile", {
  method: "PATCH",
  body: {
    role: "both",
    bio: "I help with programming fundamentals and enjoy learning advanced mathematics from peers.",
    subjects: ["csc 201", "MTH 201"],
    meetupModes: ["online", "in_person"],
    campusSpot: "Main Library · Test Desk",
    rateType: "free",
    hourlyRate: null,
    isAvailable: true
  }
});
expectStatus(result.status, 200, "Dual-role tutor profile update", result.data);
assert.equal(result.data.user.role, "both");
assert.deepEqual(result.data.user.subjects, ["CSC 201", "MTH 201"]);
pass("Subject tags are normalized and tutor capabilities are saved");

// Find Chidi and exercise the request state machine.
result = await request("/api/tutors?q=Chidi");
const chidi = result.data.tutors.find((tutor) => tutor.fullName === "Chidi Nwosu");
assert.ok(chidi);
const requestPayload = {
  tutorId: chidi.id,
  courseCode: "MTH 201",
  topic: "Integration by parts",
  mode: "online",
  message: "I need help choosing u and dv in past questions.",
  preferredDate: futureDate(3),
  preferredTime: "15:00",
  durationMinutes: 60
};

result = await request("/api/requests", { method: "POST", body: requestPayload });
expectStatus(result.status, 201, "Student creates a session request", result.data);
const matchId = result.data.request.id;
assert.equal(result.data.request.status, "pending");
assert.equal(result.data.request.contact, null);
pass("Pending request does not reveal contact details");

result = await request("/api/requests", { method: "POST", body: requestPayload });
expectStatus(result.status, 409, "Duplicate pending request is rejected", result.data);

result = await request("/api/requests", { method: "PATCH", body: { id: matchId, action: "accept" } });
expectStatus(result.status, 409, "Requester cannot accept their own pending request", result.data);

// Sign in as the tutor to accept.
result = await request("/api/auth/login", {
  method: "POST",
  body: { email: "chidi@tuitme.app", password: "DemoPass123!" }
});
expectStatus(result.status, 200, "Seeded tutor can sign in", result.data);

result = await request("/api/requests", {
  method: "PATCH",
  body: { id: matchId, action: "accept", responseNote: "Accepted. Bring one past question." }
});
expectStatus(result.status, 200, "Tutor accepts pending request", result.data);
assert.equal(result.data.request.status, "accepted");
assert.equal(result.data.request.contact.email, testEmail);
pass("Acceptance reveals the counterpart contact to participants");

// Sign back in as requester, inspect contact, and complete.
result = await request("/api/auth/login", {
  method: "POST",
  body: { email: testEmail, password: registration.password }
});
expectStatus(result.status, 200, "Requester can sign back in", result.data);

result = await request("/api/requests");
const accepted = result.data.requests.find((request) => request.id === matchId);
assert.equal(accepted.status, "accepted");
assert.equal(accepted.contact.email, "chidi@tuitme.app");
pass("Requester sees tutor contact only after acceptance");

result = await request("/api/requests", { method: "PATCH", body: { id: matchId, action: "complete" } });
expectStatus(result.status, 200, "Accepted session can be completed", result.data);
assert.equal(result.data.request.status, "completed");

// Completed-session ratings: authentic, unique, and reflected in ranking.
result = await request(`/api/ratings?tutorId=${chidi.id}`);
expectStatus(result.status, 200, "Tutor rating summary is readable", result.data);
const ratingsBefore = result.data.summary.ratingCount;

result = await request("/api/ratings", {
  method: "POST",
  body: { requestId: matchId, stars: 6, note: "Too many stars" }
});
expectStatus(result.status, 400, "Rating rejects stars outside 1-5", result.data);

result = await request("/api/ratings", {
  method: "POST",
  body: { requestId: matchId, stars: 5, note: "Clear explanations and great past-question practice." }
});
expectStatus(result.status, 201, "Requester can rate a completed session", result.data);
assert.equal(result.data.rating.stars, 5);
assert.equal(result.data.rating.requestId, matchId);
assert.equal(result.data.summary.ratingCount, ratingsBefore + 1);

result = await request("/api/ratings", {
  method: "POST",
  body: { requestId: matchId, stars: 4, note: "Duplicate attempt" }
});
expectStatus(result.status, 409, "One rating per completed session is enforced", result.data);

result = await request(`/api/ratings?tutorId=${chidi.id}`);
expectStatus(result.status, 200, "Rating summary refreshes after submission", result.data);
assert.equal(result.data.summary.ratingCount, ratingsBefore + 1);
assert.ok(result.data.summary.avgRating >= 1 && result.data.summary.avgRating <= 5);
assert.ok(result.data.summary.rankingScore > 0 && result.data.summary.rankingScore <= 5);
assert.ok(result.data.ratings.some((rating) => rating.requestId === matchId));
pass("Tutor summary and recent feedback include the new rating");

result = await request("/api/requests");
const ratedRequest = result.data.requests.find((request) => request.id === matchId);
assert.equal(ratedRequest.rating.stars, 5);
assert.equal(ratedRequest.rating.note, "Clear explanations and great past-question practice.");
pass("Student can view the submitted rating on the completed session");

result = await request("/api/requests", { method: "POST", body: requestPayload });
expectStatus(result.status, 201, "Student can request another session", result.data);
const pendingMatchId = result.data.request.id;
result = await request("/api/ratings", {
  method: "POST",
  body: { requestId: pendingMatchId, stars: 5, note: "Too early" }
});
expectStatus(result.status, 409, "Pending sessions cannot be rated before completion", result.data);

result = await request("/api/auth/login", {
  method: "POST",
  body: { email: "chidi@tuitme.app", password: "DemoPass123!" }
});
expectStatus(result.status, 200, "Seeded tutor can sign in for rating authorization check", result.data);
result = await request("/api/ratings", {
  method: "POST",
  body: { requestId: matchId, stars: 5, note: "Self-rating attempt" }
});
expectStatus(result.status, 403, "Tutor cannot rate their own session as the student", result.data);

result = await request("/api/auth/login", {
  method: "POST",
  body: { email: testEmail, password: registration.password }
});
expectStatus(result.status, 200, "Requester signs back in after rating checks", result.data);

result = await request("/api/ratings", { authenticated: false });
expectStatus(result.status, 401, "Anonymous visitors cannot read ratings", result.data);

result = await request("/api/requests", { method: "PATCH", body: { id: matchId, action: "accept" } });
expectStatus(result.status, 409, "Completed request cannot transition back to accepted", result.data);

result = await request("/api/auth/logout", { method: "POST" });
expectStatus(result.status, 200, "Logout clears the session", result.data);
result = await request("/api/auth/me");
assert.equal(result.data.user, null);
pass("Logged-out browser returns to anonymous state");

console.log(`\n${checks} integration checks passed.`);
