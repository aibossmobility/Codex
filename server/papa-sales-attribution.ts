import type Database from "better-sqlite3";

// Client-supplied marketing tags are descriptive hints, never payment or access proof.
// No referrer URLs, personal data, or arbitrary request fields enter the sales ledger.
const KEYS = ["source", "medium", "campaign", "content", "term"] as const;
export function sanitizePapaAttribution(answers: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const key of KEYS) {
    const raw = answers["attribution_" + key];
    if (typeof raw !== "string") continue;
    const tag = raw.trim();
    if (tag.length <= 100 && /^[a-zA-Z0-9_.: -]+$/.test(tag)) result["attribution_" + key] = tag;
  }
  return result;
}

export interface PapaSaleAttributionRow {
  job_id: string;
  intake_id: number | null;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  term: string | null;
  match_status: "matched_first_tagged_intake" | "unknown";
  provider_created_at: string | null;
  recorded_at: string;
}

export function recordVerifiedPapaSaleAttribution(db: Database.Database, jobId: string, providerCreatedAt: unknown): PapaSaleAttributionRow {
  const job = db.prepare("SELECT brand, transaction_id, order_id, customer_email, payment_evidence FROM customer_fulfillment_jobs WHERE id=?")
    .get(jobId) as { brand: string; transaction_id: string; order_id: string; customer_email: string; payment_evidence: string } | undefined;
  if (!job || job.brand !== "papa-life" || job.payment_evidence !== "verified_ghl:" + job.transaction_id + ":" + job.order_id) {
    throw new Error("Verified Papa Life provider order required");
  }
  db.exec(`CREATE TABLE IF NOT EXISTS papa_sale_attribution (
    job_id TEXT PRIMARY KEY REFERENCES customer_fulfillment_jobs(id),
    intake_id INTEGER, source TEXT, medium TEXT, campaign TEXT, content TEXT, term TEXT,
    match_status TEXT NOT NULL CHECK(match_status IN ('matched_first_tagged_intake','unknown')),
    provider_created_at TEXT, recorded_at TEXT NOT NULL DEFAULT(datetime('now'))
  );`);
  const existing = db.prepare("SELECT * FROM papa_sale_attribution WHERE job_id=?").get(jobId) as PapaSaleAttributionRow | undefined;
  if (existing) return existing;
  const suppliedTime = typeof providerCreatedAt === "string" && /(?:Z|[+-]\d\d:\d\d)$/.test(providerCreatedAt) ? Date.parse(providerCreatedAt) : NaN;
  const paidAt = Number.isFinite(suppliedTime) ? new Date(suppliedTime).toISOString() : null;
  let intakeId: number | null = null;
  let attribution: Record<string, string> = {};
  if (paidAt) {
    const candidates = db.prepare(`SELECT id, answers_json FROM intake_submissions
      WHERE lower(trim(email))=lower(trim(?)) AND datetime(created_at)<=datetime(?)
      ORDER BY datetime(created_at), id`).all(job.customer_email, paidAt) as {id:number;answers_json:string|null}[];
    // Match only the first tagged Papa Life intake already recorded when the verified provider transaction began.
    // Absence remains unknown; there is no guessed channel, cross-brand fallback, or retrospective override.
    for (const candidate of candidates) {
      try {
        const parsed = JSON.parse(candidate.answers_json || "{}");
        if (parsed?.form_key !== "papa_lead") continue;
        const tags = sanitizePapaAttribution(parsed);
        if (!tags.attribution_source || !tags.attribution_campaign) continue;
        intakeId = candidate.id;
        attribution = tags;
        break;
      } catch { /* malformed historical intake is not attribution evidence */ }
    }
  }
  db.prepare(`INSERT INTO papa_sale_attribution
    (job_id,intake_id,source,medium,campaign,content,term,match_status,provider_created_at)
    VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(job_id) DO NOTHING`)
    .run(jobId,intakeId,attribution.attribution_source || null,attribution.attribution_medium || null,
      attribution.attribution_campaign || null,attribution.attribution_content || null,attribution.attribution_term || null,
      intakeId === null ? "unknown" : "matched_first_tagged_intake",paidAt);
  const recorded = db.prepare("SELECT * FROM papa_sale_attribution WHERE job_id=?").get(jobId) as PapaSaleAttributionRow | undefined;
  if (!recorded) throw new Error("Attribution snapshot was not recorded");
  return recorded;
}
