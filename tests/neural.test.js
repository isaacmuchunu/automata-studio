import {test} from 'node:test';
import assert from 'node:assert/strict';
import {learnExact,trainNeural,lossGradient,predict,words} from '../src/engine/neural.js';
import {equivalent,validate} from '../src/engine/dfa.js';
const dfa=(mask,code)=>{let x=code;const m={alphabet:['0','1'],start:'0',states:['0','1'].map((id,i)=>({id,label:id,accepting:!!(mask&(1<<i)),x:0,y:0})),transitions:[]};for(const from of ['0','1'])for(const symbol of m.alphabet){m.transitions.push({from,symbol,to:String(x%2)});x>>=1;}return m;};
test('L-star learns all 64 two-state binary DFAs exactly',()=>{
 for(let f=0;f<4;f++)for(let t=0;t<16;t++){const m=dfa(f,t),r=learnExact(m);assert.equal(r.status,'exact');assert.equal(validate(r.machine).length,0);assert.equal(equivalent(m,r.machine).equivalent,true);}
 assert.equal(learnExact(dfa(1,6),{maxQueries:1}).status,'limit');
});
test('analytic gradient agrees with central finite differences',()=>{
 const m={alphabet:['a','b'],logits:[[[.2,-.1],[.4,.7]],[[.1,.3],[-.3,.1]]],final:[.4,-.2]},samples=[{word:'',label:true},{word:'ab',label:false},{word:'baa',label:true}];
 const g=lossGradient(m,samples),params=[...m.logits.flat(1),m.final],grad=[...g.logits.flat(1),g.final],h=1e-5;
 for(let i=0;i<params.length;i++)for(let j=0;j<params[i].length;j++){const x=params[i][j];params[i][j]=x+h;const plus=lossGradient(m,samples).loss;params[i][j]=x-h;const minus=lossGradient(m,samples).loss;params[i][j]=x;assert.ok(Math.abs((plus-minus)/(2*h)-grad[i][j])<1e-7);}
 for(const w of ['','a','ab','abba'])assert.ok(predict(m,w)>0&&predict(m,w)<1);
});
test('deterministic training and strictly held-out length partition',()=>{
 const m=dfa(1,6),opts={epochs:40,states:2,trainMax:3,testMax:5,seed:19};
 const a=trainNeural(m,opts),b=trainNeural(m,opts);assert.deepEqual(a,b);assert.equal(a.train.count,15);assert.equal(a.test.count,48);assert.ok(a.history.at(-1).loss<=a.history[0].loss);assert.equal(validate(a.machine).length,0);assert.deepEqual(a.equivalence,equivalent(m,a.machine));
 assert.deepEqual(words(['😀'],1,2),['😀','😀😀']);assert.throws(()=>words(['0','1'],0,20,10),RangeError);
});
