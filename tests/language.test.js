import {test} from 'node:test';
import * as engine from '../src/engine/language.js';
import {validate,run} from '../src/engine/dfa.js';
function algebraTests(e,validate,run){
  let count=0;const check=(v,msg)=>{if(!v)throw Error("FAIL: "+msg);count++;};
  const valid=validate??(()=>[]);const accepts=(m,w)=>{if(run)return run(m,w).status==="accepted";let q=m.start;for(const a of w){const t=m.transitions.find(t=>t.from===q&&t.symbol===a);if(!t)return false;q=t.to;}return m.states.some(s=>s.id===q&&s.accepting);};
  const machine=(mask,code)=>{let n=code;const m={alphabet:["a","b"],start:"0",states:["0","1"].map((id,i)=>({id,label:id,accepting:!!(mask&(1<<i)),x:0,y:0})),transitions:[]};for(const from of ["0","1"])for(const symbol of m.alphabet){m.transitions.push({from,symbol,to:String(n%2)});n>>=1;}return m;};
  const ms=[];for(let f=0;f<4;f++)for(let t=0;t<16;t++)ms.push(machine(f,t));
  const words=["","a","b","aa","ab","ba","bb","aba","bbb"],ops={union:(a,b)=>a||b,intersection:(a,b)=>a&&b,difference:(a,b)=>a&&!b,symmetricDifference:(a,b)=>a!==b};
  // Exhaustive Cartesian pairing of all complete two-state binary DFAs.
  for(const a of ms){const c=e.complement(a);check(c.status==="ok"&&valid(c.machine).length===0,"complete complement");for(const w of words)check(accepts(c.machine,w)!==accepts(a,w),"complement semantics");for(const b of ms)for(const op of Object.keys(ops)){const r=e.product(a,b,op,{maxStates:4});check(r.status==="ok"&&valid(r.machine).length===0,"complete product");for(const w of words)check(accepts(r.machine,w)===ops[op](accepts(a,w),accepts(b,w)),"Boolean language identity");}}
  const a={alphabet:["a"],start:"a",states:[{id:"a",label:"a",accepting:true,x:0,y:0}],transitions:[{from:"a",symbol:"a",to:"a"}]},b={...a,alphabet:["b"],transitions:[{from:"a",symbol:"b",to:"a"}]};
  const r=e.product(a,b,"union");check(accepts(r.machine,"a")&&accepts(r.machine,"b")&&!accepts(r.machine,"ab"),"different alphabets");
  const c=e.complement(a,{alphabet:["a","b"]});check(accepts(c.machine,"b")&&!accepts(c.machine,"a")&&!accepts(c.machine,""),"extended alphabet complement");
  check(e.product(a,b,"union",{maxStates:1}).status==="limit","product budget");check(e.complement(a,{alphabet:["a","b"],maxStates:1}).status==="limit","complement budget");
  let bad=false;try{e.complement(a,{alphabet:["b"]});}catch(err){bad=err instanceof RangeError;}check(bad,"universe must contain operands");
  return count;
}
test('exhaustive two-state DFA Boolean algebra',()=>{console.log(`${algebraTests(engine,validate,run)} assertions passed`);});
