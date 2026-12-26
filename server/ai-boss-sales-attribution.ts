import type Database from "better-sqlite3";

// Marketing dimensions are untrusted hints, never eligibility, payment or delivery proof.
// Strictly bounded UTM labels; no contact info, URLs, referrers, tokens, or arbitrary keys.
const keys=["utm_source","utm_medium","utm_campaign","utm_content","utm_term"] as const;
type Key=typeof keys[number];
export type AiBossMarketingTags=Partial<Record<Key,string>>;
export function sanitizeAiBossMarketingTags(input:unknown):AiBossMarketingTags {
 if(!input||typeof input!=="object"||Array.isArray(input))return {};
 const result:AiBossMarketingTags={};
 for(const key of keys){
  const raw=(input as Record<string,unknown>)[key];
  if(typeof raw!=="string")continue;
  const tag=raw.trim();
  if(tag.length>0&&tag.length<=100&&/^[a-zA-Z0-9_.: -]+$/.test(tag))result[key]=tag;
 }
 return result;
}
function initialize(db:Database.Database){
 db.exec(`CREATE TABLE IF NOT EXISTS ai_boss_intake_attribution(
  intake_id TEXT PRIMARY KEY REFERENCES ai_boss_customer_intakes(id),
  tags_json TEXT NOT NULL,
  recorded_at TEXT NOT NULL DEFAULT(datetime('now'))
 );
 CREATE TABLE IF NOT EXISTS ai_boss_sale_attribution(
  job_id TEXT PRIMARY KEY REFERENCES customer_fulfillment_jobs(id),
  intake_id TEXT NOT NULL UNIQUE REFERENCES ai_boss_customer_intakes(id),
  transaction_id TEXT NOT NULL UNIQUE,
  source TEXT,medium TEXT,campaign TEXT,content TEXT,term TEXT,
  match_status TEXT NOT NULL CHECK(match_status IN ('matched_verified_intake','unknown')),
  provider_created_at TEXT,
  recorded_at TEXT NOT NULL DEFAULT(datetime('now'))
 );`);
}
/** Called only by canonical intake creation, never by a customer-controlled update endpoint. */
export function captureAiBossIntakeAttribution(db:Database.Database,intakeId:string,input:unknown){
 const tags=sanitizeAiBossMarketingTags(input);
 if(!Object.keys(tags).length)return;
 initialize(db);
 db.prepare(`INSERT INTO ai_boss_intake_attribution(intake_id,tags_json)
  SELECT id,? FROM ai_boss_customer_intakes
  WHERE id=? AND state='awaiting_payment' AND payment_transaction_id IS NULL
  ON CONFLICT(intake_id) DO NOTHING`).run(JSON.stringify(tags),intakeId);
}
interface ExactVerifiedIntake{
 intake_id:string;intake_created_at:string;transaction_id:string;order_id:string;payment_evidence:string;
 brand:string;tags_json?:string|null;
}
export interface AiBossSaleAttributionRow{
 job_id:string;intake_id:string;transaction_id:string;
 source:string|null;medium:string|null;campaign:string|null;content:string|null;term:string|null;
 match_status:"matched_verified_intake"|"unknown";
 provider_created_at:string|null;recorded_at:string;
}
/** No email-only matching: verify exact intake ID, linked job, brand, transaction, order, product and price. */
export function recordVerifiedAiBossSaleAttribution(db:Database.Database,intakeId:string,jobId:string,providerCreatedAt:unknown):AiBossSaleAttributionRow{
 initialize(db);
 const exact=db.prepare(`SELECT i.id AS intake_id,i.created_at AS intake_created_at,
  j.transaction_id,j.order_id,j.payment_evidence,j.brand,t.tags_json
  FROM ai_boss_customer_intakes i
  JOIN customer_fulfillment_jobs j ON j.id=i.verified_job_id
   AND j.transaction_id=i.payment_transaction_id
   AND j.product_code=i.product_code AND j.price_cents=i.expected_cents
   AND lower(trim(j.customer_email))=lower(trim(i.email))
  LEFT JOIN ai_boss_intake_attribution t ON t.intake_id=i.id
  WHERE i.id=? AND j.id=? AND i.state<>'awaiting_payment' AND j.brand='ai-boss-mobility'`)
  .get(intakeId,jobId) as ExactVerifiedIntake|undefined;
 if(!exact||exact.payment_evidence!=="verified_ghl:"+exact.transaction_id+":"+exact.order_id)
  throw Error("Exact verified AI Boss order and intake required");
 const existing=db.prepare("SELECT * FROM ai_boss_sale_attribution WHERE job_id=?").get(jobId) as AiBossSaleAttributionRow|undefined;
 if(existing)return existing;
 const providerTime=typeof providerCreatedAt==="string"&&/(?:Z|[+-]\d\d:\d\d)$/.test(providerCreatedAt)?Date.parse(providerCreatedAt):NaN;
 const paidAt=Number.isFinite(providerTime)?new Date(providerTime).toISOString():null;
 const intakeTime=Date.parse(exact.intake_created_at.replace(" ","T")+"Z");
 let tags:AiBossMarketingTags={};
 // Provider verifier allows bounded clock skew for purchase processing; do not attribute future intake.
 if(paidAt&&Number.isFinite(intakeTime)&&intakeTime<=providerTime){
  try{tags=sanitizeAiBossMarketingTags(JSON.parse(exact.tags_json||"{}"));}catch{/* invalid history remains unknown */}
 }
 const matched=Boolean(tags.utm_source&&tags.utm_campaign);
 if(!matched)tags={};
 db.prepare(`INSERT INTO ai_boss_sale_attribution(job_id,intake_id,transaction_id,source,medium,campaign,content,term,match_status,provider_created_at)
  VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(job_id) DO NOTHING`).run(jobId,intakeId,exact.transaction_id,
   tags.utm_source||null,tags.utm_medium||null,tags.utm_campaign||null,tags.utm_content||null,tags.utm_term||null,
   matched?"matched_verified_intake":"unknown",paidAt);
 const row=db.prepare("SELECT * FROM ai_boss_sale_attribution WHERE job_id=?").get(jobId) as AiBossSaleAttributionRow|undefined;
 if(!row)throw Error("AI Boss attribution snapshot missing");
 return row;
}
