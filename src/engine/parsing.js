import {validate,analyze,cnf} from './cfg.js';
const key=JSON.stringify;
function check(g){const errors=validate(g);if(errors.length)throw Error(errors.join("\n"));}
function inputError(g,w){return w.findIndex(x=>!g.terminals.includes(x));}
const leaf=symbol=>({symbol,children:[]});
const branch=(symbol,children)=>({symbol,children});
const bounded=(n,label)=>{if(!Number.isSafeInteger(n)||n<1)throw RangeError("Invalid "+label+" budget.");};

// Earley recognizer with a single finite witness per item. Item identity omits
// the witness: ambiguity cannot alter recognition. Symmetric nullable completion
// handles both arrival orders of zero-width constituents.
export function earley(g,w,maxItems=50000){
 check(g);bounded(maxItems,"item");const bad=inputError(g,w);if(bad>=0)return {status:"invalid-input",index:bad};
 const start=Symbol("start"),ps=[{lhs:start,rhs:[g.start]},...g.productions],by=new Map(g.nonterminals.map(n=>[n,[]]));
 ps.forEach((p,i)=>{if(i)by.get(p.lhs).push(i);});
 const chart=Array.from({length:w.length+1},()=>({items:[],seen:new Set()}));let count=0;
 function add(i,p,dot,origin,children){const c=chart[i],k=key([p,dot,origin]);if(c.seen.has(k))return;if(count>=maxItems)throw RangeError("Earley item budget exceeded.");count++;c.seen.add(k);c.items.push({p,dot,origin,children});}
 const summary=()=>chart.map((c,i)=>({position:i,items:c.items.map(x=>({production:x.p,dot:x.dot,origin:x.origin}))}));
 try{
  add(0,0,0,0,[]);
  for(let i=0;i<chart.length;i++)for(let j=0;j<chart[i].items.length;j++){
   const x=chart[i].items[j],p=ps[x.p],next=p.rhs[x.dot];
   if(x.dot===p.rhs.length){
    const tree=branch(p.lhs,x.children);
    for(const wait of chart[x.origin].items){if(ps[wait.p].rhs[wait.dot]===p.lhs)add(i,wait.p,wait.dot+1,wait.origin,[...wait.children,tree]);}
   }else if(by.has(next)){
    for(const prod of by.get(next))add(i,prod,0,i,[]);
    for(const child of chart[i].items){const q=ps[child.p];if(child.origin===i&&child.dot===q.rhs.length&&q.lhs===next)add(i,x.p,x.dot+1,x.origin,[...x.children,branch(q.lhs,child.children)]);}
   }else if(i<w.length&&w[i]===next)add(i+1,x.p,x.dot+1,x.origin,[...x.children,leaf(next)]);
  }
  const accepted=chart[w.length].items.find(x=>x.p===0&&x.dot===1&&x.origin===0);
  return {status:accepted?"accepted":"rejected",tree:accepted?.children[0]??null,chart:summary(),items:count};
 }catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,chart:summary(),items:count};throw e;}
}

// CYK works on CNF and stores one backpointer per (span, variable). The
// returned witness is for the transformed grammar, not the original grammar.
export function cyk(g,w,maxCells=100000){
 check(g);bounded(maxCells,"cell");const bad=inputError(g,w);if(bad>=0)return {status:"invalid-input",index:bad};
 let h;try{h=cnf(g);}catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message};throw e;}
 const n=w.length;if(n*(n+1)/2>maxCells)return {status:"limit",reason:"CYK span budget exceeded."};
 if(!n){const yes=h.productions.some(p=>p.lhs===h.start&&!p.rhs.length);return {status:yes?"accepted":"rejected",tree:yes?branch(h.start,[]):null,grammar:h,chart:[]};}
 const cells=Array.from({length:n},()=>Array.from({length:n+1},()=>new Map())),binary=new Map(),unary=new Map();let entries=0,work=0;
 for(const p of h.productions){const index=p.rhs.length===2?binary:p.rhs.length===1?unary:null;if(!index)continue;const k=p.rhs.length===2?key(p.rhs):p.rhs[0];if(!index.has(k))index.set(k,[]);index.get(k).push(p.lhs);}
 function insert(cell,A,value){if(cell.has(A))return;if(++entries>maxCells)throw RangeError("CYK backpointer budget exceeded.");cell.set(A,value);}
 try{
  for(let i=0;i<n;i++)for(const A of unary.get(w[i])??[])insert(cells[i][i+1],A,{token:w[i]});
  for(let len=2;len<=n;len++)for(let i=0;i+len<=n;i++){const j=i+len;for(let k=i+1;k<j;k++)for(const B of cells[i][k].keys())for(const C of cells[k][j].keys()){if(++work>maxCells*100)throw RangeError("CYK combination budget exceeded.");for(const A of binary.get(key([B,C]))??[])insert(cells[i][j],A,{k,B,C});}}
  function tree(i,j,A){const p=cells[i][j].get(A);return branch(A,"token" in p?[leaf(p.token)]:[tree(i,p.k,p.B),tree(p.k,j,p.C)]);}
  const yes=cells[0][n].has(h.start),chart=[];for(let i=0;i<n;i++)for(let j=i+1;j<=n;j++)chart.push({from:i,to:j,variables:[...cells[i][j].keys()]});
  return {status:yes?"accepted":"rejected",tree:yes?tree(0,n,h.start):null,grammar:h,chart};
 }catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message};throw e;}
}

