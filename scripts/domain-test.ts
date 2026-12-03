import assert from "node:assert/strict";
import {
  countdownParts,
  currentWeekStart,
  isValidMatric,
  nextWeeklyReset,
  normalizeMatric
} from "../lib/utils";

let checks = 0;
function pass(label: string) {
  checks += 1;
  console.log(`[PASS] ${label}`);
}

assert.equal(normalizeMatric("  esut/2023/104920 "), "ESUT/2023/104920");
assert.equal(normalizeMatric(" unilag-210805\n"), "UNILAG-210805");
pass("Matric IDs normalize with trim + uppercase");

for (const valid of ["ESUT/2023/104920", "UNILAG-210805", "DEMO-TUTOR-001", "TEST-ABC123"]) {
  assert.equal(isValidMatric(valid), true, valid);
}
for (const invalid of ["", "ESUT 2023 104920", "justaschool", "ESUT//2023", "DEMO-"]) {
  assert.equal(isValidMatric(invalid), false, invalid);
}
pass("Campus, demo, and test ID formats validate correctly");

const thursday = new Date("2026-12-03T12:00:00.000Z");
assert.equal(nextWeeklyReset(thursday).toISOString(), "2026-12-06T23:00:00.000Z");
assert.equal(currentWeekStart(thursday).toISOString(), "2026-11-29T23:00:00.000Z");
pass("Ordinary weekday resolves to the surrounding WAT week boundaries");

const justBeforeReset = new Date("2026-12-06T22:59:59.999Z");
assert.equal(nextWeeklyReset(justBeforeReset).toISOString(), "2026-12-06T23:00:00.000Z");
pass("Sunday 23:59:59 WAT resolves to the imminent reset");

const exactReset = new Date("2026-12-06T23:00:00.000Z");
assert.equal(nextWeeklyReset(exactReset).toISOString(), "2026-12-13T23:00:00.000Z");
pass("Exact Monday 00:00 WAT advances strictly to the following week");

for (const date of [
  "2026-01-01T00:00:00Z",
  "2026-06-15T12:34:56Z",
  "2026-12-31T23:59:59Z"
]) {
  const from = new Date(date);
  const reset = nextWeeklyReset(from);
  assert.ok(reset.getTime() > from.getTime());
  const wat = new Date(reset.getTime() + 3600000);
  assert.equal(wat.getUTCDay(), 1);
  assert.equal(wat.getUTCHours(), 0);
  assert.equal(wat.getUTCMinutes(), 0);
  assert.equal(wat.getUTCSeconds(), 0);
}
pass("Every reset is strictly future and lands on Monday 00:00 WAT");

assert.deepEqual(countdownParts(90061000), { days: 1, hours: 1, minutes: 1, seconds: 1 });
assert.deepEqual(countdownParts(-500), { days: 0, hours: 0, minutes: 0, seconds: 0 });
pass("Countdown formatting handles normal and expired intervals");

console.log(`\n${checks} domain checks passed.`);
