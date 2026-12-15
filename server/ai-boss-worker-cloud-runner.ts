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

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function assignmentUrls(project: "papa-life" | "ai-boss-mobility", instruction: string) {
  const found = instruction.match(/https?:\/\/[^\s<>"')]+/gi) ?? [];
  const urls = found.length
    ? found
    : [project === "papa-life" ? "https://papalifecoach.com/" : "https://ai.bossmobilelifecoach.com/"];
  return Array.from(new Set(urls)).slice(0, 8).map(raw => {
    const url = new URL(raw);
    if (url.protocol !== "https:" || !APPROVED_HOSTS.has(url.hostname.toLowerCase())) {
      throw new Error("Cloud worker URL is outside the approved business domains");
    }
    url.hash = "";
    return url;
  });
}

async function checkUrl(initial: URL, fetchImpl: FetchLike) {
  let current = initial;
  for (let redirects = 0; redirects <= 4; redirects++) {
    const response = await fetchImpl(current, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(12_000),
      headers: { "user-agent": "PapaLifeCloudWorker/1.0 read-only-audit" },
    });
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
) {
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
  for (const url of assignmentUrls(claim.project, claim.instruction)) {
    checks.push(await checkUrl(url, fetchImpl));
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
