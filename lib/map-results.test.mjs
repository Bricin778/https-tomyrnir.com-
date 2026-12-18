import test from 'node:test';import assert from 'node:assert/strict';
import{makeBracket,setWinner,correctResult}from'./bracket.mjs';import{matchDetails}from'./match-details.mjs';
test('picked maps keep order, manual scores and individual recordings; reject forged maps',()=>{
 const s=setWinner(makeBracket('Test',['A','B','C','D']),'u0-0','A');
 for(const count of [1,3,5]){const maps=['Mirage','Nuke','Ancient','Inferno','Anubis'].slice(0,count),room={phase:'done',picks:maps.map(map=>({map}))},rows=maps.map((map,i)=>({map,a:i===count-1?null:13,b:i===count-1?null:9,videoUrl:'https://youtu.be/AbC123_-xyz'}));
 const result=matchDetails(s,'u0-0',{score:{a:count===1?13:2,b:count===1?9:0,unit:count===1?'rounds':'maps'},mapResults:rows},room);assert.equal(result.matches[0].winner,'A');assert.deepEqual(result.matches[0].mapResults.map(r=>r.map),maps);assert.equal(result.matches[0].mapResults[0].videoUrl,'https://www.youtube.com/watch?v=AbC123_-xyz');assert.throws(()=>matchDetails(s,'u0-0',{mapResults:rows.map(r=>({...r,map:'fake'}))},room));assert.throws(()=>matchDetails(s,'u0-0',{mapResults:rows.map(r=>({...r,a:13,b:null}))},room));assert.throws(()=>matchDetails(s,'u0-0',{mapResults:rows},{...room,phase:'maps'}));assert.deepEqual(correctResult(result,'u0-0',null).state.matches[0].mapResults,[]);
 }
});
