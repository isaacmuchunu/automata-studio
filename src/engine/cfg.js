// Context-free grammar analysis and bounded language-preserving transformations.
function grammarEngine(){
 // Grammar representation uses disjoint token namespaces. An empty RHS is epsilon;
 // the empty string is never a grammar symbol. Production IDs are array indices.
 const key=JSON.stringify;
 function validate(g){
  if(!g||!Array.isArray(g.nonterminals)||!Array.isArray(g.terminals)||!Array.isArray(g.productions))return ["Malformed grammar."];
  const errors=[],n=new Set(g.nonterminals),t=new Set(g.terminals),seen=new Set();
  if([...n,...t].some(x=>typeof x!=="string"||!x.length)||n.size!==g.nonterminals.length||t.size!==g.terminals.length||[...n].some(x=>t.has(x)))errors.push("Symbol namespaces must be unique, nonempty and disjoint.");
  if(!n.has(g.start))errors.push("Start must be a nonterminal.");
  for(const p of g.productions){if(!p||!n.has(p.lhs)||!Array.isArray(p.rhs)||p.rhs.some(x=>!n.has(x)&&!t.has(x))){errors.push("Invalid production.");continue;}const k=key([p.lhs,p.rhs]);if(seen.has(k))errors.push("Duplicate production: "+k);seen.add(k);}
  return errors;
 }
 function checked(g){const e=validate(g);if(e.length)throw Error(e.join("\n"));return g;}
 function fresh(g,prefix){let name=prefix,i=0;const used=new Set([...g.nonterminals,...g.terminals]);while(used.has(name))name=prefix+ ++i;g.nonterminals.push(name);return name;}
 function copy(g){checked(g);return {start:g.start,nonterminals:[...g.nonterminals],terminals:[...g.terminals],productions:g.productions.map(p=>({lhs:p.lhs,rhs:[...p.rhs]}))};}
 function unique(ps){const m=new Map();for(const p of ps)m.set(key([p.lhs,p.rhs]),p);return [...m.values()];}
 function add(s,x){if(s.has(x))return false;s.add(x);return true;}
 // Monotone finite fixed points. Nullability and productivity are distinct:
 // the former derives epsilon, the latter derives some terminal word.
 function analyze(g){
  checked(g);const n=new Set(g.nonterminals),t=new Set(g.terminals),nullable=new Set(),productive=new Set(),reachable=new Set([g.start]);
  let change=true;while(change){change=false;for(const p of g.productions){if(p.rhs.every(x=>nullable.has(x)))change=add(nullable,p.lhs)||change;if(p.rhs.every(x=>t.has(x)||productive.has(x)))change=add(productive,p.lhs)||change;if(reachable.has(p.lhs))for(const x of p.rhs)if(n.has(x))change=add(reachable,x)||change;}}
  const first=new Map(g.nonterminals.map(x=>[x,new Set()])),follow=new Map(g.nonterminals.map(x=>[x,new Set()]));
  function firstSeq(rhs){const tokens=new Set();let empty=true;for(const x of rhs){if(t.has(x)){tokens.add(x);empty=false;break;}for(const a of first.get(x))tokens.add(a);if(!nullable.has(x)){empty=false;break;}}return {tokens,nullable:empty};}
  change=true;while(change){change=false;for(const p of g.productions)for(const x of firstSeq(p.rhs).tokens)change=add(first.get(p.lhs),x)||change;}
  follow.get(g.start).add(null); // null is EOF, distinct from every terminal.
  change=true;while(change){change=false;for(const p of g.productions)for(let i=0;i<p.rhs.length;i++){const x=p.rhs[i];if(!n.has(x))continue;const suffix=firstSeq(p.rhs.slice(i+1));for(const a of suffix.tokens)change=add(follow.get(x),a)||change;if(suffix.nullable)for(const a of follow.get(p.lhs))change=add(follow.get(x),a)||change;}}
  return {nullable,productive,reachable,first,follow,firstSeq};
 }
 function simplify(g){const h=copy(g),a=analyze(h);if(!a.productive.has(h.start))return {...h,nonterminals:[h.start],productions:[]};h.productions=h.productions.filter(p=>a.productive.has(p.lhs)&&p.rhs.every(x=>!h.nonterminals.includes(x)||a.productive.has(x)));h.nonterminals=h.nonterminals.filter(x=>a.productive.has(x));const b=analyze(h);h.nonterminals=h.nonterminals.filter(x=>b.reachable.has(x));h.productions=h.productions.filter(p=>b.reachable.has(p.lhs));return h;}
 // Budget all intermediate production expansions, not merely the final grammar.
 function limiter(max){if(!Number.isSafeInteger(max)||max<1)throw RangeError("Invalid production budget.");let used=0;return (n=1)=>{used+=n;if(used>max)throw RangeError("Grammar transformation budget exceeded.");};}
 function noEpsilonUnit(g,tick){
  const h=copy(g),old=h.start;h.start=fresh(h,"S0");h.productions.unshift({lhs:h.start,rhs:[old]});
  const a=analyze(h),out=[];
  for(const p of h.productions){
   // Generate deletion variants incrementally and deduplicate after each symbol.
   let variants=[[]];for(const x of p.rhs){const next=[];for(const v of variants){tick();next.push([...v,x]);if(a.nullable.has(x)){tick();next.push(v);}}variants=[...new Map(next.map(v=>[key(v),v])).values()];}
   for(const rhs of variants)if(rhs.length||p.lhs===h.start){tick();out.push({lhs:p.lhs,rhs});}
  }
  h.productions=unique(out);const n=new Set(h.nonterminals),by=new Map(h.nonterminals.map(x=>[x,[]]));for(const p of h.productions)by.get(p.lhs).push(p.rhs);
  const unit=rhs=>rhs.length===1&&n.has(rhs[0]),result=[];
  for(const lhs of h.nonterminals){const q=[lhs],seen=new Set(q);for(let i=0;i<q.length;i++)for(const rhs of by.get(q[i])){tick();if(unit(rhs)){if(add(seen,rhs[0]))q.push(rhs[0]);}else result.push({lhs,rhs});}}
  h.productions=unique(result);return simplify(h);
 }
 // Chomsky normal form: fresh start, epsilon/unit elimination, terminal lifting,
 // then binary suffix chains. Only the fresh start may derive epsilon.
 function cnf(g,max=20000){
  const tick=limiter(max),h=noEpsilonUnit(g,tick),lift=new Map(),out=[];
  for(const p of h.productions){let rhs=p.rhs.map(x=>{if(p.rhs.length<2||!h.terminals.includes(x))return x;if(!lift.has(x)){const v=fresh(h,"T");lift.set(x,v);out.push({lhs:v,rhs:[x]});tick();}return lift.get(x);});let lhs=p.lhs;while(rhs.length>2){const v=fresh(h,"B");out.push({lhs,rhs:[rhs[0],v]});tick();lhs=v;rhs=rhs.slice(1);}out.push({lhs,rhs});tick();}
  h.productions=unique(out);return h;
 }
 // Ordered substitution eliminates indirect recursion before direct recursion.
 // Use A -> beta | beta R, R -> alpha | alpha R to avoid nullable helpers.
 function removeLeftRecursion(g,max=20000){
  const tick=limiter(max),h=noEpsilonUnit(g,tick),order=[...h.nonterminals];const rules=new Map(order.map(x=>[x,h.productions.filter(p=>p.lhs===x).map(p=>p.rhs)]));
  function dedup(rs){return [...new Map(rs.map(r=>[key(r),r])).values()];}
  for(let i=0;i<order.length;i++){const A=order[i];let rs=rules.get(A);for(let j=0;j<i;j++){const B=order[j],next=[];for(const r of rs){if(r[0]===B){for(const b of rules.get(B)){tick();next.push([...b,...r.slice(1)]);}}else{tick();next.push(r);}}rs=dedup(next);}
   const alpha=rs.filter(r=>r[0]===A&&r.length>1).map(r=>r.slice(1)),beta=rs.filter(r=>r[0]!==A);if(!alpha.length){rules.set(A,beta);continue;}if(!beta.length){rules.set(A,[]);continue;}
   const R=fresh(h,"R");const ar=[],br=[];for(const r of alpha){tick(2);ar.push(r,[...r,R]);}for(const r of beta){tick(2);br.push(r,[...r,R]);}rules.set(A,dedup(br));rules.set(R,dedup(ar));
  }
  h.productions=unique([...rules].flatMap(([lhs,rs])=>rs.map(rhs=>({lhs,rhs}))));return simplify(h);
 }
 // Longest common prefixes are factored iteratively; epsilon suffixes are legal.
 function leftFactor(g,max=20000){
  const h=copy(g),tick=limiter(max);let changed=true;
  while(changed){changed=false;outer:for(const A of h.nonterminals){const rs=h.productions.filter(p=>p.lhs===A);let best=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){tick();let k=0;while(k<rs[i].rhs.length&&rs[i].rhs[k]===rs[j].rhs[k])k++;if(k>best.length)best=rs[i].rhs.slice(0,k);}if(!best.length)continue;const group=rs.filter(p=>best.every((x,i)=>p.rhs[i]===x)),R=fresh(h,"F");h.productions=h.productions.filter(p=>!group.includes(p));h.productions.push({lhs:A,rhs:[...best,R]},...group.map(p=>({lhs:R,rhs:p.rhs.slice(best.length)})));tick(group.length+1);changed=true;break outer;}}
  h.productions=unique(h.productions);return h;
 }
 // Greibach normal form: after ordered left-recursion removal, leading-variable
 // dependencies are acyclic. Expand only the leftmost nonterminal, then lift
 // terminals in suffix positions. Detect residual cycles rather than looping.
 function gnf(g,max=20000){
  const tick=limiter(max),h=removeLeftRecursion(g,max),n=new Set(h.nonterminals),memo=new Map(),visiting=new Set(),rules=new Map(h.nonterminals.map(x=>[x,h.productions.filter(p=>p.lhs===x).map(p=>p.rhs)]));
  function expand(A){if(memo.has(A))return memo.get(A);if(visiting.has(A))throw RangeError("Residual leading-variable cycle; GNF conversion inconclusive.");visiting.add(A);const out=[];for(const r of rules.get(A)){if(r.length&&n.has(r[0])){for(const b of expand(r[0])){tick();out.push([...b,...r.slice(1)]);}}else{tick();out.push(r);}}visiting.delete(A);const result=[...new Map(out.map(r=>[key(r),r])).values()];memo.set(A,result);return result;}
  const out=[],lift=new Map();for(const A of [...h.nonterminals])for(const r of expand(A)){const rhs=r.map((x,i)=>{if(i===0||!h.terminals.includes(x))return x;if(!lift.has(x)){const v=fresh(h,"T");lift.set(x,v);out.push({lhs:v,rhs:[x]});tick();}return lift.get(x);});out.push({lhs:A,rhs});tick();}
  h.productions=unique(out);if(h.productions.some(p=>p.rhs.length===0?p.lhs!==h.start:!h.terminals.includes(p.rhs[0])||p.rhs.slice(1).some(x=>!h.nonterminals.includes(x))))throw RangeError("GNF invariant not established.");return h;
 }
 return {validate,analyze,simplify,cnf,gnf,removeLeftRecursion,leftFactor};
}
export const {validate,analyze,simplify,cnf,gnf,removeLeftRecursion,leftFactor}=grammarEngine();
