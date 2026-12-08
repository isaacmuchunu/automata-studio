import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseLtl,checkLtl,evaluateLasso} from '../src/engine/ltl.js';
import {symbolicCtl,solveSat,checkRanking} from '../src/engine/reasoning.js';
import {verifyCtl} from '../src/engine/verification.js';
export function runSuite(check,ltl,symbolic,sat,rank,ctl){
 let count=0;const eq=(a,b,msg)=>{check(JSON.stringify(a)===JSON.stringify(b),msg);count++;};
 const atom=name=>({op:"atom",name}),p=atom("p"),q=atom("q");
 const f={states:[{id:"s",labels:["enabled"]},{id:"t",labels:["p","executed","enabled"]}],initial:["s"],transitions:[{from:"s",to:"s"},{from:"s",to:"t"},{from:"t",to:"t"}]};
 eq(ltl(f,"F p").status,"violated","unfair starvation");
 for(const constraint of [{kind:"justice",proposition:"executed"},{kind:"weak",enabled:"enabled",executed:"executed"},{kind:"strong",enabled:"enabled",executed:"executed"}])eq(ltl(f,"F p",{fairness:[constraint]}).status,"holds","fair progress");
 eq(ltl(f,"G p",{fairness:[{kind:"justice",proposition:"absent"}]}).status,"holds","vacuous fairness");
 eq(ltl(f,"G F p",{maxNodes:1}).status,"limit","bounded LTL");
 const forms=[p,q,{op:"not",arg:p},...["EX","AX","EF","AF","EG","AG"].map(op=>({op,arg:p})),...["and","or","implies","EU","AU"].map(op=>({op,left:p,right:q})),{op:"AG",arg:{op:"AF",arg:p}}];
 const linear=[["G p",{op:"AG",arg:p}],["F p",{op:"AF",arg:p}],["X p",{op:"AX",arg:p}],["p U q",{op:"AU",left:p,right:q}],["G F p",{op:"AG",arg:{op:"AF",arg:p}}],["p W q",null],["p R q",null],["G (p -> F q)",null],["F G (p | q)",null],["!(X p) | X p",null]];
 for(let edges=0;edges<16;edges++)for(let a=0;a<4;a++)for(let b=0;b<4;b++){
  const model={states:[0,1].map(i=>({id:String(i),labels:[...(a&(1<<i)?["p"]:[]),...(b&(1<<i)?["q"]:[])]})),initial:["0","1"],transitions:[]};
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)if(edges&(1<<(i*2+j)))model.transitions.push({from:String(i),to:String(j)});
  for(const f of forms){const r=symbolic(model,f),ref=ctl(model,f);eq(r.status,ref.holds?"holds":"violated","symbolic status");eq(r.satisfying,ref.satisfying,"symbolic set");}
  for(const [expr,ref] of linear){const r=ltl(model,expr);if(ref)eq(r.status,ctl(model,ref).holds?"holds":"violated","LTL/CTL common fragment");if(r.status==="violated")eq(evaluateLasso(model,expr,r.certificate),false,"independent counterexample");else check(r.status==="holds","small model must complete");}
 }
 // Exhaustively enumerate subsets of the eight possible unary/binary clauses.
 const base=[[1],[-1],[2],[-2],[1,2],[1,-2],[-1,2],[-1,-2]];
 for(let mask=0;mask<256;mask++){const c=base.filter((_,i)=>mask&(1<<i)),r=sat(c),truth=[0,1,2,3].some(a=>c.every(cl=>cl.some(l=>Boolean(a&(1<<(Math.abs(l)-1)))===(l>0))));
  eq(r.status,truth?"sat":"unsat","SAT truth table");if(truth)eq(c.every(cl=>cl.some(l=>r.assignment[Math.abs(l)]===(l>0))),true,"SAT model");}
 eq(sat([[]]).status,"unsat","empty clause");eq(sat([[1],[-1]],{maxWork:1}).status,"limit","SAT budget");
 const m={states:[{id:"a",labels:[]},{id:"b",labels:[]}],initial:["a"],transitions:[{from:"a",to:"b"}]};
 eq(rank(m,["b"],{a:1,b:0}).status,"proved-termination","ranking");eq(rank(m,["b"],{a:0,b:1}).status,"invalid-certificate","nondecreasing rank");eq(rank({...m,transitions:[...m.transitions,{from:"b",to:"a"}]},["b"],{a:1,b:0}).status,"invalid-certificate","cycle");
 return count;
}
test('full LTL, fairness, symbolic CTL, SAT and ranking differential tests',()=>{console.log(runSuite((x,msg)=>assert.ok(x,msg),checkLtl,symbolicCtl,solveSat,checkRanking,verifyCtl)+' equality assertions passed');});
test('LTL parser rejects invalid input',()=>{assert.throws(()=>parseLtl('G (p U )'));assert.throws(()=>parseLtl('p @ q'));});
