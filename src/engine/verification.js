// Explicit finite-state temporal logic model checking; no fairness assumptions.
function verificationEngine(){
 const key=JSON.stringify;
 function validateModel(m){
  if(!m||!Array.isArray(m.states)||!Array.isArray(m.initial)||!Array.isArray(m.transitions))return ["Malformed transition system."];
  const errors=[],ids=new Set(),edges=new Set();
  for(const s of m.states){if(!s||typeof s.id!=="string"||!s.id||ids.has(s.id)||!Array.isArray(s.labels)||s.labels.some(x=>typeof x!=="string"||!x.length)||new Set(s.labels).size!==s.labels.length){errors.push("Invalid state or proposition labels.");continue;}ids.add(s.id);}
  if(!m.initial.length||m.initial.some(x=>!ids.has(x))||new Set(m.initial).size!==m.initial.length)errors.push("Initial states must be unique and declared.");
  for(const t of m.transitions){if(!t||!ids.has(t.from)||!ids.has(t.to)){errors.push("Unknown transition endpoint.");continue;}const k=key([t.from,t.to]);if(edges.has(k))errors.push("Duplicate transition.");edges.add(k);}
  return errors;
 }
 function compile(m){
  const errors=validateModel(m);if(errors.length)throw Error(errors.join("\n"));
  if(m.states.length>1000||m.transitions.length>20000)throw RangeError("Transition system budget exceeded.");
  const states=m.states.map(s=>s.id),next=new Map(states.map(s=>[s,[]])),prev=new Map(states.map(s=>[s,[]])),labels=new Map(m.states.map(s=>[s.id,new Set(s.labels)]));
  for(const t of m.transitions)next.get(t.from).push(t.to);
  // CTL assumes infinite paths. Totalize deadlocks with implicit self-loops;
  // report the original deadlocks independently so they are not hidden.
  const deadlocks=states.filter(s=>!next.get(s).length);for(const s of deadlocks)next.get(s).push(s);
  for(const [s,targets] of next)for(const t of targets)prev.get(t).push(s);
  return {states,next,prev,labels,deadlocks};
 }
 function formulaCheck(f){
  let count=0;const unary=new Set(["not","EX","AX","EF","AF","EG","AG"]),binary=new Set(["and","or","implies","EU","AU"]);
  function visit(x,depth){if(!x||typeof x!=="object"||++count>512||depth>64)throw RangeError("Malformed or oversized CTL formula.");if(x.op==="atom"){if(typeof x.name!=="string"||!x.name)throw Error("Atomic proposition requires a name.");}else if(unary.has(x.op))visit(x.arg,depth+1);else if(binary.has(x.op)){visit(x.left,depth+1);visit(x.right,depth+1);}else if(!["true","false"].includes(x.op))throw Error("Unknown CTL operator: "+x.op);}
  visit(f,0);
 }
 // Predecessor worklists compute least fixed points in O(|S|+|R|).
 // Universal until counts successors not yet in the growing winning set.
 function until(c,p,q,all){
  const out=new Set(q),queue=[...q],remaining=new Map(c.states.map(s=>[s,c.next.get(s).length]));
  for(let i=0;i<queue.length;i++)for(const s of c.prev.get(queue[i])){
   remaining.set(s,remaining.get(s)-1);
   if(!out.has(s)&&p.has(s)&&(!all||remaining.get(s)===0)){out.add(s);queue.push(s);}
  }return out;
 }
 // Greatest fixed point: remove states outside p and recursively remove
 // predecessors that lose their last surviving successor.
 function globally(c,p){
  const out=new Set(p),queue=c.states.filter(s=>!out.has(s)),remaining=new Map(c.states.map(s=>[s,c.next.get(s).length]));
  for(let i=0;i<queue.length;i++)for(const s of c.prev.get(queue[i])){
   remaining.set(s,remaining.get(s)-1);if(out.has(s)&&remaining.get(s)===0){out.delete(s);queue.push(s);}
  }return out;
 }
 function evaluator(c){
  const universe=new Set(c.states),memo=new Map(),neg=s=>new Set(c.states.filter(x=>!s.has(x)));
  function evaluate(f){
   if(memo.has(f))return memo.get(f);
   let r;switch(f.op){
    case "true":r=new Set(universe);break;case "false":r=new Set();break;case "atom":r=new Set(c.states.filter(s=>c.labels.get(s).has(f.name)));break;
    case "not":r=neg(evaluate(f.arg));break;
    case "and":{const a=evaluate(f.left),b=evaluate(f.right);r=new Set([...a].filter(s=>b.has(s)));break;}
    case "or":r=new Set([...evaluate(f.left),...evaluate(f.right)]);break;
    case "implies":r=new Set([...neg(evaluate(f.left)),...evaluate(f.right)]);break;
    case "EX":case "AX":{const a=evaluate(f.arg);r=new Set(c.states.filter(s=>f.op==="EX"?c.next.get(s).some(t=>a.has(t)):c.next.get(s).every(t=>a.has(t))));break;}
    case "EF":case "AF":r=until(c,universe,evaluate(f.arg),f.op==="AF");break;
    case "EG":r=globally(c,evaluate(f.arg));break;
    case "AG":r=neg(until(c,universe,neg(evaluate(f.arg)),false));break;
    case "EU":case "AU":r=until(c,evaluate(f.left),evaluate(f.right),f.op==="AU");break;
    default:throw Error("Unknown formula.");
   }memo.set(f,r);return r;
  }return {evaluate,universe,neg};
 }
 function path(c,start,goal,allowed){
  const queue=[start],parent=new Map([[start,null]]);
  for(let i=0;i<queue.length;i++){const s=queue[i];if(goal.has(s)){const route=[];for(let x=s;x!==null;x=parent.get(x))route.push(x);return route.reverse();}if(!allowed.has(s))continue;for(const t of c.next.get(s))if(!parent.has(t)){parent.set(t,s);queue.push(t);}}
  return null;
 }
 function lasso(c,start,allowed){
  if(!allowed.has(start))return null;const route=[],seen=new Map();let s=start;
  while(!seen.has(s)){seen.set(s,route.length);route.push(s);const next=c.next.get(s).find(t=>allowed.has(t));if(next===undefined)return null;s=next;}
  return {path:[...route,s],loopStart:seen.get(s)};
 }
 // A witness is supplied for selected top-level temporal operators. Nested
 // satisfaction is certified by the computed sets, not by a single path.
 function certificate(c,f,s,holds,e){
  const {evaluate,universe,neg}=e;let p,route,l;
  const finite=(kind,path)=>path?{kind,path}:null;
  switch(f.op){
   case "EX":case "AX":if((f.op==="EX"&&holds)||(f.op==="AX"&&!holds)){p=evaluate(f.arg);const t=c.next.get(s).find(x=>p.has(x)===holds);if(t!==undefined)return finite(holds?"witness":"counterexample",[s,t]);}break;
   case "EF":if(holds)return finite("witness",path(c,s,evaluate(f.arg),universe));break;
   case "AG":if(!holds)return finite("counterexample",path(c,s,neg(evaluate(f.arg)),universe));break;
   case "EU":if(holds)return finite("witness",path(c,s,evaluate(f.right),evaluate(f.left)));break;
   case "EG":if(holds){l=lasso(c,s,globally(c,evaluate(f.arg)));if(l)return {kind:"witness",...l};}break;
   case "AF":if(!holds){l=lasso(c,s,globally(c,neg(evaluate(f.arg))));if(l)return {kind:"counterexample",...l};}break;
   case "AU":if(!holds){const notQ=neg(evaluate(f.right)),bad=new Set([...notQ].filter(x=>!evaluate(f.left).has(x)));route=path(c,s,bad,notQ);if(route)return finite("counterexample",route);l=lasso(c,s,globally(c,notQ));if(l)return {kind:"counterexample",...l};}break;
  }return null;
 }
 function verifyCtl(m,f){
  const c=compile(m);formulaCheck(f);const e=evaluator(c),sat=e.evaluate(f),holds=m.initial.every(s=>sat.has(s)),selected=holds?m.initial[0]:m.initial.find(s=>!sat.has(s));
  return {holds,satisfying:c.states.filter(s=>sat.has(s)),violatingInitial:m.initial.filter(s=>!sat.has(s)),certificate:certificate(c,f,selected,holds,e)};
 }
 function inspectModel(m){
  const c=compile(m),seen=new Set(m.initial),queue=[...seen];for(let i=0;i<queue.length;i++)for(const t of c.next.get(queue[i]))if(!seen.has(t)){seen.add(t);queue.push(t);}
  const deadlocks=c.deadlocks.filter(s=>seen.has(s)),witness=deadlocks.length?m.initial.map(s=>path(c,s,new Set(deadlocks),new Set(c.states))).filter(Boolean).sort((a,b)=>a.length-b.length)[0]:null;
  return {reachable:[...seen],unreachable:c.states.filter(s=>!seen.has(s)),deadlocks:c.deadlocks,reachableDeadlocks:deadlocks,deadlockWitness:witness};
 }
 // Restricted universal LTL patterns with a propositional operand. G,F,GF
 // reduce to CTL. FG fails iff a reachable cycle can revisit a bad state.
 // Search a nonempty return path from each reachable bad state, producing a
 // lasso counterexample. This intentionally is not a full LTL model checker.
 function verifyLtlPattern(m,pattern,p){
  const c=compile(m);formulaCheck(p);
  function propositional(f){return ["true","false","atom"].includes(f.op)||f.op==="not"&&propositional(f.arg)||["and","or","implies"].includes(f.op)&&propositional(f.left)&&propositional(f.right);}
  if(!propositional(p))throw Error("LTL pattern operand must be propositional.");
  if(pattern==="G")return verifyCtl(m,{op:"AG",arg:p});
  if(pattern==="F")return verifyCtl(m,{op:"AF",arg:p});
  if(pattern==="GF")return verifyCtl(m,{op:"AG",arg:{op:"AF",arg:p}});
  if(pattern!=="FG")throw Error("Unknown LTL pattern.");
  const e=evaluator(c),bad=e.neg(e.evaluate(p)),all=e.universe,violatingInitial=[],witnesses=[];
  for(const initial of m.initial){
   for(const b of bad){const prefix=path(c,initial,new Set([b]),all);if(!prefix)continue;let loop=null;for(const t of c.next.get(b)){const back=path(c,t,new Set([b]),all);if(back){loop=back;break;}}if(loop){violatingInitial.push(initial);witnesses.push({kind:"counterexample",path:[...prefix,...loop],loopStart:prefix.length-1});break;}}
  }
  return {holds:!violatingInitial.length,violatingInitial,certificate:witnesses[0]??null};
 }
 return {validateModel,verifyCtl,inspectModel,verifyLtlPattern};
}
export const {validateModel,verifyCtl,inspectModel,verifyLtlPattern}=verificationEngine();
