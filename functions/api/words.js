// The live words of the presentation. Everyone can read them; only someone with the edit passcode can change them.
// Needs, in the Cloudflare Pages project: a D1 database bound as DB, and a secret called EDIT_PASSCODE.
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const KEY=/^[\w-]{1,60}_[\w-]{1,60}_\d{1,2}_\d{1,2}$/;
const TABLE='CREATE TABLE IF NOT EXISTS words (k TEXT PRIMARY KEY, t TEXT NOT NULL)';

async function same(a,b){ // compares in constant time
  const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  const[x,y]=await Promise.all([h(a),h(b)]);let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0;
}
async function all(db){
  const{results}=await db.prepare('SELECT k,t FROM words').all();
  return Object.fromEntries(results.map(r=>[r.k,r.t]));
}
export async function onRequestGet({env}){
  if(!env.DB)return json({error:'no database'},503);
  try{return json({words:await all(env.DB)})}
  catch(e){if(/no such table/i.test(String(e)))return json({words:{}});return json({error:'database'},503)}
}
export async function onRequestPut({request,env}){ // body: {changes:{key:"new words" or null for the original}}
  if(!env.DB||!env.EDIT_PASSCODE)return json({error:'not set up'},503);
  const given=(request.headers.get('authorization')||'').replace(/^Bearer /,'');
  let code='';try{code=decodeURIComponent(given)}catch(e){}
  if(!await same(code,env.EDIT_PASSCODE))return json({error:'passcode'},401);
  let changes;try{changes=(await request.json()).changes}catch(e){return json({error:'body'},400)}
  const list=changes&&typeof changes==='object'&&!Array.isArray(changes)?Object.entries(changes):[];
  if(!list.length||list.length>500||list.some(([k,t])=>!KEY.test(k)||!(t===null||(typeof t==='string'&&t.trim()&&t.length<=1000))))return json({error:'changes'},400);
  try{
    const db=env.DB;await db.prepare(TABLE).run();
    await db.batch(list.map(([k,t])=>t===null?db.prepare('DELETE FROM words WHERE k=?').bind(k)
      :db.prepare('INSERT INTO words (k,t) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t').bind(k,t)));
    return json({words:await all(db)});
  }catch(e){return json({error:'database'},503)}
}
