/**
 * Staged, opt-in cloud connector dispatch for one allowlisted effect:
 * append non-PII evidence to the existing private Assignment Tracker.
 *
 * No HTTP endpoints, credentials, scheduler, or production activation. The
 * trusted existing Oracle/independent-verifier runtimes supply their own
 * already-authorized native Sheets adapters; never expose these functions
 * or the old read-only Mac relay token to an unauthenticated caller.
 */
import type { Database as DB } from "better-sqlite3";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  createExecutiveAction, beginExecutiveActionExecution,
  completeExecutiveActionExecution,
} from "./executive-action-queue-store";

const REF="cloud-worker-tracker-evidence-v2";
const BOOK="1Ne2YjFj7MLS5Tb_FPIbMh2gvvOciVJujUesfZ46M7fo";
const TAB="ASSIGNMENT TRACKER";
const PREFIX="cloud-worker-v2-";
const role=z.enum(["financial-director","marketing-revenue-director","papa-life-director","ai-boss-mobility-director","quality-compliance","implementation-value-tracking","google-antigravity","prospect-research"]);
const text=z.string().trim().min(12).max(1800).refine(v=>!/^\s*[=+@-]/.test(v),"No spreadsheet formula or active cell content");
const inputSchema=z.object({
 requestId:z.string().uuid(), project:z.enum(["papa-life","ai-boss-mobility"]),
 role, deliverable:text, sourceBackedProof:text, remainingBlocker:text,
}).strict();
type Input=z.infer<typeof inputSchema>;
const syntheticRequestSchema=z.object({requestId:z.string().uuid(),project:z.enum(["papa-life","ai-boss-mobility"])}).strict();
export function syntheticCloudTrackerInput(raw:unknown):Input {
 const p=syntheticRequestSchema.parse(raw);
 return {...p,role:"implementation-value-tracking",deliverable:"Synthetic cloud dispatch smoke test only",
  sourceBackedProof:"Synthetic native write and independent readback test; not a customer transaction",
  remainingBlocker:"No real commerce work, customer data, revenue, promotions, or additional spending"};
}
function assertSynthetic(p:Input){
 const safe=syntheticCloudTrackerInput({requestId:p.requestId,project:p.project});
 if(JSON.stringify(payload(p))!==JSON.stringify(payload(safe)))throw Error("Only fixed non-PII synthetic evidence is permitted");
}
type ActionRow={id:number;status:string;target_ref:string;target_system:string;action_type:string;execution_route:string;approval_required:number;approved_at:string|null;authority_level:string;estimated_external_ai_cost_micros:number;project_key:string;source_conversation_ref:string;action_payload_json:string};
type NativeRow={range:string,values:string[]};
type Receipt={lease:string,requestId:string,rowRange:string,digest:string,costUsd:0,provider:"google-sheets",effect:"append-evidence"};
export type ReadAdapter={principalId:string,findByRequestId:(book:string,tab:string,key:string)=>Promise<NativeRow[]>};
export type ExecuteAdapter=ReadAdapter&{appendEvidenceRow:(book:string,tab:string,values:string[])=>Promise<NativeRow>};
const payload=(p:Input)=>["CLOUD-EXEC-"+p.requestId,p.project+" / "+p.role,p.deliverable,"EXECUTION EVIDENCE — independent acceptance required",p.sourceBackedProof,p.remainingBlocker];
const digest=(v:string[])=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const rowRange=/^'?ASSIGNMENT TRACKER'?!A([2-9]|[1-9][0-9]+):F\1$/;
function assertRow(p:Input,r:NativeRow) {
 if(!r||!rowRange.test(r.range)||!Array.isArray(r.values)||digest(r.values)!==digest(payload(p)))throw Error("Native tracker row or exact evidence mismatch");
}
function principal(adapter:ReadAdapter){
 if(typeof adapter.principalId!=="string"||!adapter.principalId.trim()||adapter.principalId.length>140)throw Error("Authenticated adapter identity is required");
 return adapter.principalId;
}
export function ensureCloudWorkerV2(db:DB){
 db.exec(`CREATE TABLE IF NOT EXISTS worker_cloud_dispatch_v2(
 action_id INTEGER PRIMARY KEY, request_id TEXT UNIQUE NOT NULL,
 executor_id TEXT NOT NULL, lease TEXT UNIQUE NOT NULL, lease_expires_ms INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('leased','verify_pending','held','verified')),
 receipt_json TEXT, verifier_id TEXT, hold_reason TEXT, updated_at TEXT NOT NULL DEFAULT(datetime('now'))
 );`);
}
function get(db:DB,id:number){
 const a=db.prepare("SELECT * FROM executive_actions WHERE id=?").get(id) as ActionRow|undefined;
 if(!a||a.target_ref!==REF||a.target_system!=="system"||a.action_type!=="execute"||a.execution_route!=="direct"||a.authority_level!=="act_external"||a.approval_required!==1||a.estimated_external_ai_cost_micros!==0)throw Error("Action outside cloud dispatch scope");
 const p=inputSchema.parse(JSON.parse(a.action_payload_json||"{}"));
 assertSynthetic(p);
 if(a.project_key!==p.project||a.source_conversation_ref!==PREFIX+p.requestId)throw Error("Assignment scope mismatch");
 return {a,p};
}
export function queueCloudTrackerEvidence(db:DB,raw:unknown){
 const p=inputSchema.parse(raw);
 assertSynthetic(p);
 if(p.role==="papa-life-director"&&p.project!=="papa-life"||p.role==="ai-boss-mobility-director"&&p.project!=="ai-boss-mobility")throw Error("Cross-business worker role");
 ensureCloudWorkerV2(db);
 return db.transaction(()=>{
  const prior=db.prepare("SELECT id FROM executive_actions WHERE source_conversation_ref=?").get(PREFIX+p.requestId) as {id:number}|undefined;
  if(prior){const original=get(db,prior.id);if(digest(payload(original.p))!==digest(payload(p)))throw Error("Changed idempotency key");return original.a;}
  return createExecutiveAction(db,{action_type:"execute",target_system:"system",target_ref:REF,requested_outcome:p.deliverable,
   authority_level:"act_external",execution_route:"direct",approval_required:true,estimated_external_ai_cost_micros:0,
   source_conversation_ref:PREFIX+p.requestId,project_key:p.project,work_kind:"task",
   waiting_on:"Explicit owner approval; cloud connector write and independent native readback required",action_payload:p});
 })();
}
export function claimCloudTrackerEvidence(db:DB,id:number,executor:ExecuteAdapter,now=Date.now()){
 const executorId=principal(executor);ensureCloudWorkerV2(db);
 return db.transaction(()=>{
  const {a,p}=get(db,id);
  if(a.status!=="approved"||!a.approved_at)throw Error("Explicit approval required; do not reclaim a running or completed action");
  if(db.prepare("SELECT action_id FROM worker_cloud_dispatch_v2 WHERE action_id=? OR request_id=?").get(id,p.requestId))throw Error("Existing claim: reconcile native status; never blindly retry");
  const lease=randomUUID();beginExecutiveActionExecution(db,id,"cloud-tracker-connector");
  db.prepare("INSERT INTO worker_cloud_dispatch_v2(action_id,request_id,executor_id,lease,lease_expires_ms,state) VALUES(?,?,?,?,?,'leased')").run(id,p.requestId,executorId,lease,now+300000);
  return {actionId:id,requestId:p.requestId,project:p.project,role:p.role,lease,effect:"append-evidence" as const,sheet:BOOK,tab:TAB,costUsd:0 as const};
 })();
}
function dispatch(db:DB,id:number){const r=db.prepare("SELECT * FROM worker_cloud_dispatch_v2 WHERE action_id=?").get(id) as any;if(!r)throw Error("No scoped claim exists");return r;}
function hold(db:DB,id:number,reason:string){db.prepare("UPDATE worker_cloud_dispatch_v2 SET state='held',hold_reason=?,updated_at=datetime('now') WHERE action_id=? AND state IN ('leased','verify_pending')").run(reason.slice(0,400),id);}
function saveReceipt(db:DB,id:number,p:Input,claim:any,row:NativeRow){assertRow(p,row);
 const receipt:Receipt={lease:claim.lease,requestId:p.requestId,rowRange:row.range,digest:digest(row.values),provider:"google-sheets",effect:"append-evidence",costUsd:0};
 db.prepare("UPDATE worker_cloud_dispatch_v2 SET state='verify_pending',receipt_json=?,hold_reason=NULL,updated_at=datetime('now') WHERE action_id=? AND state IN ('leased','held')").run(JSON.stringify(receipt),id);
 return receipt;
}
/** Executor/native write does not mark the action complete. After uncertain
 * output a new independent readback is mandatory, not a retry. */
