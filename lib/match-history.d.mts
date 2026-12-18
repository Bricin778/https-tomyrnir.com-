import type{BracketState,Match}from'./bracket.mjs';
export type HistoryMatch={id:string,tournament:string,teams:(string|null)[],winner:string,score?:Match["score"],videoUrl?:string|null,mapResults?:Match['mapResults'],stage:string,roomId:string|null,maps:string[]};
export function matchHistory(tournaments:{id:string,state:BracketState}[],rooms:{id:string,state:{picks?:{map:string}[]}}[]):HistoryMatch[];


