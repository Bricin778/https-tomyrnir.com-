import{env}from'cloudflare:workers';
import{isAdmin}from'../../../lib/admin';
import{digest}from'../../../lib/local-auth';
import{validateTeamApplication}from'../../../lib/team-registration.mjs';
import{validateLogo}from'../../../lib/team-logo';
import{makeBracket}from'../../../lib/bracket.mjs';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
type Event={id:string,title:string,created_at:string,closed_at:string|null,bracket_id:string|null};
type Row={id:string,event_id:string,team:string,payload:string,created_at:string};
export async function GET(req:Request){
 const url=new URL(req.url);
 if(url.searchParams.has('config')){const event=await env.DB.prepare('SELECT id,title FROM registration_events WHERE closed_at IS NULL ORDER BY created_at DESC LIMIT 1').first();if(url.searchParams.has('manage')){if(!await isAdmin())return json({error:'Только для администрации.'},403);const latest=await env.DB.prepare('SELECT id,title,closed_at,bracket_id FROM registration_events ORDER BY created_at DESC LIMIT 1').first();return json({event:event||null,latest:latest||null});}return json({event:event||null});}
 if(!await isAdmin())return json({error:'Заявки доступны только администрации.'},403);
 const events=await env.DB.prepare('SELECT * FROM registration_events ORDER BY created_at DESC').all<Event>();
 const eventId=url.searchParams.get('event')||events.results[0]?.id;
 if(!eventId)return json({events:[],items:[]});
 const rows=await env.DB.prepare('SELECT * FROM team_applications WHERE event_id=? ORDER BY created_at ASC').bind(eventId).all<Row>();return json({events:events.results,items:rows.results.map(r=>({id:r.id,...JSON.parse(r.payload),createdAt:r.created_at}))});
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Недопустимый запрос.'},403);
 try{
 const raw=await req.text();if(raw.length>260000)return json({error:'Заявка слишком большая.'},413);const b=JSON.parse(raw);
 if(b.action==='createEvent'||b.action==='closeEvent'||b.action==='build'||b.action==='logo'||b.action==='reopenEvent'){
 if(!await isAdmin())return json({error:'Действие доступно только администрации.'},403);
 if(b.action==='logo'){
 const row=await env.DB.prepare('SELECT payload FROM team_applications WHERE id=? AND event_id=?').bind(String(b.applicationId||''),String(b.eventId||'')).first<{payload:string}>();if(!row)return json({error:'Заявка не найдена.'},404);const data=validateLogo(b.logo);if(!data)return json({error:'Выберите логотип.'},400);const logoId=crypto.randomUUID(),payload={...JSON.parse(row.payload),logoId};
 await env.DB.batch([env.DB.prepare('INSERT INTO team_logos (id,data,created_at) VALUES (?,?,?)').bind(logoId,data,new Date().toISOString()),env.DB.prepare('UPDATE team_applications SET payload=? WHERE id=?').bind(JSON.stringify(payload),b.applicationId)]);return json({ok:true});
 }
 if(b.action==='createEvent'){const title=String(b.title||'').trim();if(!title||title.length>80)return json({error:'Введите название турнира, до 80 символов.'},400);const id=crypto.randomUUID(),now=new Date().toISOString();await env.DB.batch([env.DB.prepare('UPDATE registration_events SET closed_at=? WHERE closed_at IS NULL').bind(now),env.DB.prepare('INSERT INTO registration_events (id,title,created_at) VALUES (?,?,?)').bind(id,title,now)]);return json({id},201);}
 if(b.action==='reopenEvent'){const result=await env.DB.prepare('UPDATE registration_events SET closed_at=NULL WHERE id=? AND bracket_id IS NULL AND id=(SELECT id FROM registration_events ORDER BY created_at DESC LIMIT 1) AND NOT EXISTS (SELECT 1 FROM registration_events WHERE closed_at IS NULL AND id<>?)').bind(String(b.eventId||''),String(b.eventId||'')).run();if(!result.meta.changes)return json({error:'Этот набор уже завершён или есть более новый. Откройте новый набор в разделе заявок.'},409);return json({ok:true});}
 if(b.action==='closeEvent'){await env.DB.prepare('UPDATE registration_events SET closed_at=? WHERE id=?').bind(new Date().toISOString(),String(b.eventId||'')).run();return json({ok:true});}
 const event=await env.DB.prepare('SELECT * FROM registration_events WHERE id=?').bind(String(b.eventId||'')).first<Event>();if(!event)return json({error:'Набор не найден.'},404);if(event.bracket_id)return json({error:'Сетка для этого набора уже создана.'},409);
 if(!Array.isArray(b.applicationIds)||![4,8,16].includes(b.applicationIds.length)||new Set(b.applicationIds).size!==b.applicationIds.length)return json({error:'Выберите 4, 8 или 16 разных команд.'},400);
 const rows=await env.DB.prepare('SELECT * FROM team_applications WHERE event_id=?').bind(event.id).all<Row>();const chosen=b.applicationIds.map((id:string)=>rows.results.find(r=>r.id===id));if(chosen.some((r:Row|undefined)=>!r))return json({error:'Команда не относится к этому набору.'},400);
 const state=makeBracket(event.title,chosen.map((r:Row)=>r.team));state.rosters=Object.fromEntries(chosen.map((r:Row)=>[r.team,JSON.parse(r.payload).players.map((p:{nickname:string})=>p.nickname)]));
 state.reserves=Object.fromEntries(chosen.map((r:Row)=>[r.team,(JSON.parse(r.payload).reserves||[]).map((p:{nickname:string})=>p.nickname)]));state.logos=Object.fromEntries(chosen.filter((r:Row)=>JSON.parse(r.payload).logoId).map((r:Row)=>[r.team,'/api/team-logo?id='+r.id]));
 const id=crypto.randomUUID().slice(0,18),result=await env.DB.batch([env.DB.prepare('UPDATE registration_events SET bracket_id=?,closed_at=? WHERE id=? AND bracket_id IS NULL').bind(id,new Date().toISOString(),event.id),env.DB.prepare('INSERT INTO tournaments (id,state,version,created_at) SELECT ?,?,0,? WHERE changes()=1').bind(id,JSON.stringify(state),new Date().toISOString())]);if(!result[0].meta.changes)return json({error:'Сетка уже создана другим администратором.'},409);return json({id},201);
 }
 if(b.website)return json({error:'Не удалось отправить заявку.'},400);
 const event=await env.DB.prepare('SELECT id FROM registration_events WHERE closed_at IS NULL ORDER BY created_at DESC LIMIT 1').first<{id:string}>();if(!event||event.id!==b.eventId)return json({error:'Приём заявок на этот турнир закрыт. Обновите страницу.'},409);
 const data=validateTeamApplication(b),key='team-registration:'+await digest(req.headers.get('cf-connecting-ip')||'local'),now=Date.now();
 const limit=await env.DB.prepare('INSERT INTO login_attempts (key,attempts,window_start) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<? THEN excluded.window_start ELSE window_start END RETURNING attempts').bind(key,now,now-3600000,now-3600000).first<{attempts:number}>();if((limit?.attempts||0)>10)return json({error:'Слишком много попыток. Попробуйте через час.'},429);
 const id=crypto.randomUUID(),logo=validateLogo(b.logo),logoId=logo?crypto.randomUUID():null;if(logoId)data.logoId=logoId;try{const result=await env.DB.batch([
 env.DB.prepare('INSERT INTO team_applications (id,event_id,team,team_key,payload,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM registration_events WHERE id=? AND closed_at IS NULL)').bind(id,event.id,data.team,data.team.toLocaleLowerCase('ru-RU'),JSON.stringify(data),new Date().toISOString(),event.id),
 env.DB.prepare("INSERT INTO application_players (id,event_id,application_id,steam_key) SELECT ?||'-'||key,?,?,json_extract(value,'$.steamKey') FROM json_each(?) WHERE EXISTS (SELECT 1 FROM team_applications WHERE id=?)").bind(id,event.id,id,JSON.stringify([...data.players,...(data.reserves||[])]),id),
 ...(logo&&logoId?[env.DB.prepare('INSERT INTO team_logos (id,data,created_at) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM team_applications WHERE id=?)').bind(logoId,logo,new Date().toISOString(),id)]:[])]);if(!result[0].meta.changes)return json({error:'Приём заявок закрыт.'},409);}catch{return json({error:'Команда или один из игроков уже зарегистрированы на этот турнир. Проверьте название и Steam-профили.'},409);}
 return json({ok:true},201);
 }catch(e){if(e instanceof SyntaxError)return json({error:'Проверьте заполнение заявки.'},400);return json({error:e instanceof Error&&/Название|Укажите|профиль|Заполните|Проверьте|Участие|игрок/.test(e.message)?e.message:'Не удалось сохранить заявку. Попробуйте позже.'},400);}
}




