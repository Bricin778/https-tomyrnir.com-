import{participants}from'./bracket.mjs';
export function seriesScore(room,rows){
 const progress=seriesProgress(room,rows);if(!progress.complete)throw Error(progress.notice);return progress.score;
}
export function roundWinner(a,b){return a!==null&&b!==null&&Math.max(a,b)>=13&&Math.abs(a-b)>=2?(a>b?0:1):null;}
export function seriesProgress(room,rows){
 if(!room||room.phase!=='done')throw Error('Сначала завершите пик-бан карт.');
 const count=room.format==='BO5'?5:room.format==='BO3'?3:1,need=Math.floor(count/2)+1;
 if(!Array.isArray(rows)||rows.length!==count||room.picks.length!==count)throw Error('Список карт не соответствует формату серии.');
 let a=0,b=0,pending=false,notice=null;
 for(let i=0;i<rows.length;i++){const r=rows[i];if(r.map!==room.picks[i].map)throw Error('Карты должны соответствовать пик-бану.');if(r.a===null&&r.b===null){pending=true;continue;}if(!Number.isInteger(r.a)||!Number.isInteger(r.b)||r.a<0||r.b<0||r.a>999||r.b>999)throw Error('Укажите целый счёт обеих команд от 0 до 999 либо оставьте оба поля пустыми.');if(a===need||b===need){notice='Серия уже выиграна. Очистите счёт лишних карт после её завершения. Текущие данные можно сохранить.';continue;}if(pending){notice='Предыдущая карта не завершена или пропущена. Текущие данные можно сохранить.';}const winning=roundWinner(r.a,r.b);if(winning===null){pending=true;notice=notice||'Есть незавершённая карта. Текущий счёт можно сохранить.';continue;}if(winning===0)a++;else b++;}
 const complete=!notice&&(a===need||b===need);return{score:{a,b,unit:'maps'},complete,notice:complete?null:notice||'Серия продолжается: для победы нужно '+need+' выигранных карт.'};
}
export function seriesDetails(source,id,input,room){
 const progress=seriesProgress(room,input.mapResults),state=structuredClone(source),m=state.matches.find(m=>m.id===id);if(!m)throw Error('Матч не найден.');
 m.score=progress.score;m.mapResults=input.mapResults.map(r=>({...r,videoUrl:youtubeUrl(r.videoUrl??null)}));if(input.videoUrl!==undefined)m.videoUrl=youtubeUrl(input.videoUrl);return state;
}
export function youtubeUrl(value){
 if(value===null||value==='')return null;if(typeof value!=='string'||value.length>1000)throw Error('Укажите ссылку на запись YouTube.');
 let u;try{u=new URL(value.trim())}catch{throw Error('Укажите корректную ссылку YouTube.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Используйте HTTPS-ссылку YouTube.');
 let id;if(u.hostname==='youtu.be')id=u.pathname.slice(1).replace(/\/$/,'');else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){if(u.pathname==='/watch')id=u.searchParams.get('v');else id=u.pathname.match(/^\/(?:live|shorts|embed)\/([\w-]{11})\/?$/)?.[1];}
 if(!id||!/^[-\w]{11}$/.test(id))throw Error('Нужна ссылка на конкретное видео YouTube.');
 const result=new URL('https://www.youtube.com/watch');result.searchParams.set('v',id);const t=u.searchParams.get('t');if(t&&/^\d{1,7}(?:s)?$/.test(t))result.searchParams.set('t',t);return result.href;
}
export function matchDetails(source,id,input,room=null){
 const state=structuredClone(source),m=state.matches.find(m=>m.id===id);if(!m)throw Error('Матч не найден.');
 if(!m.winner)throw Error('Сначала отметьте победителя матча.');
 if(input.score!==undefined){const score=input.score;if(score===null)m.score=null;else{if(!score||!Number.isInteger(score.a)||!Number.isInteger(score.b)||score.a<0||score.b<0||score.a>999||score.b>999||!['rounds','maps'].includes(score.unit))throw Error('Счёт — целые числа от 0 до 999.');if(score.a===score.b)throw Error('У завершённого матча не может быть ничьей.');const pair=participants(state,m);if(pair[score.a>score.b?0:1]!==m.winner)throw Error('Счёт должен соответствовать отмеченному победителю.');m.score={a:score.a,b:score.b,unit:score.unit};}}
 if(input.videoUrl!==undefined)m.videoUrl=youtubeUrl(input.videoUrl);
 if(input.mapResults!==undefined){
  if(!room||room.phase!=='done')throw Error('Сначала завершите пик-бан карт.');
  const picks=room.picks||[];
  if(!Array.isArray(input.mapResults)||input.mapResults.length!==picks.length)throw Error('Список карт изменился. Откройте результат заново.');
  m.mapResults=input.mapResults.map((row,i)=>{if(row.map!==picks[i].map)throw Error('Карты должны соответствовать пик-бану.');const blank=row.a===null&&row.b===null;if(!blank&&(!Number.isInteger(row.a)||!Number.isInteger(row.b)||row.a<0||row.b<0||row.a>999||row.b>999||row.a===row.b))throw Error('Укажите разный целый счёт обеих команд либо оставьте карту несыгранной.');return{map:picks[i].map,a:row.a,b:row.b,videoUrl:youtubeUrl(row.videoUrl??null)};});
 }
 return state;
}
