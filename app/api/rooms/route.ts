import { env } from 'cloudflare:workers';
import { createState, applyAction } from '../../../lib/veto.mjs';
import { isAdmin,seal } from '../../../lib/admin';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
async function hash(t:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
export async function GET(req:Request){
  const id=new URL(req.url).searchParams.get('id');
  if(!id||!/^[-\w]{8,50}$/.test(id))return json({error:'Некорректная ссылка комнаты.'},400);
  const r=await env.DB.prepare('SELECT state, version FROM rooms WHERE id = ? AND deleted_at IS NULL').bind(id).first<{state:string,version:number}>();
  if(!r)return json({error:'Комната не найдена.'},404);
  return json({state:JSON.parse(r.state),version:r.version});
}
export async function POST(req:Request){
 try{
  if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Недопустимый запрос.'},403);
  if(Number(req.headers.get('content-length')||0)>4096)return json({error:'Слишком большой запрос.'},413);
  const body=await req.json() as {action?:string,a?:string,b?:string,format?:string,extra?:boolean,id?:string,token?:string,version?:number,value?:string};
  if(body.action==='create'){
   if(!await isAdmin())return json({error:'Создавать матчи может только администратор.'},403);
   if(!['BO1','BO3','BO5'].includes(body.format||''))return json({error:'Выберите BO1, BO3 или BO5.'},400);
   const a=String(body.a||'').trim(),b=String(body.b||'').trim();
   if(!a||!b||a.length>40||b.length>40||a.toLowerCase()===b.toLowerCase())return json({error:'Введите два разных названия команды, до 40 символов.'},400);
   const id=crypto.randomUUID().slice(0,18),tokenA=crypto.randomUUID(),tokenB=crypto.randomUUID();
   const state=createState(a,b,body.format==='BO5'?'BO5':body.format==='BO3'?'BO3':'BO1',!!body.extra);
   await env.DB.prepare('INSERT INTO rooms (id,state,token_a,token_b,version,created_at,admin_links) VALUES (?,?,?,?,0,?,?)').bind(id,JSON.stringify(state),await hash(tokenA),await hash(tokenB),new Date().toISOString(),await seal({A:tokenA,B:tokenB})).run();
   return json({id,tokenA,tokenB,state,version:0});
  }
  const id=String(body.id||''), token=String(body.token||'');
  const r=await env.DB.prepare('SELECT * FROM rooms WHERE id = ? AND deleted_at IS NULL').bind(id).first<{state:string,token_a:string,token_b:string,version:number}>();
  if(!r)return json({error:'Комната не найдена.'},404);
  const h=await hash(token),team=h===r.token_a?'A':h===r.token_b?'B':null;
  if(!team)return json({error:'Для хода откройте ссылку своей команды.'},403);
  if(body.version!==r.version)return json({error:'В комнате уже был сделан ход. Обновляю данные.'},409);
  const state=applyAction(JSON.parse(r.state),team,String(body.value||''));
  const result=await env.DB.prepare('UPDATE rooms SET state = ?, version = version + 1 WHERE id = ? AND version = ? AND deleted_at IS NULL').bind(JSON.stringify(state),id,r.version).run();
  if(!result.meta.changes)return json({error:'Ход уже изменился. Обновите комнату.'},409);
  return json({state,version:r.version+1});
 }catch(e){return json({error:e instanceof Error&&/команд|карт|CT|ход/.test(e.message)?e.message:'Не удалось сохранить ход. Попробуйте ещё раз.'},400);}
}




