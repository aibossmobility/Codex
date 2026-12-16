import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { decideExecutiveAction, ensureExecutiveActionQueueTables } from "./executive-action-queue-store";
import { queueWorkerAssignment } from "./ai-boss-worker-assignments";
import { runCloudWorkerOnce } from "./ai-boss-worker-cloud-runner";

const db = new Database(":memory:");
db.pragma("foreign_keys=OFF");
ensureExecutiveActionQueueTables(db);

const request = {
  project: "papa-life" as const,
  role: "seo-website" as const,
  instruction: "Check the https://papalifecoach.com website links and prepare a read-only SEO report",
  request_id: randomUUID(),
};
const queued = queueWorkerAssignment(db, request);
decideExecutiveAction(db, Number(queued.id), {
  decision: "approve",
  note: "Synthetic isolated cloud handoff approval",
});

let attempts = 0;
const transientThenSuccess = async () => {
  attempts++;
  if (attempts === 1) throw new Error("synthetic transient network failure");
  return new Response("ok", { status: 200, headers: { "content-type": "text/html" } });
};

await assert.rejects(
  runCloudWorkerOnce(db, transientThenSuccess),
  /synthetic transient network failure/,
);
assert.equal((await runCloudWorkerOnce(db, transientThenSuccess)).status, "empty",
  "active lease prevents a duplicate immediate execution");

db.prepare("UPDATE ai_boss_worker_relay_claims SET expires_at=datetime('now','-1 minute') WHERE action_id=?")
  .run(queued.id);
const retried = await runCloudWorkerOnce(db, transientThenSuccess);
assert.equal(retried.status, "completed");
assert.equal(attempts, 2, "only the failed attempt and one retry executed");
assert.equal((db.prepare("SELECT status FROM executive_actions WHERE id=?").get(queued.id) as any).status, "completed");
assert.equal((db.prepare("SELECT count(*) AS count FROM executive_actions").get() as any).count, 1,
  "retry did not create a duplicate action");
assert.equal((await runCloudWorkerOnce(db, transientThenSuccess)).status, "empty",
  "completed work is never reclaimed");
// Oversized scopes must fail honestly without making any partial HTTP requests.
const oversized = queueWorkerAssignment(db, {
  ...request,
  instruction: "Check website links: " + Array.from({ length: 9 }, (_, i) => "https://papalifecoach.com/test-" + i).join(" "),
  request_id: randomUUID(),
});
decideExecutiveAction(db, Number(oversized.id), {
  decision: "approve", note: "Synthetic oversized scope check",
});
let oversizedFetches = 0;
const rejected = await runCloudWorkerOnce(db, async () => {
  oversizedFetches++;
  return new Response("ok", { status: 200 });
});
assert.equal(rejected.status, "blocked");
assert.equal(oversizedFetches, 0);
assert.notEqual((db.prepare("SELECT status FROM executive_actions WHERE id=?").get(oversized.id) as any).status, "completed");

// Simulated total-budget exhaustion stops remaining checks and cannot report partial success.
const slow = queueWorkerAssignment(db, {
  ...request,
  instruction: "Check website links: https://papalifecoach.com/first and https://papalifecoach.com/second",
  request_id: randomUUID(),
});
decideExecutiveAction(db, Number(slow.id), {
  decision: "approve", note: "Synthetic time budget test",
});
let clock = 0;
let slowFetches = 0;
const exhausted = await runCloudWorkerOnce(db, async () => {
  slowFetches++;
  clock = 240_001;
  return new Response("ok", { status: 200 });
}, () => clock);
assert.equal(exhausted.status, "blocked");
assert.equal(slowFetches, 1);
assert.notEqual((db.prepare("SELECT status FROM executive_actions WHERE id=?").get(slow.id) as any).status, "completed");
assert.equal((await runCloudWorkerOnce(db, transientThenSuccess)).status, "empty");

db.close();

console.log("Cloud worker: Mac-independent read-only handoff; forced failure/lease retry; no duplicate");
