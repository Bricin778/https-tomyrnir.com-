const ref=(id,result='winner')=>({match:id,result});
export function makeBracket(title,teams){
 if(![4,8,16].includes(teams.length))throw Error('Для сетки нужно 4, 8 или 16 команд.');
 if(new Set(teams.map(t=>t.toLowerCase())).size!==teams.length)throw Error('Названия команд должны быть разными.');
 const matches=[],rounds=Math.log2(teams.length);let prev=[];
 for(let r=0;r<rounds;r++){const ids=[];for(let i=0;i<teams.length/2**(r+1);i++){const id=`u${r}-${i}`;matches.push({id,lane:'upper',round:r,sources:r?[ref(prev[i*2]),ref(prev[i*2+1])]:[teams[i*2],teams[i*2+1]],winner:null,roomId:null});ids.push(id);}prev=ids;}
 if(teams.length===4)matches.push({id:'l0-0',lane:'lower',round:0,sources:[ref('u0-0','loser'),ref('u0-1','loser')],winner:null,roomId:null});
 else{let lower=[];for(let i=0;i<teams.length/4;i++){const id=`l0-${i}`;matches.push({id,lane:'lower',round:0,sources:[ref(`u0-${i*2}`,'loser'),ref(`u0-${i*2+1}`,'loser')],winner:null,roomId:null});lower.push(id);}
  let lr=1;for(let ur=1;ur<rounds-1;ur++){let injected=[];for(let i=0;i<lower.length;i++){const id=`l${lr}-${i}`;matches.push({id,lane:'lower',round:lr,sources:[ref(lower[i]),ref(`u${ur}-${i}`,'loser')],winner:null,roomId:null});injected.push(id);}lr++;lower=[];for(let i=0;i<injected.length/2;i++){const id=`l${lr}-${i}`;matches.push({id,lane:'lower',round:lr,sources:[ref(injected[i*2]),ref(injected[i*2+1])],winner:null,roomId:null});lower.push(id);}lr++;}
 }
 return{title,teams,matches};
}
export function participants(s,m){return m.sources.map(src=>{if(typeof src==='string')return src;const source=s.matches.find(x=>x.id===src.match);if(!source?.winner)return null;return src.result==='winner'?source.winner:participants(s,source).find(t=>t!==source.winner)||null;});}
export function setWinner(source,id,winner){
 const s=structuredClone(source),m=s.matches.find(m=>m.id===id);if(!m)throw Error('Матч не найден.');
 const pair=participants(s,m);if(pair.some(t=>!t)||!pair.includes(winner))throw Error('Сначала завершите предыдущие матчи.');
 if(m.winner&&m.winner!==winner){const affected=new Set([id]);for(const x of s.matches){if(x.sources.some(src=>typeof src!=='string'&&affected.has(src.match))){if(x.winner||x.roomId)throw Error('Следующий матч уже начат. Сначала завершите текущую сетку.');affected.add(x.id);}}}
 m.winner=winner;return s;
}
export function placements(s){const upper=s.matches.filter(m=>m.lane==='upper').at(-1),lower=s.matches.filter(m=>m.lane==='lower').at(-1);return[first(s,upper),upper?.winner?participants(s,upper).find(t=>t!==upper.winner):null,first(s,lower)];}
export function resultImpact(s,id){
 if(!s.matches.some(m=>m.id===id))throw Error('Матч не найден.');
 const affected=new Set([id]);let changed=true;
 while(changed){changed=false;for(const m of s.matches)if(!affected.has(m.id)&&m.sources.some(src=>typeof src!=='string'&&affected.has(src.match))){affected.add(m.id);changed=true;}}
 return s.matches.filter(m=>m.id!==id&&affected.has(m.id));
}
export function correctResult(source,id,winner){
 const state=structuredClone(source),match=state.matches.find(m=>m.id===id);if(!match)throw Error('Матч не найден.');
 if(winner!==null){const pair=participants(state,match);if(pair.some(t=>!t)||!pair.includes(winner))throw Error('Выберите одну из команд этого матча.');}
 if(match.winner===winner)return{state,resetMatches:[],roomIds:[]};
 const affected=resultImpact(state,id),roomIds=affected.map(m=>m.roomId).filter(Boolean);
 for(const m of affected){m.winner=null;m.roomId=null;m.score=null;m.videoUrl=null;m.mapResults=[];}
 match.score=null;match.mapResults=[];if(winner===null)match.videoUrl=null;
 match.winner=winner;
 return{state,resetMatches:affected.map(m=>m.id),roomIds};
}
export function scheduleMatch(source,id,startAt,duration=60){
 const state=structuredClone(source),m=state.matches.find(m=>m.id===id);if(!m)throw Error('Матч не найден.');
 if(startAt!==null&&(typeof startAt!=='string'||!Number.isFinite(Date.parse(startAt))||Date.parse(startAt)<Date.UTC(2020,0,1)||Date.parse(startAt)>Date.UTC(2100,0,1)))throw Error('Укажите корректные дату и время.');
 if(!Number.isInteger(duration)||duration<15||duration>480)throw Error('Длительность — от 15 до 480 минут.');
 m.startAt=startAt===null?null:new Date(startAt).toISOString();m.duration=duration;return state;
}
export function reorderTeams(source,teams){
 const affected=pairingImpact(source,teams);
 const state=structuredClone(source);state.teams=[...teams];const first=state.matches.filter(m=>m.lane==='upper'&&m.round===0);first.forEach((m,i)=>m.sources=[teams[i*2],teams[i*2+1]]);for(const m of state.matches)if(affected.some(x=>x.id===m.id)){m.winner=null;m.roomId=null;m.score=null;m.mapResults=[];m.videoUrl=null;}return state;
}
export function pairingImpact(source,teams){
 if(!Array.isArray(teams)||teams.length!==source.teams.length||new Set(teams).size!==teams.length||teams.some(t=>!source.teams.includes(t)))throw Error('Каждая команда должна присутствовать ровно один раз.');
 const affected=new Set();source.matches.filter(m=>m.lane==='upper'&&m.round===0).forEach((m,i)=>{if(m.sources[0]!==teams[i*2]||m.sources[1]!==teams[i*2+1]){affected.add(m.id);for(const dep of resultImpact(source,m.id))affected.add(dep.id);}});return source.matches.filter(m=>affected.has(m.id));
}
function first(s,m){return m?.winner||null;}