// LL(1) conflicts are retained, never overwritten by production ordering.
export function llTable(g){
 check(g);const a=analyze(g),map=new Map();function put(n,t,p){const k=key([n,t]);if(!map.has(k))map.set(k,{nonterminal:n,lookahead:t,productions:[]});const cell=map.get(k);if(!cell.productions.includes(p))cell.productions.push(p);}
 g.productions.forEach((p,i)=>{const f=a.firstSeq(p.rhs);for(const t of f.tokens)put(p.lhs,t,i);if(f.nullable)for(const t of a.follow.get(p.lhs))put(p.lhs,t,i);});
 const cells=[...map.values()];return {cells,conflicts:cells.filter(c=>c.productions.length>1)};
}
export function llParse(g,w,maxSteps=10000){
 check(g);bounded(maxSteps,"step");const bad=inputError(g,w);if(bad>=0)return {status:"invalid-input",index:bad};
 const table=llTable(g);if(table.conflicts.length)return {status:"conflict",table};const map=new Map(table.cells.map(c=>[key([c.nonterminal,c.lookahead]),c.productions[0]])),root=branch(g.start,[]),stack=[root],trace=[];let i=0;
 while(stack.length){if(trace.length>=maxSteps)return {status:"limit",reason:"LL step budget exceeded.",trace};const node=stack.pop(),x=node.symbol,look=w[i]??null;
  if(g.terminals.includes(x)){trace.push({position:i,action:"match "+x,stack:stack.map(n=>n.symbol)});if(x!==look)return {status:"rejected",trace};i++;continue;}
  const p=map.get(key([x,look]));if(p===undefined)return {status:"rejected",trace};node.children=g.productions[p].rhs.map(leaf);stack.push(...node.children.slice().reverse());trace.push({position:i,action:"production "+p,stack:stack.map(n=>n.symbol)});
 }
 return {status:i===w.length?"accepted":"rejected",tree:i===w.length?root:null,trace};
}

