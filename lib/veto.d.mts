export type Team='A'|'B';
export type State={teams:Record<Team,string>,rosters?:Record<string,string[]>,reserves?:Record<string,string[]>,logos?:Record<string,string>,format:string,pool:string[],actions:{team:Team,type:string,map:string}[],picks:{map:string,by:Team|null,chooser:Team,sides:Record<Team,string>|null}[],phase:string,sideIndex:number,deciderChooser:Team};
export const MAPS:string[];
export function createState(a:string,b:string,format:string,extra?:boolean):State;
export function current(s:State):{team:Team,type:string,map?:string}|null;
export function other(t:Team):Team;
export function applyAction(s:State,team:Team,value:string):State;


