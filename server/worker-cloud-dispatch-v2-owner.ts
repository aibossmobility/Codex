/** Opt-in owner-only wiring for a synthetic, fixed scope native tracker smoke test.
 * No public worker endpoint or modification to the existing v1 relay secret/claim.
 * Native adapter binding belongs to the trusted host; the request can never select
 * principals, endpoints, tokens, tool calls, sheet IDs, ranges or evidence text.
 */
import type { Express, RequestHandler, Request, Response } from "express";
import type { Database as DB } from "better-sqlite3";
import { z } from "zod";
import {
  type ExecuteAdapter, type ReadAdapter, syntheticCloudTrackerInput,
  queueCloudTrackerEvidence, claimCloudTrackerEvidence,
  executeCloudTrackerEvidence, verifyCloudTrackerEvidence,
} from "./worker-cloud-dispatch-v2";

export type TrustedCloudAdapters = { executor:ExecuteAdapter; verifier:ReadAdapter };
const empty=z.object({}).strict();
function safeId(req:Request) {
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1)throw Error("Invalid action identifier");
  return id;
}
function isConfigured(adapters:TrustedCloudAdapters|undefined):adapters is TrustedCloudAdapters {
  return !!adapters && !!adapters.executor.principalId && !!adapters.verifier.principalId &&
    adapters.executor.principalId!==adapters.verifier.principalId &&
    typeof adapters.executor.findByRequestId==="function" &&
    typeof adapters.executor.appendEvidenceRow==="function" &&
    typeof adapters.verifier.findByRequestId==="function";
}
export async function launchApprovedSyntheticCloudDispatch(db:DB,id:number,adapters:TrustedCloudAdapters){
  if(!isConfigured(adapters))throw Error("Existing trusted native Sheets runtime not bound");
  const claim=claimCloudTrackerEvidence(db,id,adapters.executor);
  return executeCloudTrackerEvidence(db,id,claim.lease,adapters.executor);
}
export async function reconcileSyntheticCloudDispatch(db:DB,id:number,adapters:TrustedCloudAdapters){
  if(!isConfigured(adapters))throw Error("Existing trusted independent Sheets verifier not bound");
  return verifyCloudTrackerEvidence(db,id,adapters.verifier);
}
export function registerCloudTrackerOwnerRoutes(app:Pick<Express,"post">,db:DB,requireOwner:RequestHandler,adapters?:TrustedCloudAdapters){
  // Deliberate fail-closed default. Do not expose the read-only relay credential
  // as a write capability or infer an adapter identity from caller claims.
  const gate:RequestHandler=(_req,res,next)=>{
    if(!isConfigured(adapters)){res.status(503).json({ok:false,error:"Existing trusted native Sheets runtime not bound"});return;}
    next();
  };
  const prefix="/api/admin/cloud-worker-tracker-v2";
  app.post(prefix+"/propose",requireOwner,gate,(req:Request,res:Response)=>{
    try {
      const action=queueCloudTrackerEvidence(db,syntheticCloudTrackerInput(req.body));
      res.status(201).json({ok:true,id:action?.id,status:action?.status});
    }catch{res.status(400).json({ok:false,error:"Invalid synthetic proposal"});}
  });
  app.post(prefix+"/:id/execute",requireOwner,gate,async(req:Request,res:Response)=>{
    try{
      empty.parse(req.body??{});
      const receipt=await launchApprovedSyntheticCloudDispatch(db,safeId(req),adapters!);
      res.json({ok:true,status:"verify_pending",receipt});
    }catch{res.status(409).json({ok:false,error:"Unapproved, duplicate, expired, or uncertain dispatch; no automatic repeat"});}
  });
  app.post(prefix+"/:id/verify",requireOwner,gate,async(req:Request,res:Response)=>{
    try{
      empty.parse(req.body??{});
      const action=await reconcileSyntheticCloudDispatch(db,safeId(req),adapters!);
      res.json({ok:true,id:action?.id,status:action?.status});
    }catch{res.status(409).json({ok:false,error:"Independent native acceptance not established; assignment remains open"});}
  });
}
