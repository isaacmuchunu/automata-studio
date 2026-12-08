import {validateModel} from './verification.js';
// Full future-time LTL with explicit reachable generalized Büchi product.
function temporal(){
 const key=JSON.stringify;
 // Textual LTL: quoted identifiers or ordinary identifiers, reserved temporal
 // operators, right-associative implication and until/release/weak-until.
 function parseLtl(source){
  if(typeof source!=="string"||source.length>4096)throw RangeError("Formula source budget exceeded.");
  const tokens=[];let pos=0;
  while(pos<source.length){if(/\s/.test(source[pos])){pos++;continue;}
   const m=/^(?:->|&&|\|\||[!&|()]|"(?:[^"\\]|\\.)*"|[A-Za-z_][A-Za-z0-9_.]*)/.exec(source.slice(pos));
   if(!m)throw Error("Unexpected token at "+pos);tokens.push(m[0]);pos+=m[0].length;if(tokens.length>512)throw RangeError("Formula token budget exceeded.");}
  let i=0;const binary={"->":[1,"implies"],"|":[2,"or"],"||":[2,"or"],"&":[3,"and"],"&&":[3,"and"],U:[4,"U"],R:[4,"R"],W:[4,"W"]};
  function expr(min,depth){if(depth>64)throw RangeError("Formula depth exceeded.");const t=tokens[i++];let a;
   if(t==="("){a=expr(1,depth+1);if(tokens[i++]!==")")throw Error("Expected closing parenthesis.");}
   else if(["!","X","F","G"].includes(t))a={op:t==="!"?"not":t,arg:expr(5,depth+1)};
   else if(t==="true"||t==="false")a={op:t};
   else if(t&&(/^[A-Za-z_]/.test(t)&&!binary[t]||t.startsWith('"'))){const name=t.startsWith('"')?JSON.parse(t):t;if(!name)throw Error("Empty proposition.");a={op:"atom",name};}
   else throw Error("Expected operand at token "+(i-1));
   while(Object.hasOwn(binary,tokens[i])&&binary[tokens[i]][0]>=min){const [p,op]=binary[tokens[i++]];a={op,left:a,right:expr(p+(op==="and"||op==="or"?1:0),depth+1)};}return a;
  }
  const f=expr(1,0);if(i!==tokens.length)throw Error("Unexpected trailing token.");return f;
 }
 // Push negation to literals. U and R are dual; weak until is U or G.
 function normalize(f,neg=false,budget={n:0},depth=0){
  if(!f||typeof f!=="object"||++budget.n>8192||depth>80)throw RangeError("Formula expansion budget exceeded.");
  const n=(x,b=neg)=>normalize(x,b,budget,depth+1),b=(op,left,right)=>({op,left,right});
  switch(f.op){
   case "true":case "false":return {op:(f.op==="true")!==neg?"true":"false"};
   case "atom":if(typeof f.name!=="string"||!f.name)throw Error("Invalid proposition.");return {op:neg?"neg":"atom",name:f.name};
   case "not":return n(f.arg,!neg);
   case "X":return {op:"X",arg:n(f.arg)};
   case "F":return b(neg?"R":"U",{op:neg?"false":"true"},n(f.arg));
   case "G":return b(neg?"U":"R",{op:neg?"true":"false"},n(f.arg));
   case "implies":return b(neg?"and":"or",n(f.left,!neg),n(f.right));
   case "W":return n({op:"or",left:{op:"U",left:f.left,right:f.right},right:{op:"G",arg:f.left}});
   case "and":case "or":case "U":case "R":return b(neg?({and:"or",or:"and",U:"R",R:"U"})[f.op]:f.op,n(f.left),n(f.right));
   default:throw Error("Unknown LTL operator "+f.op);
  }
 }
 // Each tableau state records obligations true now and obligations deferred
 // to the next position. Generalized Büchi conditions prohibit postponing U forever.
 function checkLtl(model,formula,{fairness=[],maxNodes=12000,maxExpansion=150000,maxEdges=200000}={}){
  const errors=validateModel(model);if(errors.length)throw Error(errors.join("; "));
  if(model.states.length>1000||model.transitions.length>20000)throw RangeError("Model budget exceeded.");
  if(![maxNodes,maxExpansion,maxEdges].every(x=>Number.isSafeInteger(x)&&x>0)||maxNodes>50000||maxEdges>1000000||maxExpansion>1000000)throw RangeError("Invalid search budget.");
  if(!Array.isArray(fairness)||fairness.length>16)throw Error("Expected at most 16 fairness constraints.");
  const prop=x=>{if(typeof x!=="string"||!x)throw Error("Fairness proposition must be a name.");return {op:"atom",name:x};};
  const unary=(op,arg)=>({op,arg}),binary=(op,left,right)=>({op,left,right});
  const gf=x=>unary("G",unary("F",x)),fg=x=>unary("F",unary("G",x));
  let bad={op:"not",arg:typeof formula==="string"?parseLtl(formula):formula};
  // Justice: GF p. Weak fairness: FG enabled -> GF executed.
  // Strong fairness/compassion: GF enabled -> GF executed.
  for(const c of fairness){let f;if(c.kind==="justice")f=gf(prop(c.proposition));else if(["weak","strong","compassion"].includes(c.kind))f=binary("implies",(c.kind==="weak"?fg:gf)(prop(c.enabled)),gf(prop(c.executed)));else throw Error("Unknown fairness kind.");bad=binary("and",bad,f);}
  let root;try{root=normalize(bad);}catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,nodes:0,edges:0};throw e;}
  const untils=new Map();function visit(f){if(f.op==="U")untils.set(key(f),key(f.right));if(f.left){visit(f.left);visit(f.right);}if(f.arg)visit(f.arg);}visit(root);
  const labels=new Map(model.states.map(s=>[s.id,new Set(s.labels)])),next=new Map(model.states.map(s=>[s.id,[]]));
  for(const e of model.transitions)next.get(e.from).push(e.to);for(const [s,ns] of next)if(!ns.length)ns.push(s);
  const nodes=[],edges=[],reverse=[],ids=new Map(),cache=new Map();let work=0,edgeCount=0;
  function expand(obligations){
   const cacheKey=key(obligations.map(key).sort());if(cache.has(cacheKey))return cache.get(cacheKey);
   const stack=[{todo:obligations,old:new Map(),future:new Map()}],out=new Map();
   while(stack.length){if(++work>maxExpansion)throw RangeError("Tableau expansion budget exceeded.");const {todo,old,future}=stack.pop();
    if(!todo.length){const id=key([[...old.keys()].sort(),[...future.keys()].sort()]);if(!out.has(id))out.set(id,{id,old,future:[...future.values()]});continue;}
    const [f,...rest]=todo,k=key(f);if(old.has(k)){stack.push({todo:rest,old,future});continue;}
    if(f.op==="false")continue;
    if((f.op==="atom"||f.op==="neg")&&old.has(key({op:f.op==="atom"?"neg":"atom",name:f.name})))continue;
    const now=new Map(old);now.set(k,f);
    const push=(xs,fs=[])=>{const nf=new Map(future);for(const x of fs)nf.set(key(x),x);stack.push({todo:[...xs,...rest],old:now,future:nf});};
    switch(f.op){
     case "true":case "atom":case "neg":push([]);break;
     case "and":push([f.left,f.right]);break;
     case "or":push([f.left]);push([f.right]);break;
     case "X":push([], [f.arg]);break;
     case "U":push([f.right]);push([f.left],[f]);break;
     case "R":push([f.right,f.left]);push([f.right],[f]);break;
     default:throw Error("Internal tableau operator.");
    }
   }const value=[...out.values()];cache.set(cacheKey,value);return value;
  }
  function matches(s,t){for(const f of t.old.values()){if(f.op==="atom"&&!labels.get(s).has(f.name)||f.op==="neg"&&labels.get(s).has(f.name))return false;}return true;}
  function intern(s,t,parent){const k=key([s,t.id]);if(ids.has(k))return ids.get(k);if(nodes.length>=maxNodes)throw RangeError("Product state budget exceeded.");const i=nodes.length;nodes.push({s,t,parent});edges.push([]);reverse.push([]);ids.set(k,i);return i;}
  // Iterative Kosaraju avoids recursion limits on large reachable products.
  function components(){
   const visited=new Set(),order=[];
   for(let i=0;i<nodes.length;i++){if(visited.has(i))continue;visited.add(i);const st=[[i,0]];while(st.length){const top=st.at(-1),ns=edges[top[0]];if(top[1]<ns.length){const v=ns[top[1]++];if(!visited.has(v)){visited.add(v);st.push([v,0]);}}else{order.push(top[0]);st.pop();}}}
   const used=new Set(),out=[];for(const i of order.reverse()){if(used.has(i))continue;const group=[i];used.add(i);for(let j=0;j<group.length;j++)for(const v of reverse[group[j]])if(!used.has(v)){used.add(v);group.push(v);}out.push(group);}return out;
  }
  function route(from,to,allowed){const q=[from],prev=new Map([[from,-1]]);for(let i=0;i<q.length;i++){const u=q[i];if(u===to){const p=[];for(let v=u;v!==-1;v=prev.get(v))p.push(v);return p.reverse();}for(const v of edges[u])if(allowed.has(v)&&!prev.has(v)){prev.set(v,u);q.push(v);}}throw Error("SCC route invariant violated.");}
  try{
   for(const s of model.initial)for(const t of expand([root]))if(matches(s,t))intern(s,t,-1);
   for(let i=0;i<nodes.length;i++){const n=nodes[i],ts=expand(n.t.future);for(const s of next.get(n.s))for(const t of ts)if(matches(s,t)){const j=intern(s,t,i);if(++edgeCount>maxEdges)throw RangeError("Product edge budget exceeded.");edges[i].push(j);reverse[j].push(i);}}
   const groups=components();
   for(const group of groups){
    if(group.length===1&&!edges[group[0]].includes(group[0]))continue;
    const targets=[];let good=true;
    for(const [u,r] of untils){const hit=group.find(i=>!nodes[i].t.old.has(u)||nodes[i].t.old.has(r));if(hit===undefined){good=false;break;}targets.push(hit);}
    if(!good)continue;
    const base=group[0],allowed=new Set(group),prefix=[];for(let i=base;i!==-1;i=nodes[i].parent)prefix.push(i);prefix.reverse();
    let cycle=[base];for(const t of targets)cycle.push(...route(cycle.at(-1),t,allowed).slice(1));
    cycle.push(...route(cycle.at(-1),base,allowed).slice(1));
    if(cycle.length===1){const v=edges[base].find(x=>allowed.has(x));cycle.push(v,...route(v,base,allowed).slice(1));}
    const idsPath=[...prefix,...cycle.slice(1)],path=idsPath.map(i=>nodes[i].s);
    return {status:"violated",nodes:nodes.length,edges:edgeCount,acceptanceSets:untils.size,components:groups.length,certificate:{path,loopStart:prefix.length-1,productPath:idsPath}};
   }
   return {status:"holds",nodes:nodes.length,edges:edgeCount,acceptanceSets:untils.size,components:groups.length,certificate:null};
  }catch(e){if(e instanceof RangeError)return {status:"limit",reason:e.message,nodes:nodes.length,edges:edgeCount};throw e;}
 }
 // Independently evaluate a formula on a finite prefix + nonempty loop.
 // U uses least and R greatest fixed points on positions, not tableau states.
 function evaluateLasso(model,formula,certificate){
  const {path,loopStart}=certificate;if(!Array.isArray(path)||!Number.isInteger(loopStart)||loopStart<0||loopStart>=path.length-1||path.at(-1)!==path[loopStart]||!model.initial.includes(path[0]))throw Error("Invalid lasso.");
  const labels=new Map(model.states.map(s=>[s.id,new Set(s.labels)]));const next=new Map(model.states.map(s=>[s.id,[]]));for(const e of model.transitions)next.get(e.from).push(e.to);for(const [s,ns] of next)if(!ns.length)ns.push(s);
  if(path.some((s,i)=>!labels.has(s)||i>0&&!next.get(path[i-1]).includes(s)))throw Error("Lasso contains invalid transition.");
  const states=path.slice(0,-1),n=states.length,succ=i=>i+1<n?i+1:loopStart;
  const f=normalize(typeof formula==="string"?parseLtl(formula):formula);
  function ev(x){switch(x.op){case "true":return states.map(()=>true);case "false":return states.map(()=>false);case "atom":case "neg":return states.map(s=>labels.get(s).has(x.name)===(x.op==="atom"));case "X":{const a=ev(x.arg);return states.map((_,i)=>a[succ(i)]);}case "and":case "or":{const a=ev(x.left),b=ev(x.right);return a.map((v,i)=>x.op==="and"?v&&b[i]:v||b[i]);}case "U":case "R":{const a=ev(x.left),b=ev(x.right),u=x.op==="U";let z=states.map(()=>!u);while(true){const y=z.map((_,i)=>u?b[i]||(a[i]&&z[succ(i)]):b[i]&&(a[i]||z[succ(i)]));if(y.every((v,i)=>v===z[i]))return y;z=y;}}default:throw Error("Invalid formula.");}}
  return ev(f)[0];
 }
 return {parseLtl,checkLtl,evaluateLasso};
}
export const {parseLtl,checkLtl,evaluateLasso}=temporal();
