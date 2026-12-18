import{matchDetails,seriesProgress,seriesDetails}from'../../../lib/match-details.mjs';
import{env}from'cloudflare:workers';import{isAdmin,seal}from'../../../lib/admin';import{makeBracket,setWinner,participants,correctResult,scheduleMatch,reorderTeams,pairingImpact,type BracketState}from'../../../lib/bracket.mjs';import{createState}from'../../../lib/veto.mjs';
import{cleanRosters}from'../../../lib/rosters.mjs';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
async function hash(t:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
export async function GET(req:Request){const url=new URL(req.url),id=url.searchParams.get('id'),trash=url.searchParams.has('trash')&&await isAdmin();if(url.searchParams.has('matchMaps')){if(!await isAdmin())return json({error:'Только для администратора.'},403);const t=await env.DB.prepare('SELECT state FROM tournaments WHERE id=? AND deleted_at IS NULL').bind(id||'').first<{state:string}>();const m=t?JSON.parse(t.state).matches.find((m:any)=>m.id===url.searchParams.get('matchMaps')):null;const r=m?.roomId?await env.DB.prepare('SELECT state FROM rooms WHERE id=? AND deleted_at IS NULL').bind(m.roomId).first<{state:string}>():null;const room=r?JSON.parse(r.state):null;return json({format:room?.format||null,ready:room?.phase==='done',maps:room?.phase==='done'?room.picks.map((p:any)=>p.map):[]});}if(id){const r=await env.DB.prepare('SELECT id,state,version FROM tournaments WHERE id=? AND deleted_at IS NULL').bind(id).first<{id:string,state:string,version:number}>();return r?json({...r,state:JSON.parse(r.state)}):json({error:'Сетка не найдена.'},404);}const rows=await env.DB.prepare('SELECT id,state,version FROM tournaments WHERE deleted_at IS '+(trash?'NOT NULL':'NULL')+' ORDER BY created_at DESC LIMIT 20').all<{id:string,state:string,version:number}>();return json({items:rows.results.map(r=>({...r,state:JSON.parse(r.state)}))});}
export async function POST(req:Request){try{
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Недопустимый запрос.'},403);
 if(!await isAdmin())return json({error:'Изменять сетку может только администратор.'},403);
 const b=await req.json() as {action:string,title?:string,teams?:string[],id?:string,match?:string,winner?:string,version?:number,format?:string,rosters?:unknown,confirmed?:boolean,startAt?:string|null,duration?:number,score?:{a:number,b:number,unit:"rounds"|"maps"}|null,videoUrl?:string|null,mapResults?:import('../../../lib/bracket.mjs').Match['mapResults']};
 if(b.action==='purge'){await env.DB.prepare('DELETE FROM tournaments WHERE deleted_at IS NOT NULL').run();return json({ok:true});}
 if(b.action==='create'){const title=String(b.title||'Томурнир').trim().slice(0,80),teams=(b.teams||[]).map(t=>String(t).trim());if(teams.some(t=>!t||t.length>40))return json({error:'Название команды должно содержать от 1 до 40 символов.'},400);const state=makeBracket(title,teams),id=crypto.randomUUID().slice(0,18);state.rosters=cleanRosters(teams,b.rosters);await env.DB.prepare('INSERT INTO tournaments (id,state,version,created_at) VALUES (?,?,0,?)').bind(id,JSON.stringify(state),new Date().toISOString()).run();return json({id,state,version:0});}
 if(b.action==='delete'||b.action==='restore'){await env.DB.prepare('UPDATE tournaments SET deleted_at=? WHERE id=?').bind(b.action==='delete'?new Date().toISOString():null,b.id||'').run();return json({ok:true});}
 const r=await env.DB.prepare('SELECT state,version FROM tournaments WHERE id=? AND deleted_at IS NULL').bind(b.id||'').first<{state:string,version:number}>();if(!r)return json({error:'Сетка не найдена.'},404);if(r.version!==b.version)return json({error:'Сетка изменилась. Обновите страницу.'},409);
 let state=JSON.parse(r.state) as BracketState; const detailMatch=state.matches.find(m=>m.id===b.match);const roomRow=detailMatch?.roomId?await env.DB.prepare('SELECT state FROM rooms WHERE id=? AND deleted_at IS NULL').bind(detailMatch.roomId).first<{state:string}>():null;const detailRoom=roomRow?JSON.parse(roomRow.state):null;
 if(b.action==='roomFormat'){
 if(!detailMatch?.roomId||!detailRoom)throw Error('Сначала создайте пик-бан.');if(!['BO1','BO3','BO5'].includes(b.format||''))throw Error('Выберите BO1, BO3 или BO5.');
 if(detailRoom.format===b.format)return json({ok:true});
 if(detailMatch.winner||detailMatch.score||detailMatch.mapResults?.some(m=>m.a!==null||m.b!==null))throw Error('В матче уже записан результат. Формат менять нельзя.');

 const live=await env.DB.prepare('SELECT state,version FROM rooms WHERE id=? AND deleted_at IS NULL').bind(detailMatch.roomId).first<{state:string,version:number}>();if(!live)throw Error('Комната не найдена.');const liveRoom=JSON.parse(live.state);if(liveRoom.actions.length&&b.confirmed!==true)throw Error('Подтвердите сброс текущего пик-бана при смене формата.');
 const next=createState(liveRoom.teams.A,liveRoom.teams.B,b.format!,liveRoom.pool.length===8);Object.assign(next,{rosters:liveRoom.rosters,reserves:liveRoom.reserves,logos:liveRoom.logos});
 const result=await env.DB.batch([env.DB.prepare('UPDATE tournaments SET version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL AND EXISTS (SELECT 1 FROM rooms WHERE id=? AND version=? AND deleted_at IS NULL)').bind(b.id,r.version,detailMatch.roomId,live.version),env.DB.prepare('UPDATE rooms SET state=?,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL AND changes()=1').bind(JSON.stringify(next),detailMatch.roomId,live.version)]);if(!result[0].meta.changes||!result[1].meta.changes)return json({error:'Матч изменился. Обновите страницу.'},409);return json({ok:true,version:r.version+1});
 }
 if(b.action==='series'){
 if(!detailMatch)throw Error('Матч не найден.');const progress=seriesProgress(detailRoom,b.mapResults),pair=participants(state,detailMatch);if(!pair.every(Boolean))throw Error('Команды матча ещё не определены.');
 const decided=progress.complete?pair[progress.score.a>progress.score.b?0:1]:null;let resetMatches:string[]=[],roomIds:string[]=[];
 if(detailMatch.winner&&detailMatch.winner!==decided){if(b.confirmed!==true)return json({error:'Результат изменится. Подтвердите сброс зависимых матчей.'},400);const correction=correctResult(state,b.match||'',decided);state=correction.state;resetMatches=correction.resetMatches;roomIds=correction.roomIds;}
 else if(decided&&!detailMatch.winner)state=setWinner(state,b.match||'',decided);
 state=seriesDetails(state,b.match||'',{mapResults:b.mapResults,videoUrl:b.videoUrl},detailRoom);
 const result=await env.DB.batch([env.DB.prepare('UPDATE tournaments SET state=?,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL').bind(JSON.stringify(state),b.id,r.version),env.DB.prepare('UPDATE rooms SET deleted_at=?,token_a=?,token_b=?,admin_links=NULL WHERE id IN (SELECT value FROM json_each(?)) AND changes()=1').bind(new Date().toISOString(),'revoked:'+crypto.randomUUID(),'revoked:'+crypto.randomUUID(),JSON.stringify(roomIds))]);if(!result[0].meta.changes)return json({error:'Сетка изменилась. Обновите страницу.'},409);return json({state,version:r.version+1,resetMatches,complete:progress.complete,notice:progress.notice});
 }
 if(b.action==='correct'){
 if(b.confirmed!==true)return json({error:'Подтвердите исправление результата.'},400);
 const correction=correctResult(state,b.match||'',b.winner||null);state=correction.state;if(state.matches.find(m=>m.id===b.match)?.winner&&(b.score!==undefined||b.videoUrl!==undefined||b.mapResults!==undefined))state=matchDetails(state,b.match||"",{score:b.score,videoUrl:b.videoUrl,mapResults:b.mapResults},detailRoom);
 const result=await env.DB.batch([
 env.DB.prepare('UPDATE tournaments SET state=?,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL').bind(JSON.stringify(state),b.id,r.version),
 env.DB.prepare('UPDATE rooms SET deleted_at=?,token_a=?,token_b=?,admin_links=NULL WHERE id IN (SELECT value FROM json_each(?)) AND changes()=1').bind(new Date().toISOString(),'revoked:'+crypto.randomUUID(),'revoked:'+crypto.randomUUID(),JSON.stringify(correction.roomIds))]);
 if(!result[0].meta.changes)return json({error:'Сетка изменилась. Обновите страницу.'},409);
 return json({state,version:r.version+1,resetMatches:correction.resetMatches});
 }
 if(b.action==='seed'){
 const previous=state;state=reorderTeams(state,b.teams||[]);const rooms=previous.matches.filter(m=>m.roomId&&!state.matches.find(n=>n.id===m.id)?.roomId).map(m=>m.roomId);
 const affected=pairingImpact(previous,b.teams||[]);if(affected.some(m=>m.roomId||m.winner||m.score||m.mapResults?.length)&&b.confirmed!==true)throw Error('Подтвердите смену пар: пик-баны, счёт и зависимые результаты изменённых пар будут сброшены.');
 const result=await env.DB.batch([env.DB.prepare('UPDATE tournaments SET state=?,version=version+1 WHERE id=? AND version=? AND deleted_at IS NULL').bind(JSON.stringify(state),b.id,r.version),env.DB.prepare('UPDATE rooms SET deleted_at=?,token_a=?,token_b=?,admin_links=NULL WHERE id IN (SELECT value FROM json_each(?)) AND changes()=1').bind(new Date().toISOString(),'revoked:'+crypto.randomUUID(),'revoked:'+crypto.randomUUID(),JSON.stringify(rooms))]);if(!result[0].meta.changes)return json({error:'Сетка изменилась. Обновите страницу.'},409);return json({state,version:r.version+1});
 }
 else if(b.action==='schedule')state=scheduleMatch(state,b.match||'',b.startAt??null,b.duration??60);
 else if(b.action==='details')state=matchDetails(state,b.match||'',{score:b.score,videoUrl:b.videoUrl,mapResults:b.mapResults},detailRoom);
 else if(b.action==='winner'){state=setWinner(state,b.match||'',b.winner||'');if(b.score!==undefined||b.videoUrl!==undefined||b.mapResults!==undefined)state=matchDetails(state,b.match||'',{score:b.score,videoUrl:b.videoUrl,mapResults:b.mapResults},detailRoom);}
 else if(b.action==='room'){
 const m=state.matches.find(m=>m.id===b.match);if(!m)return json({error:'Матч не найден.'},404);if(m.winner)return json({error:'Матч уже завершён. Создание пик-бана закрыто.'},400);if(m.roomId){const existing=await env.DB.prepare('SELECT id FROM rooms WHERE id=? AND deleted_at IS NULL').bind(m.roomId).first();if(existing)return json({roomId:m.roomId});if((m.score||m.mapResults?.length)&&b.confirmed!==true)throw Error('Подтвердите создание нового пик-бана со сбросом текущего счёта карт.');m.score=null;m.mapResults=[];m.videoUrl=null;}if(!['BO1','BO3','BO5'].includes(b.format||''))throw Error('Выберите BO1, BO3 или BO5.');const pair=participants(state,m);if(pair.some(t=>!t))return json({error:'Дождитесь определения обеих команд.'},400);
 const id=crypto.randomUUID().slice(0,18),A=crypto.randomUUID(),B=crypto.randomUUID(),room=createState(pair[0]!,pair[1]!,b.format==='BO5'?'BO5':b.format==='BO3'?'BO3':'BO1',true);room.rosters=cleanRosters(pair as string[],state.rosters);room.reserves=cleanRosters(pair as string[],state.reserves);room.logos=Object.fromEntries((pair as string[]).filter(t=>state.logos?.[t]).map(t=>[t,state.logos![t]]));m.roomId=id;
 const result=await env.DB.batch([env.DB.prepare('UPDATE tournaments SET state=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(state),b.id,r.version),env.DB.prepare('INSERT INTO rooms (id,state,token_a,token_b,version,created_at,admin_links) SELECT ?,?,?,?,0,?,? WHERE changes()=1').bind(id,JSON.stringify(room),await hash(A),await hash(B),new Date().toISOString(),await seal({A,B}))]);if(!result[0].meta.changes)return json({error:'Сетка изменилась. Обновите её.'},409);return json({roomId:id,state,version:r.version+1});
 }else return json({error:'Неизвестное действие.'},400);
 const update=await env.DB.prepare('UPDATE tournaments SET state=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(state),b.id,r.version).run();if(!update.meta.changes)return json({error:'Результат уже обновлён.'},409);return json({state,version:r.version+1});
 }catch(e){return json({error:e instanceof Error?e.message:'Не удалось сохранить сетку.'},400);}}













