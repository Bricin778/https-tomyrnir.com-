import {test} from 'node:test';import assert from 'node:assert/strict';
import{createState,current,applyAction}from './veto.mjs';
for(const format of ['BO1','BO3','BO5'])for(const extra of [false,true])test(format+' '+(extra?8:7)+' maps and sides',()=>{
 let s=createState('Alpha','Bravo',format,extra);const snapshot=structuredClone(s);
 assert.throws(()=>applyAction(s,'B','Mirage'));
 s=applyAction(s,'A','Mirage');assert.equal(snapshot.actions.length,0);
 assert.throws(()=>applyAction(s,'B','Mirage'));
 while(s.phase==='maps'){const turn=current(s);const map=s.pool.find(m=>!s.actions.some(a=>a.map===m));s=applyAction(s,turn.team,map);}
 assert.equal(s.picks.length,format==='BO5'?5:format==='BO3'?3:1);
 assert.equal(new Set(s.picks.map(p=>p.map)).size,s.picks.length);
 while(s.phase==='sides'){const turn=current(s);assert.throws(()=>applyAction(s,turn.team,'X'));s=applyAction(s,turn.team,'CT');}
 for(const p of s.picks)assert.notEqual(p.sides.A,p.sides.B);
 assert.equal(current(s),null);assert.throws(()=>applyAction(s,'A','Nuke'));
});

