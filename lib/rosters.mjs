export function cleanRosters(teams,input){
 const rosters=Object.create(null);
 if(!input||typeof input!=='object'||Array.isArray(input))return rosters;
 for(const team of teams){const list=Object.hasOwn(input,team)?input[team]:[];if(!Array.isArray(list))throw Error('Состав команды должен быть списком игроков.');const players=list.map(n=>String(n).trim()).filter(Boolean);if(players.length>5)throw Error('Укажите не больше пяти игроков в команде.');if(players.some(n=>n.length>40))throw Error('Никнейм игрока — до 40 символов.');if(new Set(players.map(n=>n.toLowerCase())).size!==players.length)throw Error('Никнеймы внутри команды не должны повторяться.');if(players.length)rosters[team]=players;}
 return rosters;
}
