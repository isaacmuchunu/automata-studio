// Finite first-order logic and generalized Büchi automata.
function foundation(){
 // Finite-domain first-order semantics. Quantifiers enumerate the declared
 // domain; this does not decide validity over arbitrary/infinite structures.
 function evaluatePredicate(model,formula,{maxWork=100000}={}){
  if(!model||!Array.isArray(model.domain)||!model.domain.length||model.domain.length>64||model.domain.some(x=>typeof x!=="string"||!x)||new Set(model.domain).size!==model.domain.length||!model.relations||typeof model.relations!=="object"||!Number.isSafeInteger(maxWork)||maxWork<1||maxWork>1000000)throw Error("Invalid finite structure.");
  const domain=new Set(model.domain),relations=new Map();for(const [name,r] of Object.entries(model.relations)){
   if(!r||!Number.isSafeInteger(r.arity)||r.arity<0||r.arity>8||!Array.isArray(r.tuples)||r.tuples.length>10000||r.tuples.some(t=>!Array.isArray(t)||t.length!==r.arity||t.some(x=>!domain.has(x))))throw Error("Invalid relation "+name);
   relations.set(name,{arity:r.arity,tuples:new Set(r.tuples.map(JSON.stringify))});
  }
  let work=0,nodes=0;
  function term(t,bound){if(t?.kind==="const"&&domain.has(t.name))return;if(t?.kind==="var"&&bound.has(t.name))return;throw Error("Unknown constant or unbound variable.");}
  function validate(f,bound,depth){if(!f||typeof f!=="object"||++nodes>512||depth>64)throw Error("Invalid formula or formula budget exceeded.");switch(f.op){
   case "true":case "false":return;
   case "atom":{const r=relations.get(f.name);if(!r||!Array.isArray(f.args)||f.args.length!==r.arity)throw Error("Unknown relation or arity mismatch.");f.args.forEach(t=>term(t,bound));return;}
   case "eq":term(f.left,bound);term(f.right,bound);return;
   case "not":validate(f.arg,bound,depth+1);return;
   case "and":case "or":case "implies":validate(f.left,bound,depth+1);validate(f.right,bound,depth+1);return;
   case "forall":case "exists":if(typeof f.variable!=="string"||!f.variable)throw Error("Invalid bound variable.");validate(f.arg,new Set([...bound,f.variable]),depth+1);return;
   default:throw Error("Unknown predicate operator "+f.op);
  }}validate(formula,new Set(),0);
  const value=(t,env)=>t.kind==="const"?t.name:env.get(t.name);
  function ev(f,env){if(++work>maxWork)throw RangeError("Quantifier evaluation budget exceeded.");switch(f.op){
   case "true":return true;case "false":return false;
   case "atom":return relations.get(f.name).tuples.has(JSON.stringify(f.args.map(t=>value(t,env))));
   case "eq":return value(f.left,env)===value(f.right,env);
   case "not":return !ev(f.arg,env);
   case "and":return ev(f.left,env)&&ev(f.right,env);
   case "or":return ev(f.left,env)||ev(f.right,env);
   case "implies":return !ev(f.left,env)||ev(f.right,env);
   case "forall":return model.domain.every(x=>ev(f.arg,new Map([...env,[f.variable,x]])));
   case "exists":return model.domain.some(x=>ev(f.arg,new Map([...env,[f.variable,x]])));
  }}
  try{return {status:ev(formula,new Map())?"true":"false",work};}catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,work};throw e;}
 }
 // Generalized Büchi emptiness. An accepting SCC must contain an actual
 // cycle and meet every acceptance set. Unlike Kripke structures, dead ends
 // are NOT totalized: finite automaton runs do not accept infinite words.
 function buchiEmptiness(m,{maxNodes=20000,maxEdges=100000}={}){
  if(!m||!Array.isArray(m.states)||!m.states.length||!Array.isArray(m.alphabet)||!Array.isArray(m.initial)||!Array.isArray(m.acceptance)||!Array.isArray(m.transitions)||!Number.isSafeInteger(maxNodes)||maxNodes<1||maxNodes>50000||!Number.isSafeInteger(maxEdges)||maxEdges<1||maxEdges>500000)throw Error("Invalid Büchi model or budget.");
  const ids=new Set(m.states),symbols=new Set(m.alphabet);
  if(ids.size!==m.states.length||symbols.size!==m.alphabet.length||[...ids,...symbols].some(x=>typeof x!=="string"||!x)||!m.initial.length||m.initial.some(s=>!ids.has(s))||m.acceptance.length>32||m.acceptance.some(a=>!Array.isArray(a)||a.some(s=>!ids.has(s)))||m.transitions.some(e=>!e||!ids.has(e.from)||!ids.has(e.to)||!symbols.has(e.symbol)))throw Error("Invalid Büchi state, alphabet, or edge.");
  if(m.states.length>maxNodes||m.transitions.length>maxEdges)return {status:"limit",reason:"Automaton exceeds graph budget."};
  const next=new Map(m.states.map(s=>[s,[]])),prev=new Map(m.states.map(s=>[s,[]]));
  for(const e of m.transitions){next.get(e.from).push(e);prev.get(e.to).push(e.from);}
  const roots=[...new Set(m.initial)],queue=[...roots],parents=new Map(roots.map(s=>[s,null]));
  for(let i=0;i<queue.length;i++)for(const e of next.get(queue[i]))if(!parents.has(e.to)){parents.set(e.to,e);queue.push(e.to);}
  const visited=new Set(),order=[];
  for(const s of queue){if(visited.has(s))continue;visited.add(s);const stack=[[s,0]];while(stack.length){const top=stack.at(-1),ns=next.get(top[0]);if(top[1]<ns.length){const t=ns[top[1]++].to;if(!visited.has(t)){visited.add(t);stack.push([t,0]);}}else{order.push(top[0]);stack.pop();}}}
  const seen=new Set(),acceptance=m.acceptance.map(a=>new Set(a));
  function route(a,b,allowed){const q=[a],p=new Map([[a,null]]);for(let i=0;i<q.length;i++){const s=q[i];if(s===b){const es=[];for(let x=b;p.get(x)!==null;){const e=p.get(x);es.push(e);x=e.from;}return es.reverse();}for(const e of next.get(s))if(allowed.has(e.to)&&!p.has(e.to)){p.set(e.to,e);q.push(e.to);}}throw Error("SCC path invariant.");}
  for(const s of order.reverse()){if(seen.has(s))continue;seen.add(s);const group=[s];for(let i=0;i<group.length;i++)for(const t of prev.get(group[i]))if(parents.has(t)&&!seen.has(t)){seen.add(t);group.push(t);}
   if(group.length===1&&!next.get(s).some(e=>e.to===s))continue;
   const hits=acceptance.map(a=>group.find(t=>a.has(t)));if(hits.some(t=>t===undefined))continue;
   const prefix=[];for(let x=s;parents.get(x)!==null;){const e=parents.get(x);prefix.push(e);x=e.from;}prefix.reverse();
   const allowed=new Set(group),loop=[];let current=s;for(const t of [...hits,s]){loop.push(...route(current,t,allowed));current=t;}
   if(!loop.length){const e=next.get(s).find(e=>allowed.has(e.to));loop.push(e,...route(e.to,s,allowed));}
   const initial=prefix[0]?.from??s;return {status:"nonempty",reachable:queue.length,certificate:{states:[initial,...prefix.map(e=>e.to),...loop.map(e=>e.to)],loopStart:prefix.length,prefix:prefix.map(e=>e.symbol),cycle:loop.map(e=>e.symbol)}};
  }return {status:"empty",reachable:queue.length,certificate:null};
 }
 return {evaluatePredicate,buchiEmptiness};
}
export const {evaluatePredicate,buchiEmptiness}=foundation();