export async function executeCloudTrackerEvidence(db:DB,id:number,lease:string,executor:ExecuteAdapter,now=Date.now()){
 const {a,p}=get(db,id);const c=dispatch(db,id);
 if(a.status!=="executing"||c.state!=="leased"||c.lease!==lease||c.executor_id!==principal(executor))throw Error("Unauthorized or consumed claim");
 if(now>=c.lease_expires_ms){hold(db,id,"Expired claim; reconcile native tracker before a new decision");throw Error("Expired scoped claim");}
 // Consume the lease BEFORE I/O. A second runner cannot append concurrently.
 const consumed=db.prepare("UPDATE worker_cloud_dispatch_v2 SET state='held',hold_reason='Write in progress; native reconciliation required' WHERE action_id=? AND state='leased' AND lease=?").run(id,lease);
 if(consumed.changes!==1)throw Error("Lease already consumed; reconcile, no retry");
 try{
  const rows=await executor.findByRequestId(BOOK,TAB,payload(p)[0]);
  if(rows.length>1)throw Error("Duplicate native evidence; independent repair required");
  const native=rows[0]||await executor.appendEvidenceRow(BOOK,TAB,payload(p));
  return saveReceipt(db,id,p,c,native);
 }catch(e){db.prepare("UPDATE worker_cloud_dispatch_v2 SET hold_reason=?,updated_at=datetime('now') WHERE action_id=? AND state='held'").run(("Provider write/read uncertain; reconcile exact native key; no repeat. "+String(e)).slice(0,400),id);throw e;}
}
/** Independent adapter reads the native record; no free-form receipts accepted.
 * After timeout it may recover a landed write, but cannot append or close if
 * absent. A verified no-write requires fresh owner-approved retry, not auto send. */
