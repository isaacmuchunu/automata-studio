import {test} from 'node:test';
import * as tm from '../src/engine/turing.js';
import * as ca from '../src/engine/cellular.js';
import * as v from '../src/engine/verification.js';
function suite(tm,ca,v){
 let count=0;const check=(x,msg)=>{if(!x)throw Error("FAIL: "+msg);count++;};
 const unary={states:["q","yes"],inputAlphabet:["1"],tapeAlphabet:["1","_"],blank:"_",tapes:1,start:"q",accept:["yes"],reject:[],deterministic:true,transitions:[{from:"q",read:["1"],to:"q",write:["1"],move:[1]},{from:"q",read:["_"],to:"yes",write:["1"],move:[0]}]};
 for(let n=0;n<20;n++){const r=tm.runTm(unary,Array(n).fill("1"));check(r.status==="accepted"&&r.steps===n+1,"unary increment steps");check(r.trace.at(-1).tapes[0].length===n+1,"unary increment output");}
 const copy={states:["q","yes"],inputAlphabet:["0","1"],tapeAlphabet:["0","1","_"],blank:"_",tapes:2,start:"q",accept:["yes"],reject:[],deterministic:true,transitions:[...["0","1"].map(x=>({from:"q",read:[x,"_"],to:"q",write:[x,x],move:[1,1]})),{from:"q",read:["_","_"],to:"yes",write:["_","_"],move:[0,0]}]};
 const words=[""];for(let n=0;n<5;n++)for(const w of words.filter(s=>s.length===n))for(const a of ["0","1"])words.push(w+a);
 for(const w of words){const r=tm.runTm(copy,[...w]);check(r.status==="accepted"&&r.steps===w.length+1,"two tape copy");check(r.trace.at(-1).tapes[1].map(x=>x[1]).join("")===w,"copy contents");}
 const loop={...unary,transitions:[{from:"q",read:["_"],to:"q",write:["_"],move:[0]}]};
 check(tm.runTm(loop,[]).status==="loop","deterministic exact loop");
 const grow={...loop,transitions:[{...loop.transitions[0],move:[-1]}]};check(tm.runTm(grow,[],{maxSteps:3}).status==="limit","drifting machine unknown");
 const left={...loop,states:["q","r","yes"],transitions:[{...loop.transitions[0],to:"r",move:[-1]},{from:"r",read:["_"],to:"yes",write:["1"],move:[0]}]};check(tm.runTm(left,[]).trace.at(-1).tapes[0][0][0]===-1,"negative tape coordinate");
 const nd={...loop,deterministic:false,transitions:[loop.transitions[0],{...loop.transitions[0],to:"yes"}]};check(tm.runTm(nd,[]).status==="accepted","accepting branch despite cycle");check(tm.validateTm({...nd,deterministic:true}).length>0,"determinism collision");check(tm.runTm({...loop,deterministic:false},[]).status==="rejected","finite nonaccepting configuration graph");check(tm.runTm(unary,["0"]).status==="invalid-input","invalid tape input");
 check(tm.enumerateTm(unary,2,10).rows.length===3,"shortlex enumeration");check(tm.enumerateTm(copy,5,3).truncated,"enumeration cap");
 // Exhaust all rules and all 3-bit rows against an independently expanded
 // truth table, checking both boundary conditions and translation symmetry.
 for(let rule=0;rule<256;rule++)for(let mask=0;mask<8;mask++){const row=[(mask>>2)&1,(mask>>1)&1,mask&1],bits=rule.toString(2).padStart(8,"0");for(const b of ["fixed","periodic"]){const at=i=>b==="fixed"?row[i]??0:row[(i+3)%3];const ref=row.map((_,i)=>Number(bits[7-parseInt(""+at(i-1)+at(i)+at(i+1),2)]));check(JSON.stringify(ca.elementaryStep(row,rule,b))===JSON.stringify(ref),"elementary truth table");}}
 const block=[[0,0,0,0],[0,1,1,0],[0,1,1,0],[0,0,0,0]],blinker=[[0,0,0,0,0],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0],[0,0,0,0,0]];
 check(ca.lifeHistory(block,"B3/S23",4).cycle.period===1,"still life");check(ca.lifeHistory(blinker,"B3/S23",4).cycle.period===2,"oscillator");check(ca.metrics(block).population===4,"population");check(ca.metrics([[0,1]]).entropy===1,"binary entropy");check(JSON.stringify(ca.randomGrid(8,8,42))===JSON.stringify(ca.randomGrid(8,8,42)),"seed reproducibility");
 const atom=name=>({op:"atom",name}),p=atom("p"),q=atom("q"),unaryF=(op,arg)=>({op,arg}),binaryF=(op,left,right)=>({op,left,right});
 const forms=[p,q,unaryF("not",p),...["EX","AX","EF","AF","EG","AG"].map(op=>unaryF(op,p)),...["EU","AU","and","or","implies"].map(op=>binaryF(op,p,q)),unaryF("AG",unaryF("AF",p)),unaryF("EF",unaryF("EG",q))];
 // Independent synchronous fixed points over bit masks; enumerate all
 // 2-state directed graphs, including deadlocks, and all p/q assignments.
 function oracle(f,labels,next){const all=3,pre=(mask,allPaths)=>next.reduce((acc,ns,i)=>acc|((allPaths?ns.every(j=>mask&(1<<j)):ns.some(j=>mask&(1<<j)))?1<<i:0),0);
  function fp(seed,step){let x=seed;while(true){const y=step(x);if(x===y)return y;x=y;}}
  function evalF(x){switch(x.op){case"atom":return labels[x.name];case"not":return all^evalF(x.arg);case"and":return evalF(x.left)&evalF(x.right);case"or":return evalF(x.left)|evalF(x.right);case"implies":return (all^evalF(x.left))|evalF(x.right);case"EX":case"AX":return pre(evalF(x.arg),x.op==="AX");case"EF":case"AF":{const a=evalF(x.arg);return fp(0,z=>a|pre(z,x.op==="AF"));}case"EG":case"AG":{const a=evalF(x.arg);return fp(all,z=>a&pre(z,x.op==="AG"));}case"EU":case"AU":{const a=evalF(x.left),b=evalF(x.right);return fp(0,z=>b|(a&pre(z,x.op==="AU")));}}}return evalF(f);}
 for(let edges=0;edges<16;edges++)for(let pm=0;pm<4;pm++)for(let qm=0;qm<4;qm++){
  const transitions=[];const next=[[],[]];for(let i=0;i<2;i++)for(let j=0;j<2;j++)if(edges&(1<<(i*2+j))){transitions.push({from:String(i),to:String(j)});next[i].push(j);}for(let i=0;i<2;i++)if(!next[i].length)next[i].push(i);
  const m={states:[0,1].map(i=>({id:String(i),labels:[...(pm&(1<<i)?["p"]:[]),...(qm&(1<<i)?["q"]:[])]})),initial:["0","1"],transitions};
  for(const f of forms){const ref=oracle(f,{p:pm,q:qm},next),r=v.verifyCtl(m,f),mask=r.satisfying.reduce((a,s)=>a|(1<<Number(s)),0);check(mask===ref&&r.holds===(ref===3),"CTL fixed point oracle "+f.op);
   if(r.certificate){const route=r.certificate.path;check(route.every((s,i)=>i===0||next[Number(route[i-1])].includes(Number(s))),"certificate transitions");if(r.certificate.loopStart!==undefined)check(route.at(-1)===route[r.certificate.loopStart],"lasso recurrence");}}
  const inspection=v.inspectModel(m);check(inspection.deadlocks.length===[0,1].filter(i=>!transitions.some(t=>t.from===String(i))).length,"deadlocks before totalization");
 }
 const m={states:[{id:"s",labels:[]},{id:"t",labels:["p"]}],initial:["s"],transitions:[{from:"s",to:"t"},{from:"t",to:"s"}]};check(v.verifyLtlPattern(m,"GF",p).holds,"infinitely often");check(!v.verifyLtlPattern(m,"FG",p).holds,"not eventually always");
 check(v.verifyLtlPattern({...m,transitions:[{from:"s",to:"t"},{from:"t",to:"t"}]},"FG",p).holds,"eventually always");
 return count;
}
test('computability, cellular rules and finite model checking',()=>{console.log(`${suite(tm,ca,v)} assertions passed`);});
