import {validateModel} from './verification.js';
function reasoning(){
 // Reduced ordered BDDs: terminals 0/1, unique table and memoized apply.
 // Variable order is fixed; all state-set complements are relative to valid IDs.
 class Bdd{
  constructor(limit=200000){this.nodes=[null,null];this.unique=new Map();this.memo=new Map();this.limit=limit;}
  mk(v,lo,hi){if(lo===hi)return lo;const k=JSON.stringify([v,lo,hi]);if(this.unique.has(k))return this.unique.get(k);if(this.nodes.length>=this.limit)throw RangeError("BDD node budget exceeded.");const id=this.nodes.length;this.nodes.push({v,lo,hi});this.unique.set(k,id);return id;}
  apply(op,a,b){if(a>b)[a,b]=[b,a];const k=op+":"+a+":"+b;if(this.memo.has(k))return this.memo.get(k);
   if(a<2&&b<2)return op==="and"?a&b:op==="or"?a|b:a^b;
   const v=Math.min(this.nodes[a]?.v??Infinity,this.nodes[b]?.v??Infinity),part=(x,high)=>this.nodes[x]?.v===v?this.nodes[x][high?"hi":"lo"]:x;
   const r=this.mk(v,this.apply(op,part(a,false),part(b,false)),this.apply(op,part(a,true),part(b,true)));this.memo.set(k,r);return r;
  }
  and(a,b){return this.apply("and",a,b);}
  or(a,b){return this.apply("or",a,b);}
  not(a){return this.apply("xor",a,1);}
  cube(value,bits,offset){let r=1;for(let i=bits-1;i>=0;i--)r=(value>>i)&1?this.mk(offset+i,0,r):this.mk(offset+i,r,0);return r;}
  exists(a,from){const memo=new Map();const walk=x=>{if(x<2)return x;if(memo.has(x))return memo.get(x);const n=this.nodes[x],lo=walk(n.lo),hi=walk(n.hi),r=n.v>=from?this.or(lo,hi):this.mk(n.v,lo,hi);memo.set(x,r);return r;};return walk(a);}
  shift(a,offset){const memo=new Map();const walk=x=>{if(x<2)return x;if(memo.has(x))return memo.get(x);const n=this.nodes[x],r=this.mk(n.v+offset,walk(n.lo),walk(n.hi));memo.set(x,r);return r;};return walk(a);}
  test(a,value){while(a>=2){const n=this.nodes[a];a=(value>>n.v)&1?n.hi:n.lo;}return a===1;}
 }
 function symbolicCtl(model,formula,{maxBddNodes=200000}={}){
  const errors=validateModel(model);if(errors.length)throw Error(errors.join("; "));
  if(model.states.length>1000||model.transitions.length>20000||!Number.isSafeInteger(maxBddNodes)||maxBddNodes<2||maxBddNodes>500000)throw RangeError("Symbolic model budget exceeded.");
  const b=new Bdd(maxBddNodes),bits=Math.max(1,Math.ceil(Math.log2(model.states.length))),ids=new Map(model.states.map((s,i)=>[s.id,i]));
  const stats=[];let steps=0;
  try{
   const current=model.states.map((_,i)=>b.cube(i,bits,0)),future=current.map(x=>b.shift(x,bits)),valid=current.reduce((a,x)=>b.or(a,x),0);
   const not=a=>b.and(valid,b.not(a));let relation=0;const outgoing=new Set();
   for(const e of model.transitions){outgoing.add(e.from);relation=b.or(relation,b.and(current[ids.get(e.from)],future[ids.get(e.to)]));}
   for(const s of model.states)if(!outgoing.has(s.id)){const i=ids.get(s.id);relation=b.or(relation,b.and(current[i],future[i]));}
   const pre=a=>b.exists(b.and(relation,b.shift(a,bits)),bits),all=a=>not(pre(not(a)));
   function fp(seed,update){let x=seed;while(true){if(++steps>100000)throw RangeError("Fixed point budget exceeded.");const y=update(x);if(y===x)return x;x=y;}}
   let count=0;
   function ev(f,depth=0){if(!f||typeof f!=="object"||++count>512||depth>64)throw Error("Invalid CTL formula.");const e=x=>ev(x,depth+1);let r;
    switch(f.op){
     case "true":r=valid;break;case "false":r=0;break;
     case "atom":if(typeof f.name!=="string"||!f.name)throw Error("Invalid atom.");r=model.states.reduce((a,s,i)=>s.labels.includes(f.name)?b.or(a,current[i]):a,0);break;
     case "not":r=not(e(f.arg));break;
     case "and":r=b.and(e(f.left),e(f.right));break;case "or":r=b.or(e(f.left),e(f.right));break;case "implies":r=b.or(not(e(f.left)),e(f.right));break;
     case "EX":r=pre(e(f.arg));break;case "AX":r=all(e(f.arg));break;
     case "EF":case "AF":{const p=e(f.arg),pred=f.op==="EF"?pre:all;r=fp(0,x=>b.or(p,pred(x)));break;}
     case "EG":case "AG":{const p=e(f.arg),pred=f.op==="EG"?pre:all;r=fp(valid,x=>b.and(p,pred(x)));break;}
     case "EU":case "AU":{const p=e(f.left),q=e(f.right),pred=f.op==="EU"?pre:all;r=fp(0,x=>b.or(q,b.and(p,pred(x))));break;}
     default:throw Error("Unknown CTL operator "+f.op);
    }stats.push({operator:f.op,root:r,allocated:b.nodes.length});return r;
   }
   const root=ev(formula),satisfying=model.states.filter((_,i)=>b.test(root,i)).map(s=>s.id),set=new Set(satisfying);
   return {status:model.initial.every(s=>set.has(s))?"holds":"violated",satisfying,allocatedNodes:b.nodes.length,iterations:steps,variableCount:bits*2,trace:stats};
  }catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,allocatedNodes:b.nodes.length,iterations:steps,trace:stats};throw e;}
 }
 // DPLL on signed integer CNF literals. Unit propagation, deterministic
 // branching, explicit work budget. UNSAT is not returned after pruning.
 function solveSat(clauses,{maxWork=200000}={}){
  if(!Array.isArray(clauses)||clauses.length>10000||!Number.isSafeInteger(maxWork)||maxWork<1||maxWork>2000000)throw RangeError("SAT budget exceeded.");
  if(clauses.some(c=>!Array.isArray(c)||c.length>256||c.some(x=>!Number.isSafeInteger(x)||x===0||Math.abs(x)>256)))throw Error("Expected CNF with signed literals 1–256.");
  const variables=[...new Set(clauses.flat().map(Math.abs))].sort((a,b)=>a-b);let work=0,decisions=0;
  const tick=()=>{if(++work>maxWork)throw RangeError("SAT work budget exceeded.");};
  function search(a){
   while(true){let unit=null,all=true;for(const c of clauses){tick();let yes=false;const free=new Set();for(const l of c){if(a.has(Math.abs(l))){if(a.get(Math.abs(l))===(l>0)){yes=true;break;}}else free.add(l);}
    if(yes||[...free].some(l=>free.has(-l)))continue;all=false;if(!free.size)return null;if(free.size===1){unit=[...free][0];break;}}
    if(all)return a;if(unit===null)break;a.set(Math.abs(unit),unit>0);
   }
   const v=variables.find(x=>!a.has(x));if(v===undefined)return null;decisions++;for(const val of [true,false]){const b=new Map(a);b.set(v,val);const r=search(b);if(r)return r;}return null;
  }
  try{const a=search(new Map());return a?{status:"sat",assignment:Object.fromEntries(variables.map(v=>[v,a.get(v)??false])),work,decisions}:{status:"unsat",work,decisions};}catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,work,decisions};throw e;}
 }
 // Independent checker for a finite transition-system termination certificate.
 // Terminal states must have no outgoing transitions; every reachable
 // nonterminal has a successor and decreases a natural-valued ranking.
 function checkRanking(model,terminal,ranking){
  const errors=validateModel(model);if(errors.length)throw Error(errors.join("; "));
  if(model.states.length>1000||model.transitions.length>20000||!Array.isArray(terminal)||!ranking||typeof ranking!=="object")throw Error("Invalid ranking input.");
  const ids=new Set(model.states.map(s=>s.id)),ends=new Set(terminal),next=new Map(model.states.map(s=>[s.id,[]]));if([...ends].some(s=>!ids.has(s)))throw Error("Unknown terminal state.");
  for(const t of model.transitions)next.get(t.from).push(t.to);
  const reach=[...model.initial],seen=new Set(reach),violations=[];
  for(let i=0;i<reach.length;i++){const s=reach[i],ns=next.get(s);for(const t of ns)if(!seen.has(t)){seen.add(t);reach.push(t);}
   if(ends.has(s)?ns.length>0:ns.length===0)violations.push({state:s,reason:"Terminal/deadlock convention violated."});
   if(!Object.hasOwn(ranking,s)||!Number.isSafeInteger(ranking[s])||ranking[s]<0)violations.push({state:s,reason:"Missing natural rank."});
   for(const t of ns)if(!(Object.hasOwn(ranking,s)&&Object.hasOwn(ranking,t)&&Number.isSafeInteger(ranking[s])&&Number.isSafeInteger(ranking[t])&&ranking[s]>ranking[t]&&ranking[t]>=0))violations.push({state:s,to:t,reason:"Rank must strictly decrease."});
  }
  return {status:violations.length?"invalid-certificate":"proved-termination",reachable:reach,violations,bound:violations.length?null:Math.max(...model.initial.map(s=>ranking[s]))};
 }
 return {symbolicCtl,solveSat,checkRanking};
}
export const {symbolicCtl,solveSat,checkRanking}=reasoning();
