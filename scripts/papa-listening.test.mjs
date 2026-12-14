import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const code=readFileSync(new URL('../server/papa-listening-pilot.ts',import.meta.url),'utf8');
const html=stripTypeScriptTypes(readFileSync(new URL('../server/papa-listening-page.ts',import.meta.url),'utf8'));
const mod=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(code.replace('import { papaListeningPage } from "./papa-listening-page";',''))+'\n'+html).toString('base64'));
const owner='owner@example.invalid';
const requireAuth=(req,res,next)=>req.session?.adminUser ? next() : res.status(401).json({ok:false});
function make(secure=true, enabled="1"){
  process.env.PAPA_LISTENING_PILOT_ENABLED=enabled;process.env.PAPA_LISTENING_OWNER_EMAIL=owner;
  const db=new DatabaseSync(':memory:'), routes={};
  for(const [key,value] of [['transaction',fn=>()=>{db.exec('BEGIN');try {const x=fn();db.exec('COMMIT');return x;}catch(e){db.exec('ROLLBACK');throw e;}}]]) db[key]=value;
  const app={post(path,...f){routes['POST '+path]=f},get(path,...f){for(const p of [path].flat())routes['GET '+p]=f}};
  mod.installPapaListeningRoutes(app,db,requireAuth,secure);
  function call(method,path,{body={},email,origin="https://papalifecoach.com",day}={}){
    const req={body,get:k=>k==='origin'?origin:'',ip:'127.0.0.1',is:x=>x==='application/json',query:{day},session:email?{adminUser:{email}}:{}};
    const out={statusCode:200,headers:{},status(code){this.statusCode=code;return this;},json(actual){this.body=actual;return this;},send(actual){this.body=actual;return this;},type(){return this;},set(k,v){if(typeof k==='object')Object.assign(this.headers,k);else this.headers[k]=v;return this;}};
    const list=routes[method+' '+path];if(!list){out.statusCode=404;return out;}
    let ix=0;const next=()=>list[ix++]?.(req,out,next);next();return out;
  }
  return {call,db};
}
test('feature fails closed without configuration',()=>{
  for(const [security,flag] of [[false,'1'],[true,'0']]){
    const {call}=make(security,flag);assert.equal(call('GET','/fatherhood-listening').statusCode,404);
  }
});
test('page, consent, private access, deduplication and OS draft',()=>{
 const {call,db}=make();
 const visit=randomUUID(), source='brotherhood', visit2=randomUUID(), anon={visit,source,answer:'past',save:true};
 const root='/api/papa-listening', admin='/api/admin/papa-listening';
 const page=call('GET','/fatherhood-listening');
 assert.equal(page.statusCode,200);assert.match(page.body,/One way to reach out/);assert.doesNotMatch(page.body,/private report preview|sample data only/);
 assert.equal(call('POST',root+'/visit',{body:{visit,source}}).statusCode,200);
 assert.equal(call('POST',root+'/visit',{body:{visit,source}}).statusCode,200);
 assert.equal(call('POST',root+'/response',{body:{...anon,save:false}}).statusCode,400);
 assert.equal(call('POST',root+'/response',{body:anon,origin:'https://somewhere.example'}).statusCode,403);
 assert.equal(call('POST',root+'/response',{body:anon}).statusCode,200);
 assert.equal(call('POST',root+'/response',{body:anon}).statusCode,200);
 assert.equal(call('POST',root+'/response',{body:{visit:visit2,source,follow:true,email:'sample@example.invalid'}}).statusCode,200);
 assert.equal(call('GET',admin).statusCode,401);assert.equal(call('GET',admin,{email:'other@example.invalid'}).statusCode,403);
 const result=call('GET',admin,{email:owner});
 assert.equal(result.headers['Cache-Control'],'private, no-store');
 assert.deepEqual([result.body.visits,result.body.answers,result.body.requested],[2,1,1]);
 assert.match(result.body.draft.outreach,/Brotherhood: 2/);assert.doesNotMatch(JSON.stringify(result.body.draft),/sample@example|followup_email/);
 assert.equal(result.body.rows[0].followup_email,'');assert.equal(result.body.rows[1].followup_email,'sample@example.invalid');
 assert.equal(db.prepare('SELECT COUNT(*) count FROM papa_listening_answers').get().count,2);
 assert.equal(call('GET',admin,{email:owner,day:'2026-02-30'}).statusCode,400);
});
