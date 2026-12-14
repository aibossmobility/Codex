import { createHash } from "node:crypto";
import type { Database } from "better-sqlite3";
import type { Express, RequestHandler } from "express";
import { papaListeningPage } from "./papa-listening-page";
const sourceKeys = new Set(["brotherhood", "papa-life", "direct"]);
const choices = new Set(["words", "past", "space", "else"]);
const sourceLabel: Record<string, string> = {brotherhood:"Brotherhood", "papa-life":"Papa Life", direct:"Direct"};
const themeLabel: Record<string, string> = {words:"Not sure what to say", past:"The past makes it hard", space:"Respecting their space", else:"Something else", note:"Other written answer"};
const asText = (x: unknown) => typeof x === "string" ? x.trim() : "";
const pacific = (t: Date) => new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(t);
export function validListeningDate(day: string) {
  const t = new Date(day+"T00:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(+t) && t.toISOString().slice(0,10) === day;
}
export function normalizeListening(body: Record<string, unknown>) {
  const visit = asText(body.visit);
  if (!/^[a-f0-9-]{36}$/i.test(visit)) return null;
  const source = sourceKeys.has(asText(body.source)) ? asText(body.source) : "direct";
  const id = createHash("sha256").update(visit).digest("hex");
  const answer = asText(body.answer);
  const note = asText(body.note);
  const follow = body.follow === true;
  const email = follow ? asText(body.email) : "";
  if ((answer && !choices.has(answer)) || note.length > 500 || email.length > 254) return null;
  if (follow && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
  if ((answer || note) && body.save !== true) return null;
  if (!answer && !note && !follow) return null;
  return {id,source,theme:answer || (note ? "note" : ""),note,email};
}
export function setupListening(db: Database) {
  db.exec(`CREATE TABLE IF NOT EXISTS papa_listening_visits (
    day TEXT NOT NULL, source TEXT NOT NULL, visit_id TEXT NOT NULL,
    PRIMARY KEY(day,visit_id)
  );
  CREATE TABLE IF NOT EXISTS papa_listening_answers (
    visit_id TEXT PRIMARY KEY, day TEXT NOT NULL, source TEXT NOT NULL,
    theme TEXT NOT NULL, note TEXT NOT NULL, followup_email TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS papa_listening_answers_day ON papa_listening_answers(day);`);
}
export function installPapaListeningRoutes(app: Express, db: Database, requireAuth: RequestHandler, secureSession: boolean) {
  const owner = asText(process.env.PAPA_LISTENING_OWNER_EMAIL).toLowerCase();
  if (process.env.PAPA_LISTENING_PILOT_ENABLED !== "1" || !secureSession || !owner) return;
  setupListening(db);
  const publicPaths = ["/fatherhood-listening","/fatherhood-listening/"];
  const pageAPI = "/api/papa-listening";
  const origin = /^(https:\/\/(www\.)?papalifecoach\.com)$/i;
  const dailyLimit = 160;
  const limits = new Map<string,{bucket:number;count:number}>();
  let lastPurge = "";
  const keepPrivate: RequestHandler = (req,res,next) => {
    res.set("Cache-Control","private, no-store");
    const identity = req.session as typeof req.session & {adminUser?:{email?:string}};
    if (!owner || asText(identity?.adminUser?.email).toLowerCase() !== owner) {
      res.status(403).json({ok:false,error:"Owner access is required."}); return;
    }
    next();
  };
  const safePublic: RequestHandler = (req,res,next) => {
    res.set("Cache-Control","no-store");
    if (!origin.test(req.get("origin") || "") || !req.is("application/json")) {
      res.status(403).json({ok:false}); return;
    }
    const now = Date.now(), key = req.ip || "unknown", bucket = Math.floor(now/60000);
    if (limits.size > 3000) limits.forEach((row, id) => { if (row.bucket !== bucket) limits.delete(id); });
    if (limits.size > 4000 && !limits.has(key)) {res.status(429).json({ok:false});return;}
    const row = limits.get(key);
    const count = row?.bucket === bucket ? row.count + 1 : 1;
    limits.set(key,{bucket,count});
    if (count > 24) { res.status(429).json({ok:false});return; }
    next();
  };
  function prune(today: string) {
    if (today === lastPurge) return;
    const cutoff= pacific(new Date(Date.now()-90*86400000));
    db.prepare("DELETE FROM papa_listening_visits WHERE day < ?").run(cutoff);
    db.prepare("DELETE FROM papa_listening_answers WHERE day < ?").run(cutoff);
    lastPurge=today;
  }
  app.get(publicPaths,(_req,res)=>{
    res.set({"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"});
    res.type("html").send(papaListeningPage);
  });
  app.post(pageAPI+"/visit",safePublic,(req,res)=>{
    const visit=asText(req.body?.visit);
    if (!/^[a-f0-9-]{36}$/i.test(visit)) return res.status(400).json({ok:false});
    const source=sourceKeys.has(asText(req.body?.source))?asText(req.body.source):"direct";
    const id=createHash("sha256").update(visit).digest("hex"), day=pacific(new Date());
    try {
      prune(day);
      db.prepare(`INSERT OR IGNORE INTO papa_listening_visits(day,source,visit_id)
        SELECT ?,?,? WHERE (SELECT COUNT(*) FROM papa_listening_visits WHERE day=?) < 2000`).run(day,source,id,day);
      return res.json({ok:true});
    } catch {return res.status(503).json({ok:false});}
  });
  app.post(pageAPI+"/response",safePublic,(req,res)=>{
    const data=normalizeListening(req.body || {});
    if (!data) return res.status(400).json({ok:false,error:"Choose an answer and allow saving, or request an email reply."});
    const day=pacific(new Date());
    try {
      prune(day);
      const status=db.transaction(()=>{
        const prior=db.prepare("SELECT 1 FROM papa_listening_answers WHERE visit_id=?").get(data.id);
        if (prior) return "duplicate";
        db.prepare(`INSERT OR IGNORE INTO papa_listening_visits(day,source,visit_id)
          SELECT ?,?,? WHERE (SELECT COUNT(*) FROM papa_listening_visits WHERE day=?) < 2000`).run(day,data.source,data.id,day);
        const saved=db.prepare(`INSERT INTO papa_listening_answers(visit_id,day,source,theme,note,followup_email)
          SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM papa_listening_answers WHERE day=?) < ?`)
          .run(data.id,day,data.source,data.theme,data.note,data.email,day,dailyLimit);
        return saved.changes ? "saved" : "full";
      })();
      if (status === "full") return res.status(429).json({ok:false,error:"The pilot is full for today. You can still use the message above."});
      return res.json({ok:true});
    } catch {return res.status(503).json({ok:false,error:"Your answer wasn’t confirmed. Please try again."});}
  });
  app.get("/api/admin/papa-listening",requireAuth,keepPrivate,(req,res)=>{
    const day=asText(req.query.day)||pacific(new Date());
    if(!validListeningDate(day)) return res.status(400).json({ok:false,error:"Invalid report date."});
    try {
      prune(pacific(new Date()));
      const {visits}=db.prepare("SELECT COUNT(*) visits FROM papa_listening_visits WHERE day=?").get(day) as {visits:number};
      const rows=db.prepare("SELECT source,theme,note,followup_email FROM papa_listening_answers WHERE day=? ORDER BY rowid").all(day) as {source:string;theme:string;note:string;followup_email:string}[];
      const breakdown=db.prepare("SELECT source,COUNT(*) visits FROM papa_listening_visits WHERE day=? GROUP BY source").all(day) as {source:string;visits:number}[];
      const count=rows.filter(x=>x.theme).length, requested=rows.filter(x=>x.followup_email).length;
      const sources=breakdown.map(x=>`${sourceLabel[x.source]||"Direct"}: ${x.visits}`).join(", ");
      const themes=Array.from(new Set(rows.map(x=>themeLabel[x.theme]).filter(Boolean))).join("; ");
      return res.json({ok:true,visits,answers:count,requested,rows:rows.map(x=>({...x,source:sourceLabel[x.source]||"Direct",theme:themeLabel[x.theme]||""})),draft:{
        outreach:`Papa Life listening page: ${visits} visit(s), ${count} response(s). ${sources||"No source records."} Visits are not conversations.`,
        pipeline:`${requested} person(s) requested email follow-up. No one was contacted automatically.`,
        research:themes?`Themes dads selected: ${themes}.`:"No listening themes submitted for this date."
      }});
    } catch{return res.status(500).json({ok:false,error:"Could not read listening activity."});}
  });
}
