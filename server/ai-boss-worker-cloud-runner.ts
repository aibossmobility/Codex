import type { Database as BetterSqliteDatabase } from "better-sqlite3";
import { claimApprovedWorkerAssignment, reportWorkerResult } from "./ai-boss-worker-relay";

const APPROVED_HOSTS = new Set([
  "papalifecoach.com",
  "www.papalifecoach.com",
  "bossmobilelifecoach.com",
  "www.bossmobilelifecoach.com",
  "ai.bossmobilelifecoach.com",
  "briankeithhill.com",
  "www.briankeithhill.com",
  "brian-keith-hill.pages.dev",
]);

const MAX_URLS = 8;
// Relay leases last five minutes; reserve one minute for receipt persistence.
const WORK_BUDGET_MS = 240_000;
class CloudWorkerBoundError extends Error {}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function assignmentUrls(project: "papa-life" | "ai-boss-mobility", instruction: string) {
  const found = instruction.match(/https?:\/\/[^\s<>"')]+/gi) ?? [];
  const urls = found.length
    ? found
    : [project === "papa-life" ? "https://papalifecoach.com/" : "https://ai.bossmobilelifecoach.com/"];
  const distinct = Array.from(new Set(urls));
  if (distinct.length > MAX_URLS) {
    throw new CloudWorkerBoundError("Assignment exceeds the eight-URL cloud worker limit; no partial completion is allowed.");
  }
  return distinct.map(raw => {
    const url = new URL(raw);
    if (url.protocol !== "https:" || !APPROVED_HOSTS.has(url.hostname.toLowerCase())) {
      throw new Error("Cloud worker URL is outside the approved business domains");
    }
    url.hash = "";
    return url;
  });
}

function remainingBudget(deadline: number, now: () => number) {
  const remaining = Math.floor(deadline - now());
  if (remaining <= 0) throw new CloudWorkerBoundError("Cloud execution reached its safe time budget before all checks completed.");
  return remaining;
}

async function checkUrl(initial: URL, fetchImpl: FetchLike, deadline: number, now: () => number) {
  let current = initial;
  for (let redirects = 0; redirects <= 4; redirects++) {
    const response = await fetchImpl(current, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(Math.min(12_000, remainingBudget(deadline, now))),
      headers: { "user-agent": "PapaLifeCloudWorker/1.0 read-only-audit" },
    });
    remainingBudget(deadline, now);
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) return { url: current.toString(), status: response.status };
      const next = new URL(location, current);
      if (next.protocol !== "https:" || !APPROVED_HOSTS.has(next.hostname.toLowerCase())) {
        throw new Error("Cloud worker redirect left the approved business domains");
      }
      current = next;
      continue;
    }
    return { url: current.toString(), status: response.status };
  }
  throw new Error("Cloud worker redirect limit exceeded");
}

/**
 * Explicit one-shot cloud consumer for the existing owner-approved queue.
 * It performs only bounded public HTTPS checks and inherits the relay lease,
 * approval, project, zero-cost, no-write, no-outreach and duplicate guards.
 * Transient network failures intentionally leave the lease unreported so a
 * later explicit run can retry only after expiry.
 */
export async function runCloudWorkerOnce(
  db: BetterSqliteDatabase,
  fetchImpl: FetchLike = fetch,
  now: () => number = () => performance.now(),
) {
  const deadline = now() + WORK_BUDGET_MS;
  const claim = claimApprovedWorkerAssignment(db);
  if (!claim) return { status: "empty" as const };

  if (claim.role !== "seo-website") {
    const result = reportWorkerResult(db, claim.action_id, {
      lease: claim.lease,
      project: claim.project,
      role: claim.role,
      read_only: true,
      outcome: "blocked",
      explanation: "The cloud executor is restricted to approved read-only public website checks.",
      next_step: "Use a separately authorized connector for this role and keep the existing approval gate.",
    });
    return { status: "blocked" as const, action_id: claim.action_id, result };
  }

  const checks = [];
  try {
    for (const url of assignmentUrls(claim.project, claim.instruction)) {
      checks.push(await checkUrl(url, fetchImpl, deadline, now));
    }
    remainingBudget(deadline, now);
  } catch (error) {
    if (!(error instanceof CloudWorkerBoundError) && now() < deadline) throw error;
    const result = reportWorkerResult(db, claim.action_id, {
      lease: claim.lease,
      project: claim.project,
      role: claim.role,
      read_only: true,
      outcome: "blocked",
      explanation: error instanceof CloudWorkerBoundError ? error.message : "Cloud execution reached its safe time budget before all checks completed.",
      next_step: "Split the approved request into smaller read-only assignments; do not mark the incomplete scope as completed.",
    });
    return { status: "blocked" as const, action_id: claim.action_id, result };
  }
  const result = reportWorkerResult(db, claim.action_id, {
    lease: claim.lease,
    project: claim.project,
    role: claim.role,
    read_only: true,
    outcome: "completed",
    summary: `Cloud worker completed ${checks.length} approved read-only public website check(s) without the Mac relay.`,
    evidence: checks.map(check => ({
      kind: "http-check" as const,
      description: `Read-only cloud request returned HTTP ${check.status} for the approved public URL.`,
      reference: check.url,
    })),
  });
  return { status: "completed" as const, action_id: claim.action_id, checks, result };
}
