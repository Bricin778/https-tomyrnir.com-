import {env} from 'cloudflare:workers';
import {COOKIE,digest,passwordHash,equal} from '../../../lib/local-auth';
const json=(value:unknown,status=200,extra:Record<string,string>={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...extra}});
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Недопустимый запрос.'},403);
 if(Number(req.headers.get('content-length')||0)>4096)return json({error:'Слишком большой запрос.'},413);
 try{
 const b=await req.json() as {action?:string,login?:string,password?:string};
 if(b.action==='logout'){const token=req.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);if(token)await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(await digest(token)).run();return json({ok:true},200,{'Set-Cookie':COOKIE+'=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'});}
 if(!env.ADMIN_LOCAL_LOGIN||!env.ADMIN_LOCAL_PASSWORD)return json({error:'Вход организатора ещё не настроен.'},503);
 const now=Date.now(),windowStart=now-15*60*1000;
 const ip=req.headers.get('cf-connecting-ip')||'unknown';
 const login=String(b.login||'').trim().toLowerCase().slice(0,80),password=String(b.password||'');
 if(password.length>256)return json({error:'Неверный логин или пароль.'},401);
 const keys=await Promise.all(['ip:'+ip,'login:'+login].map(digest));
 for(const [i,key] of keys.entries()){const row=await env.DB.prepare('SELECT attempts,window_start FROM login_attempts WHERE key=?').bind(key).first<{attempts:number,window_start:number}>();if(row&&row.window_start>windowStart&&row.attempts>=(i===0?20:8))return json({error:'Слишком много попыток. Попробуйте через 15 минут.'},429,{'Retry-After':'900'});}
 // Reserve attempts before password verification so parallel requests are counted too.
 await env.DB.batch(keys.map(key=>env.DB.prepare('INSERT INTO login_attempts (key,attempts,window_start) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<? THEN ? ELSE window_start END').bind(key,now,windowStart,windowStart,now)));
 const [salt,expectedHash]=env.ADMIN_LOCAL_PASSWORD.split(':');
 const actual=await passwordHash(password,salt);
 if(!equal(login,env.ADMIN_LOCAL_LOGIN.toLowerCase())||!equal(actual,expectedHash))return json({error:'Неверный логин или пароль.'},401);
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 await env.DB.batch([env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').bind(now),env.DB.prepare('DELETE FROM login_attempts WHERE window_start<? OR key=?').bind(windowStart,keys[1]),env.DB.prepare('INSERT INTO admin_sessions (token_hash,expires_at) VALUES (?,?)').bind(await digest(token),now+12*60*60*1000)]);
 return json({ok:true},200,{'Set-Cookie':COOKIE+'='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200'});
 }catch{return json({error:'Не удалось войти. Попробуйте ещё раз.'},400);}
}

