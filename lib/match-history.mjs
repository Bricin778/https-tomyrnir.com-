import {participants} from './bracket.mjs';
export function matchHistory(tournaments,rooms){const roomById=new Map(rooms.map(r=>[r.id,r.state]));return tournaments.flatMap(t=>t.state.matches.filter(m=>m.winner).map(m=>{const pair=participants(t.state,m),room=roomById.get(m.roomId),rounds=Math.max(...t.state.matches.filter(x=>x.lane===m.lane).map(x=>x.round));return{id:t.id+':'+m.id,tournament:t.state.title,teams:pair,winner:m.winner,score:m.score||null,videoUrl:m.videoUrl||null,mapResults:m.mapResults||[],stage:m.lane==='lower'?(m.round===rounds?'Матч за 3 место':'Нижняя сетка · раунд '+(m.round+1)):(m.round===rounds?'Финал':m.round===rounds-1?'Полуфинал':m.round===rounds-2?'Четвертьфинал':'1/8 финала'),roomId:room?m.roomId:null,maps:room?.picks?.map(p=>p.map)||[]};})).reverse();}


