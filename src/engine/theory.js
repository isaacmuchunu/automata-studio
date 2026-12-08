import {validateModel} from './verification.js';
function theory(){
 // Integer difference logic: x-y <= c. Negation is y-x <= -c-1.
 // Bellman-Ford from a super-source detects inconsistent negative cycles.
 // Boolean decisions use complete assignments; this is a small lazy SMT solver,
 // not a general linear-arithmetic or nonlinear solver.
 function solveDifference(variables,atoms,clauses,{maxAssignments=65536}={}){
  if(!Array.isArray(variables)||variables.length>64||new Set(variables).size!==variables.length||variables.some(x=>typeof x!=="string"||!x)||!Array.isArray(atoms)||atoms.length>32||!Array.isArray(clauses)||clauses.length>1000||!Number.isSafeInteger(maxAssignments)||maxAssignments<1||maxAssignments>65536)throw Error("Invalid difference-logic instance or budget.");
  const ids=new Map(variables.map((x,i)=>[x,i]));
  if(atoms.some(a=>!a||!ids.has(a.x)||!ids.has(a.y)||!Number.isSafeInteger(a.c)))throw Error("Invalid difference atom.");
  if(clauses.some(c=>!Array.isArray(c)||c.length>64||c.some(l=>!Number.isSafeInteger(l)||!l||Math.abs(l)>atoms.length)))throw Error("Invalid Boolean clause.");
  const values=Array(atoms.length).fill(false);let checked=0,booleanModels=0;
  function feasible(){
   const edges=atoms.map((a,i)=>values[i]?[ids.get(a.y),ids.get(a.x),BigInt(a.c)]:[ids.get(a.x),ids.get(a.y),-BigInt(a.c)-1n]);
   const d=variables.map(()=>0n);for(let i=0;i<variables.length;i++){let changed=false;for(const [u,v,w] of edges)if(d[v]>d[u]+w){d[v]=d[u]+w;changed=true;}if(!changed)break;if(i===variables.length-1)return null;}
   return Object.fromEntries(variables.map((x,i)=>[x,d[i].toString()]));
  }
  // Prune a Boolean branch only if a clause has already become false.
  // Count explored partial assignments too: unsatisfiable Boolean branches
  // may be pruned before reaching a complete assignment.
  let work=0;
  function search(i){
   if(++work>maxAssignments* (atoms.length+1)*2)throw RangeError("Boolean search budget exceeded.");
   if(clauses.some(c=>c.every(l=>Math.abs(l)<=i&&values[Math.abs(l)-1]!== (l>0))))return null;
   if(i===atoms.length){if(++checked>maxAssignments)throw RangeError("Theory assignment budget exceeded.");booleanModels++;const model=feasible();return model===null?null:{status:"sat",model,assignment:[...values]};}
   for(const v of [false,true]){values[i]=v;const r=search(i+1);if(r)return r;}return null;
  }
  try{return {...(search(0)??{status:"unsat"}),booleanModels,work};}catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,booleanModels,work};throw e;}
 }
 // A concrete closed path is an existential nontermination certificate for
 // a finite graph; it says nothing about the other nondeterministic paths.
 function checkCycle(model,path,loopStart,terminal=[]){
  const errors=validateModel(model);if(errors.length)throw Error(errors.join("; "));
  if(!Array.isArray(path)||!Number.isInteger(loopStart)||loopStart<0||loopStart>=path.length-1||path.at(-1)!==path[loopStart]||!model.initial.includes(path[0])||!Array.isArray(terminal))return {status:"invalid-certificate"};
  const edges=new Set(model.transitions.map(e=>JSON.stringify([e.from,e.to]))),end=new Set(terminal);
  return {status:path.every((s,i)=>!end.has(s)&&(i===0||edges.has(JSON.stringify([path[i-1],s]))))?"proved-existential-nontermination":"invalid-certificate"};
 }
 return {solveDifference,checkCycle};
}
export const {solveDifference,checkCycle}=theory();
