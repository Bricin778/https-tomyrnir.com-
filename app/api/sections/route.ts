import {env} from 'cloudflare:workers';
import {isAdmin} from '../../../lib/admin';
const keys=['rules','rewards','help'];
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:Request){const key=new URL(req.url).searchParams.get('key')||'';if(!keys.includes(key))return json({error:'Раздел не найден.'},404);const row=await env.DB.prepare('SELECT body,version FROM site_sections WHERE key=?').bind(key).first<{body:string,version:number}>();return json(row||{body:'',version:0});}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin||!await isAdmin())return json({error:'Редактирование доступно только администратору.'},403);
 if(Number(req.headers.get('content-length')||0)>100000)return json({error:'Текст слишком большой.'},413);
 try{const b=await req.json() as {key:string,body:string,version:number};if(!keys.includes(b.key)||typeof b.body!=='string'||b.body.length>20000||!Number.isInteger(b.version)||b.version<0)return json({error:'Проверьте раздел и текст (до 20 000 символов).'},400);const body=b.body.trim(),now=new Date().toISOString();const result=b.version===0?await env.DB.prepare('INSERT INTO site_sections (key,body,version,updated_at) VALUES (?,?,1,?) ON CONFLICT(key) DO NOTHING').bind(b.key,body,now).run():await env.DB.prepare('UPDATE site_sections SET body=?,version=version+1,updated_at=? WHERE key=? AND version=?').bind(body,now,b.key,b.version).run();if(!result.meta.changes)return json({error:'Другой администратор уже изменил текст. Скопируйте свой черновик, отмените редактирование и обновите раздел.'},409);return json({body,version:b.version+1});}catch{return json({error:'Не удалось сохранить раздел.'},400)}
}
