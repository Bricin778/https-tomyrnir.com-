export const MAPS = ['Mirage','Inferno','Nuke','Ancient','Anubis','Dust II','Cache','Overpass'];
export function createState(a,b,format,extra=false) {
  return {teams:{A:a,B:b},format,pool:MAPS.slice(0,extra?8:7),actions:[],picks:[],phase:'maps',sideIndex:0,deciderChooser:Math.random()<0.5?'A':'B'};
}
export const other = t => t==='A'?'B':'A';
export function current(s){
  if(s.phase==='done')return null;
  if(s.phase==='sides'){const p=s.picks[s.sideIndex];return {team:p.chooser,type:'side',map:p.map};}
  const i=s.actions.length;
  return {team:i%2?'B':'A',type:((s.format==='BO3'&&(i===2||i===3))||(s.format==='BO5'&&i>=2&&i<=5))?'pick':'ban'};
}
export function applyAction(source,team,value){
  const s=structuredClone(source), step=current(s);
  if(!step||step.team!==team)throw new Error('Сейчас ход другой команды.');
  if(step.type==='side'){
    if(!['CT','T'].includes(value))throw new Error('Выберите CT или T.');
    s.picks[s.sideIndex].sides={[team]:value,[other(team)]:value==='CT'?'T':'CT'};
    s.sideIndex++;if(s.sideIndex===s.picks.length)s.phase='done';return s;
  }
  if(!s.pool.includes(value)||s.actions.some(a=>a.map===value))throw new Error('Эта карта уже недоступна.');
  s.actions.push({team,type:step.type,map:value});
  if(step.type==='pick')s.picks.push({map:value,by:team,chooser:other(team),sides:null});
  const left=s.pool.filter(m=>!s.actions.some(a=>a.map===m));
  if(left.length===1){s.picks.push({map:left[0],by:null,chooser:s.deciderChooser,sides:null});s.phase='sides';}
  return s;
}