// Canonical LR construction. LR(0)/SLR share LR(0) item sets; LR(1) closure
// propagates FIRST(beta a). LALR merges canonical LR(1) states by LR(0) core.
// ACTION entries contain all alternatives, exposing shift/reduce and reduce/reduce.
export function lrTable(g,mode="SLR",maxStates=200,maxItems=50000){
 check(g);bounded(maxStates,"state");bounded(maxItems,"item");if(!["LR0","SLR","LR1","LALR"].includes(mode))throw RangeError("Unknown LR mode.");
 let augmented="@START";while([...g.nonterminals,...g.terminals].includes(augmented))augmented+="@";
 const ps=[{lhs:augmented,rhs:[g.start]},...g.productions],a=analyze(g),lookahead=mode==="LR1"||mode==="LALR",by=new Map(g.nonterminals.map(n=>[n,[]]));ps.forEach((p,i)=>{if(i)by.get(p.lhs).push(i);});
 const itemKey=x=>key([x.p,x.dot,x.look]),coreKey=xs=>key([...new Set(xs.map(x=>key([x.p,x.dot])))].sort());
 const stateKey=xs=>key(xs.map(itemKey).sort());let work=0;
 function closure(seed){const out=[],seen=new Set();function add(x){const k=itemKey(x);if(seen.has(k))return;if(++work>maxItems)throw RangeError("LR item budget exceeded.");seen.add(k);out.push(x);}seed.forEach(add);
  for(let i=0;i<out.length;i++){const x=out[i],p=ps[x.p],next=p.rhs[x.dot];if(!by.has(next))continue;let looks=[null];if(lookahead){const f=a.firstSeq(p.rhs.slice(x.dot+1));looks=[...f.tokens];if(f.nullable)looks.push(x.look);}
   for(const q of by.get(next))for(const t of looks)add({p:q,dot:0,look:t});}
  return out;
 }
 try{
  let states=[],edges=[];const ids=new Map();function intern(items){const k=stateKey(items);if(ids.has(k))return ids.get(k);if(states.length>=maxStates)throw RangeError("LR state budget exceeded.");const id=states.length;states.push(items);ids.set(k,id);return id;}
  intern(closure([{p:0,dot:0,look:null}]));
  for(let i=0;i<states.length;i++){const groups=new Map();for(const x of states[i]){const s=ps[x.p].rhs[x.dot];if(s===undefined)continue;if(!groups.has(s))groups.set(s,[]);groups.get(s).push({...x,dot:x.dot+1});}for(const [symbol,seed] of groups)edges.push({from:i,symbol,to:intern(closure(seed))});}
  if(mode==="LALR"){const cores=new Map(),merged=[],map=[];for(const items of states){const k=coreKey(items);if(!cores.has(k)){cores.set(k,merged.length);merged.push(new Map());}const i=cores.get(k);map.push(i);for(const x of items)merged[i].set(itemKey(x),x);}const unique=new Map();for(const e of edges){const next={from:map[e.from],symbol:e.symbol,to:map[e.to]},k=key([next.from,next.symbol]);if(unique.has(k)&&unique.get(k).to!==next.to)throw Error("LALR core merge invariant violated.");unique.set(k,next);}states=merged.map(m=>[...m.values()]);edges=[...unique.values()];}
  const actions=new Map(),gotos=[];function put(state,terminal,action){const k=key([state,terminal]);if(!actions.has(k))actions.set(k,{state,terminal,actions:[]});const cell=actions.get(k);if(!cell.actions.some(x=>key(x)===key(action)))cell.actions.push(action);}
  for(const e of edges){if(g.terminals.includes(e.symbol))put(e.from,e.symbol,{kind:"shift",to:e.to});else gotos.push(e);}
  states.forEach((items,i)=>{for(const x of items){const p=ps[x.p];if(x.dot!==p.rhs.length)continue;if(x.p===0){put(i,null,{kind:"accept"});continue;}const looks=mode==="LR0"?[...g.terminals,null]:mode==="SLR"?[...a.follow.get(p.lhs)]:[x.look];for(const t of looks)put(i,t,{kind:"reduce",production:x.p-1});}});
  const cells=[...actions.values()];return {status:"ok",mode,productions:ps,states,edges,cells,gotos,conflicts:cells.filter(c=>c.actions.length>1)};
 }catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message};throw e;}
}
export function lrParse(g,w,mode="SLR",maxSteps=10000){
 check(g);bounded(maxSteps,"step");const bad=inputError(g,w);if(bad>=0)return {status:"invalid-input",index:bad};const table=lrTable(g,mode);if(table.status!=="ok")return table;if(table.conflicts.length)return {status:"conflict",table};
 const action=new Map(table.cells.map(c=>[key([c.state,c.terminal]),c.actions[0]])),go=new Map(table.gotos.map(c=>[key([c.from,c.symbol]),c.to])),states=[0],trees=[],trace=[];let i=0;
 for(let step=0;step<maxSteps;step++){
  const look=w[i]??null,x=action.get(key([states.at(-1),look]));trace.push({position:i,stack:[...states],action:x?key(x):"error"});if(!x)return {status:"rejected",trace};
  if(x.kind==="accept")return {status:"accepted",tree:trees.at(-1)??null,trace};
  if(x.kind==="shift"){trees.push(leaf(look));states.push(x.to);i++;continue;}
  const p=g.productions[x.production],n=p.rhs.length,children=n?trees.splice(trees.length-n,n):[];if(n)states.splice(states.length-n,n);const target=go.get(key([states.at(-1),p.lhs]));if(target===undefined)throw Error("LR GOTO invariant violated.");trees.push(branch(p.lhs,children));states.push(target);
 }
 return {status:"limit",reason:"LR step budget exceeded.",trace};
}
