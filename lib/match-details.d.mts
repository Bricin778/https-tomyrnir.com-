import type{BracketState,Match}from'./bracket.mjs';
export function youtubeUrl(value:unknown):string|null;
export function matchDetails(source:BracketState,id:string,input:{score?:Match['score'],videoUrl?:unknown,mapResults?:Match['mapResults']},room?:any):BracketState;


export function seriesScore(room:any,rows:Match['mapResults']):{a:number,b:number,unit:'maps'};

export function roundWinner(a:number|null,b:number|null):0|1|null;
export function seriesProgress(room:any,rows:Match['mapResults']):{score:{a:number,b:number,unit:'maps'},complete:boolean,notice:string|null};
export function seriesDetails(source:BracketState,id:string,input:{mapResults:Match['mapResults'],videoUrl?:unknown},room:any):BracketState;
