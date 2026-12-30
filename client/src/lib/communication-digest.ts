// A verified private daily recap saved via the existing owner-only outreach note path.
// Never infer an interaction from an impression, or zero from unavailable coverage.
export const digestPrefix = 'COMMUNICATION_DIGEST_V1\n';
export type DigestEvent = { id: string; channel: string; person: string; inbound: string; reply?: string; actor?: string; state: 'replied' | 'needs_reply' | 'no_reply_needed'; url?: string };
export type CommunicationDigest = { date: string; checkedAt: string; sources: Array<{ channel: string; state: 'checked' | 'partial' | 'unavailable'; detail: string }>; events: DigestEvent[]; part?: number; parts?: number };
const str = (v: unknown, max = 12000): v is string => typeof v === 'string' && v.length <= max;
export function safeSourceLink(raw: unknown): string | undefined {
  if (!str(raw, 3000)) return undefined;
  try { const url = new URL(raw); return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
}
export function parseDigest(note: string, day: string): CommunicationDigest | null {
  if (!note.startsWith(digestPrefix)) return null;
  try {
    const x = JSON.parse(note.slice(digestPrefix.length));
    if (!x || x.date !== day || !str(x.checkedAt, 50) || !Number.isFinite(Date.parse(x.checkedAt)) || !Array.isArray(x.events) || !Array.isArray(x.sources)) return null;
    if (x.parts !== undefined && (!Number.isInteger(x.parts) || x.parts < 1 || x.parts > 100 || !Number.isInteger(x.part) || x.part < 1 || x.part > x.parts)) return null;
    const ids = new Set<string>();
    const events: DigestEvent[] = [];
    for (const e of x.events) {
      if (!e || !str(e.id, 300) || !e.id || ids.has(e.id) || !str(e.channel, 80) || !str(e.person, 160) || !str(e.inbound) || !['replied','needs_reply','no_reply_needed'].includes(e.state) || (e.state === 'replied' && (!str(e.reply) || !e.reply.trim()))) return null;
      ids.add(e.id);
      events.push({id:e.id,channel:e.channel,person:e.person,inbound:e.inbound,state:e.state,reply:str(e.reply)?e.reply:undefined,actor:str(e.actor,100)?e.actor:undefined,url:safeSourceLink(e.url)});
    }
    const sources = x.sources.map((s: any) => {
      if (!s || !str(s.channel,80) || !['checked','partial','unavailable'].includes(s.state) || !str(s.detail,800)) throw new Error('Invalid source');
      return {channel:s.channel,state:s.state,detail:s.detail};
    });
    return {date:x.date,checkedAt:x.checkedAt,sources,events,part:x.part,parts:x.parts};
  } catch { return null; }
}
export function summarizeDigest(digest: CommunicationDigest) {
  return {replies:digest.events.filter(e=>e.state==='replied').length, awaiting:digest.events.filter(e=>e.state==='needs_reply').length, noReply:digest.events.filter(e=>e.state==='no_reply_needed').length, limited:digest.sources.filter(s=>s.state!=='checked').length};
}
export function newestDigest(notes: {note: string; created_at: string}[], date:string): CommunicationDigest | null {
  const parsed=notes.map(n=>parseDigest(n.note,date)).filter((n): n is CommunicationDigest=>n!==null).sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt));
  if(!parsed.length) return null;
  const latest=parsed[0]; if(!latest.parts || latest.parts===1) return latest;
  const parts=new Map<number,CommunicationDigest>(); for(const n of parsed)if(n.checkedAt===latest.checkedAt&&n.parts===latest.parts&&n.part)parts.set(n.part,n);
  const events=new Map<string,DigestEvent>(); const sources=new Map<string,CommunicationDigest['sources'][number]>();
  for(const n of Array.from(parts.values())){for(const e of n.events)events.set(e.id,e);for(const s of n.sources)sources.set(s.channel,s);}
  if(parts.size!==latest.parts)sources.set('Saved digest',{channel:'Saved digest',state:'partial',detail:'One or more report parts were not saved; counts cover only the available parts.'});
  return {...latest,events:Array.from(events.values()),sources:Array.from(sources.values())};
}
