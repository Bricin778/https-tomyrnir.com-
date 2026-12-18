import{env}from'cloudflare:workers';
import{isAdmin}from'../../../lib/admin';
import{validateRegistration}from'../../../lib/registration.mjs';
import{digest}from'../../../lib/local-auth';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function GET(){if(!await isAdmin())return json({error:'Заявки доступны только администрации.'},403);const rows=await env.DB.prepare('SELECT id,payload,created_at FROM registrations ORDER BY created_at DESC LIMIT 1000').all<{id:string,payload:string,created_at:string}>();return json({items:rows.results.map(r=>({id:r.id,...JSON.parse(r.payload),createdAt:r.created_at}))});}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Отправьте заявку через форму на сайте.'},403);
 try{
  const raw=await req.text();if(raw.length>6000)return json({error:'Заявка слишком большая.'},413);
  const input=JSON.parse(raw);if(input.website)return json({error:'Не удалось отправить заявку.'},400);
  const {data,steamKey}=validateRegistration(input);
  const key='registration:'+await digest(req.headers.get('cf-connecting-ip')||'local'),now=Date.now();
  const limit=await env.DB.prepare('INSERT INTO login_attempts (key,attempts,window_start) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<? THEN excluded.window_start ELSE window_start END RETURNING attempts').bind(key,now,now-3600000,now-3600000).first<{attempts:number}>();
  if((limit?.attempts||0)>10)return json({error:'Слишком много заявок. Попробуйте через час.'},429);
  const result=await env.DB.prepare('INSERT INTO registrations (id,steam_key,payload,created_at) VALUES (?,?,?,?) ON CONFLICT(steam_key) DO NOTHING').bind(crypto.randomUUID(),steamKey,JSON.stringify(data),new Date().toISOString()).run();
  if(!result.meta.changes)return json({error:'Для этого профиля Steam заявка уже отправлена. Если нужно исправление, обратитесь к организатору.'},409);
  return json({ok:true},201);
 }catch(e){if(e instanceof SyntaxError)return json({error:'Проверьте заполнение формы.'},400);if(e instanceof Error&&/Заполните|Проверьте|Укажите|Участие/.test(e.message))return json({error:e.message},400);return json({error:'Не удалось сохранить заявку. Попробуйте позже.'},500);}
}
