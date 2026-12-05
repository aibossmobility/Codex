import { useEffect, useState } from "react";
type Snapshot={brand:string;read_at:string;latest_report_date:string|null;report_entries:number;evidence_entries:number;local_qa_passed:number;local_qa_pending:number;local_failed:number};
export default function OracleResults(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [loading,setLoading]=useState(true);
 async function refresh(){
  setLoading(true);setSnapshot(null);
  try{
   const r=await fetch("/api/admin/oracle-results",{credentials:"same-origin",cache:"no-store"});
   const d=await r.json();
   if(r.ok&&d.snapshot?.brand==="papa-life")setSnapshot(d.snapshot);
  }catch{}finally{setLoading(false);}
 }
 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),300000);return()=>window.clearInterval(timer);},[]);
 const s=snapshot;
 const cards: [string, string|number|null|undefined][]=[["Recorded ledger entries (all time)",s?.report_entries],["Entries with evidence references",s?.evidence_entries],["Local QA passed (not external delivery)",s?.local_qa_passed],["Local QA pending / failed",s? s.local_qa_pending+" / "+s.local_failed:null],["Paid orders — provider reconciliation pending",null],["Revenue — not independently verified",null]];
 return <section className="rounded-2xl border border-brand-yellow/40 bg-[#111] p-5 space-y-3" aria-label="Oracle executive results">
 <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold text-brand-yellow">Oracle · Papa Life results</h2><button className="rounded border border-white/30 px-3 py-2" onClick={()=>void refresh()}>Refresh results</button></div>
 <p className="text-sm text-white/75" role="status">{loading?"Checking private Google Hub ledger…":s?"Google Hub read: "+new Date(s.read_at).toLocaleString()+" · Latest dated entry: "+(s.latest_report_date||"unknown")+(Date.now()-Date.parse(s.read_at)>7200000?" · Stale; refresh pending":""):"Private ledger snapshot unavailable; no totals inferred."}</p>
 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{cards.map(([label,value])=><div key={label} className="rounded-xl border border-white/15 bg-black p-3"><div className="text-2xl font-bold text-brand-yellow">{value??"—"}</div><div className="text-sm text-white/75">{label}</div></div>)}</div>
 <p className="text-xs text-white/60">Ledger records are not unique customers, sales or completed external assignments. Missing payment evidence is unknown, not zero.</p>
 <a className="text-sm text-brand-yellow underline" href="https://docs.google.com/spreadsheets/d/1Yc74ULZZVOvSN7RVsyr0n78xFauQ_eZyRrCAyEr9FAo/edit#gid=701001" target="_blank" rel="noopener noreferrer">Open private Papa Life ledger and evidence</a>
 </section>;
}