export async function verifyCloudTrackerEvidence(db:DB,id:number,verifier:ReadAdapter){
 const {a,p}=get(db,id);const c=dispatch(db,id);const verifierId=principal(verifier);
 if(a.status!=="executing"||!["verify_pending","held","leased"].includes(c.state)||verifierId===c.executor_id)throw Error("Independent native verifier required");
 if(c.state==="leased"&&Date.now()<c.lease_expires_ms)throw Error("Executor lease active; reconcile only after expiration");
 const rows=await verifier.findByRequestId(BOOK,TAB,payload(p)[0]);
 if(rows.length!==1){if(c.state==="leased")hold(db,id,"Native row absent or duplicate; corrective assignment remains open");throw Error("Native row absent or duplicate; cannot close or auto retry");}
 assertRow(p,rows[0]);
 const observed=rows[0],receipt:Receipt=c.receipt_json?JSON.parse(c.receipt_json):{lease:c.lease,requestId:p.requestId,rowRange:observed.range,digest:digest(observed.values),provider:"google-sheets",effect:"append-evidence",costUsd:0};
 if(receipt.lease!==c.lease||receipt.requestId!==p.requestId||receipt.rowRange!==observed.range||receipt.digest!==digest(observed.values)||receipt.costUsd!==0||receipt.effect!=="append-evidence"||receipt.provider!=="google-sheets")throw Error("Receipt does not match independent provider row");
 return db.transaction(()=>{
  const latest=get(db,id).a;const state=dispatch(db,id);
  if(latest.status!=="executing"||!["verify_pending","held","leased"].includes(state.state)||state.lease!==c.lease)throw Error("Action changed during readback");
  db.prepare("UPDATE worker_cloud_dispatch_v2 SET state='verified',receipt_json=?,verifier_id=?,hold_reason=NULL,updated_at=datetime('now') WHERE action_id=?").run(JSON.stringify(receipt),verifierId,id);
  return completeExecutiveActionExecution(db,id,"Cloud connector wrote exact native tracker evidence; independent readback accepted.","cloud-tracker-independent-verifier",{receipt,executorId:c.executor_id,verifierId,external_cost_usd:0,deliverable_verified:true,read_only:false,native_source:BOOK,native_range:observed.range});
 })();
}
