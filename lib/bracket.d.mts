export type Source=string|{match:string,result:string};
export type Match={id:string,lane:string,round:number,sources:Source[],winner:string|null,roomId:string|null,startAt?:string|null,duration?:number,score?:{a:number,b:number,unit:'rounds'|'maps'}|null,videoUrl?:string|null,mapResults?:{map:string,a:number|null,b:number|null,videoUrl:string|null}[]};
export type BracketState={title:string,teams:string[],matches:Match[],rosters?:Record<string,string[]>,reserves?:Record<string,string[]>,logos?:Record<string,string>};
export function makeBracket(title:string,teams:string[]):BracketState;
export function participants(s:BracketState,m:Match):(string|null)[];
export function setWinner(s:BracketState,id:string,winner:string):BracketState;
export function placements(s:BracketState):(string|null|undefined)[];
export function resultImpact(s:BracketState,id:string):Match[];
export function correctResult(s:BracketState,id:string,winner:string|null):{state:BracketState,resetMatches:string[],roomIds:string[]};
export function scheduleMatch(s:BracketState,id:string,startAt:string|null,duration?:number):BracketState;
export function reorderTeams(s:BracketState,teams:string[]):BracketState;



export function pairingImpact(s:BracketState,teams:string[]):Match[];
