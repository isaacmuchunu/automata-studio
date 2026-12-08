// One native process consumes a batch of JSON requests. The independent browser
// implementations are the reference; compare language semantics, not layouts.
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {run,reachable,minimize,equivalent} from '../src/engine/dfa.js';
import {runNfa,epsilonClosure,determinize} from '../src/engine/nfa.js';
import {elementaryStep,lifeStep} from '../src/engine/cellular.js';
const jobs=[],checks=[];
function add(request,check){jobs.push(request);checks.push(check);}
const equal=expected=>actual=>assert.deepEqual(actual,expected);
const states=[{id:'0',label:'0',x:0,y:0,accepting:true},{id:'1',label:'1',x:0,y:0,accepting:false}];
for(let mask=0;mask<4;mask++)for(let bits=0;bits<16;bits++){
 let x=bits;const m={alphabet:['0','1'],start:'0',states:states.map((s,i)=>({...s,accepting:!!(mask&(1<<i))})),transitions:[]};
 for(const from of ['0','1'])for(const symbol of m.alphabet){m.transitions.push({from,symbol,to:String(x%2)});x>>=1;}
 for(const word of ['','0','1','01','110','2'])add({op:'dfa_run',machine:m,word},equal(run(m,word)));
 add({op:'dfa_reachable',machine:m},equal(reachable(m)));
 add({op:'dfa_minimize',machine:m},actual=>{assert.equal(equivalent(m,actual).equivalent,true);assert.equal(actual.states.length,minimize(m).states.length);});
 const flip={...m,states:m.states.map(s=>({...s,accepting:!s.accepting}))};
 add({op:'dfa_equivalent',left:m,right:flip},equal(equivalent(m,flip)));
}
for(let mask=0;mask<256;mask++){
 const m={states,alphabet:['0'],start:'0',transitions:[]};let bit=0;
 for(const from of ['0','1'])for(const symbol of [null,'0'])for(const to of ['0','1']){if(mask&(1<<bit))m.transitions.push({from,symbol,to});bit++;}
 for(const word of ['','0','00','1'])add({op:'nfa_run',machine:m,word},equal(runNfa(m,word)));
 add({op:'nfa_closure',machine:m,seeds:['0']},equal(epsilonClosure(m,['0'])));
 const expected=determinize(m,4);add({op:'nfa_determinize',machine:m,limit:4},actual=>{assert.equal(actual.status,expected.status);assert.equal(equivalent(actual.machine,expected.machine).equivalent,true);assert.deepEqual(actual.subsets,expected.subsets);});
}
for(let rule=0;rule<256;rule++)for(let bits=0;bits<8;bits++)for(const periodic of [false,true]){
 const row=[bits>>2&1,bits>>1&1,bits&1];add({op:'elementary',row,rule,periodic},equal(elementaryStep(row,rule,periodic?'periodic':'fixed')));
}
for(let mask=0;mask<16;mask++)for(const periodic of [false,true])for(const rule of ['B3/S23','B36/S23','B0/S']){
 const grid=[[mask&1,mask>>1&1],[mask>>2&1,mask>>3&1]];add({op:'life',grid,rule,periodic},equal(lifeStep(grid,rule,periodic?'periodic':'fixed')));
}
const binary=process.platform==='win32'?'target/debug/automata-core.exe':'target/debug/automata-core';
const proc=spawnSync(binary,[],{input:jobs.map(x=>JSON.stringify(x)).join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(proc.status,0,proc.error?.message??proc.stderr);
const rows=proc.stdout.trim().split('\n').map(JSON.parse);assert.equal(rows.length,jobs.length);
rows.forEach((r,i)=>{assert.equal(r.ok,true,JSON.stringify({request:jobs[i],error:r.error}));checks[i](r.value);});
console.log('Native parity cases: '+rows.length);
