import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  getDatabase,
  persistDatabase,
  resetDatabase
} from "../lib/server/db";
import { nextWeeklyReset } from "../lib/utils";

const database = resetDatabase();
const template = database.messages.find((message) => !message.isPinned);
assert.ok(template, "Seed must include an unpinned weekly message");

const expiredId = "test-expired-message";
const pinnedId = "test-preserved-pinned-message";
const futureId = "test-future-message";

database.messages.push(
  {
    ...template,
    id: expiredId,
    body: "This expired row must be permanently purged.",
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    expiresAt: new Date(Date.now() - 1000).toISOString()
  },
  {
    ...template,
    id: pinnedId,
    body: "Pinned system notices survive weekly cleanup.",
    isPinned: true,
    isSystem: true,
    expiresAt: null
  },
  {
    ...template,
    id: futureId,
    body: "This row belongs to the current live week.",
    expiresAt: nextWeeklyReset().toISOString()
  }
);
persistDatabase(database);

const cleaned = getDatabase();
assert.equal(cleaned.messages.some((message) => message.id === expiredId), false);
assert.equal(cleaned.messages.some((message) => message.id === futureId), true);
assert.equal(cleaned.messages.some((message) => message.id === pinnedId), true);
console.log("[PASS] Read-time cleanup removes expired rows and preserves pinned/current rows");

const runtimePath = path.join(process.cwd(), "data", "runtime.json");
const onDisk = JSON.parse(readFileSync(runtimePath, "utf8"));
assert.equal(onDisk.messages.some((message: { id: string }) => message.id === expiredId), false);
assert.equal(onDisk.messages.some((message: { id: string }) => message.id === pinnedId), true);
console.log("[PASS] Expired rows are permanently deleted from persisted storage, not just hidden");

resetDatabase();
const reset = JSON.parse(readFileSync(runtimePath, "utf8"));
assert.equal(reset.users.length, 7);
assert.equal(reset.requests.length, 9);
assert.equal(reset.messages.length, 6);
assert.equal(reset.ratings.length, 6);
const topRated = reset.users.find(
  (user: { id: string }) => user.id === "00000000-0000-4000-8000-000000000002"
);
assert.equal(topRated.ratingCount, 3);
assert.equal(topRated.avgRating, 5);
assert.equal(topRated.rankingScore, 4.8);
const unrated = reset.users.find(
  (user: { id: string }) => user.id === "00000000-0000-4000-8000-000000000004"
);
assert.equal(unrated.ratingCount, 0);
assert.equal(unrated.rankingScore, 4.6);
console.log("[PASS] Runtime resets to the complete seed dataset with rating summaries");
console.log("\n3 storage checks passed.");
