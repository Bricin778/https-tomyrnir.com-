const fields=['nickname','steam','discord','faceit','team','rating'];
export function validateRegistration(input){
 const data={};
 for(const key of fields){if(typeof input?.[key]!=='string'||!input[key].trim()||input[key].trim().length>300)throw Error('Заполните все поля (не более 300 символов в каждом).');data[key]=input[key].trim();}
 const url=(raw,host,path)=>{let u;try{u=new URL(raw)}catch{throw Error('Проверьте ссылку на профиль '+host+'.')}if(u.protocol!=='https:'||u.username||u.password||u.port||(u.hostname!==host&&u.hostname!=='www.'+host)||!path.test(u.pathname))throw Error('Укажите HTTPS-ссылку на ваш профиль '+host+'.');u.hash='';u.search='';return u;};
 const steam=url(data.steam,'steamcommunity.com',/^\/(id\/[^/]+|profiles\/\d{17})\/?$/);data.steam=steam.href;const steamKey=steam.pathname.replace(/\/$/,'').toLowerCase();
 if(!/^нет$/i.test(data.faceit))data.faceit=url(data.faceit,'faceit.com',/^\/(?:[a-z]{2}\/)?players\/[^/]+\/?$/i).href;else data.faceit='нет';
 if(/^(нет|без команды|ищу команду)$/i.test(data.team))throw Error('Участие возможно только в составе команды. Укажите её название.');
 return {data,steamKey};
}
