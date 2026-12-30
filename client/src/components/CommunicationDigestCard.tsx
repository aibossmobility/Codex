import {useEffect,useState} from 'react';
import {MessageCircle, RefreshCw, ShieldCheck} from 'lucide-react';
import {pacificToday} from '../../../shared/papa-conversations';
import {newestDigest,summarizeDigest,type CommunicationDigest} from '@/lib/communication-digest';

export default function CommunicationDigestCard() {
  const [date,setDate]=useState(pacificToday());
  const [digest,setDigest]=useState<CommunicationDigest|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setDigest(null); setLoading(true); setError('');
    fetch('/api/admin/papa-outreach/daily?date='+encodeURIComponent(date),{credentials:'include',cache:'no-store',signal:controller.signal})
      .then(async r=>{ if(!r.ok) throw Error(r.status===401?'Sign in to view your private communication record.':'Record unavailable.'); const body=await r.json(); if(!controller.signal.aborted) setDigest(newestDigest(Array.isArray(body.dictatedNotes)?body.dictatedNotes:[],date)); })
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[date,refresh]);
  const totals=digest?summarizeDigest(digest):null;
  return <section id="communication-digest" aria-label="Daily communication summary" className="rounded-2xl border border-brand-yellow/40 bg-[#151a16] p-4 sm:p-5 text-white">
    <div className="flex items-start justify-between gap-2"><div><p className="flex items-center gap-2 text-xs uppercase font-bold tracking-wide text-brand-yellow"><MessageCircle className="h-5 w-5"/> Connection and follow-through</p><h2 className="mt-2 text-xl font-bold">Daily Communication</h2><p className="mt-1 text-sm text-white/70">Both businesses • Personal connections • Verified replies</p></div><button aria-label="Refresh communication summary" type="button" onClick={()=>setRefresh(v=>v+1)} className="rounded-lg border border-white/20 p-2"><RefreshCw className="h-5 w-5"/></button></div>
    <label className="mt-4 block text-sm text-white/80">Report date <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="ml-2 max-w-full rounded border border-white/20 bg-black p-2 text-white" /></label>
    {loading?<p role="status" className="mt-4 text-sm">Checking your private record…</p>:error?<p role="alert" className="mt-4 text-yellow-200">{error}</p>:!digest?<p role="status" className="mt-4 text-sm text-yellow-200">No verified daily communication digest saved for this date. This does not mean no one responded.</p>:<>
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[[totals!.replies,'Replies sent','text-green-300'],[totals!.awaiting,'Need a response','text-yellow-200'],[totals!.noReply,'No reply needed','text-white'],[totals!.limited,'Limited sources','text-white']].map(([n,label,tone])=><div key={label} className="rounded-lg bg-black/45 border border-white/10 p-3"><p className={'text-2xl font-black '+tone}>{n}</p><p className="text-xs text-white/80">{label}</p></div>)}
      </div>
      <p className="mt-3 text-xs text-white/65">Verified through {new Date(digest.checkedAt).toLocaleString('en-US',{timeZone:'America/Los_Angeles'})} PT. Counts reflect recorded items, not all activity on limited sources.</p>
      <details className="mt-4 rounded-lg border border-white/15 p-3"><summary className="cursor-pointer font-bold text-brand-yellow">Who we replied to and what was said</summary><ul className="mt-3 space-y-4">{digest.events.filter(e=>e.state!=='no_reply_needed').map(e=><li className="border-b border-white/10 pb-3 break-words" key={e.id}><p className="font-semibold">{e.person} · {e.channel}</p><p className="mt-1 text-sm text-white/80">{e.inbound}</p>{e.state==='replied'?<p className="mt-2 whitespace-pre-wrap text-sm text-green-200">Reply{e.actor?' ('+e.actor+')':''}: {e.reply}</p>:<p className="mt-2 text-sm text-yellow-200">Needs a response</p>}{e.url&&<a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs underline text-brand-yellow">Open original conversation</a>}</li>)}</ul>{!digest.events.some(e=>e.state!=='no_reply_needed')&&<p className="mt-2 text-sm">No verified replies or questions recorded in this digest.</p>}</details>
      <details className="mt-3 rounded-lg border border-white/15 p-3"><summary className="cursor-pointer font-bold">Platform coverage</summary><ul className="mt-2 space-y-2 text-sm">{digest.sources.map((s,i)=><li key={i}><span className="font-semibold">{s.channel}: {s.state}</span><span className="block text-white/70">{s.detail}</span></li>)}</ul></details>
    </>}
    <p className="mt-4 flex gap-2 text-xs text-white/60"><ShieldCheck className="h-4 w-4 shrink-0"/> Private owner record. Nothing is sent from this summary. Likes and clicks do not automatically trigger outreach.</p>
  </section>;
}
