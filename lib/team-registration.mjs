import{validateRegistration}from'./registration.mjs';
export function validateTeamApplication(raw){
 const team=typeof raw?.team==='string'?raw.team.trim():'';
 if(!team||team.length>40)throw Error('Название команды — от 1 до 40 символов.');
 if(!Array.isArray(raw?.players)||raw.players.length!==5)throw Error('Укажите ровно пять игроков, включая капитана.');
 if(raw.reserves!==undefined&&(!Array.isArray(raw.reserves)||raw.reserves.length>5))throw Error('Можно указать до пяти запасных игроков.');
 const parse=list=>list.map(p=>{if(typeof p?.realName!=='string'||!p.realName.trim()||p.realName.length>100)throw Error('Укажите настоящее имя каждого игрока, до 100 символов.');const{data,steamKey}=validateRegistration({...p,team,discord:p?.discord||raw.discord});return{...data,realName:p.realName.trim(),steamKey}});
 const players=parse(raw.players),reserves=parse(raw.reserves||[]),all=[...players,...reserves];
 if(new Set(all.map(p=>p.steamKey)).size!==all.length)throw Error('У каждого основного и запасного игрока должен быть отдельный профиль Steam.');
 if(new Set(all.map(p=>p.nickname.toLowerCase())).size!==all.length)throw Error('Никнеймы основных и запасных игроков не должны повторяться.');
 return{team,discord:players[0].discord,players,reserves};
}
