// Sparse multi-tape Turing-machine semantics and bounded configuration search.
function turingEngine(){
 const key=JSON.stringify;
 function validateTm(m){
  if(!m||!Array.isArray(m.states)||!Array.isArray(m.inputAlphabet)||!Array.isArray(m.tapeAlphabet)||!Array.isArray(m.accept)||!Array.isArray(m.reject)||!Array.isArray(m.transitions))return ["Malformed Turing machine."];
  const errors=[],q=new Set(m.states),a=new Set(m.inputAlphabet),g=new Set(m.tapeAlphabet);
  for(const xs of [m.states,m.inputAlphabet,m.tapeAlphabet,m.accept,m.reject])if(new Set(xs).size!==xs.length||xs.some(x=>typeof x!=="string"||!x.length))errors.push("Symbols and state lists must be unique nonempty strings.");
  if(!Number.isSafeInteger(m.tapes)||m.tapes<1||m.tapes>8)errors.push("Expected 1–8 tapes.");
  if(!q.has(m.start)||!g.has(m.blank)||a.has(m.blank)||[...a].some(x=>!g.has(x)))errors.push("Invalid start or alphabet.");
  if(m.accept.some(x=>!q.has(x)||m.reject.includes(x))||m.reject.some(x=>!q.has(x)))errors.push("Halting states must be disjoint and declared.");
  const seen=new Set(),domain=new Set();
  if(typeof m.deterministic!=="boolean")errors.push("Specify deterministic mode.");
  for(const t of m.transitions){
   if(!t||!q.has(t.from)||!q.has(t.to)||m.accept.includes(t.from)||m.reject.includes(t.from)||![t.read,t.write,t.move].every(x=>Array.isArray(x)&&x.length===m.tapes)||t.read.some(x=>!g.has(x))||t.write.some(x=>!g.has(x))||t.move.some(x=>![-1,0,1].includes(x))){errors.push("Invalid transition.");continue;}
   const k=key([t.from,t.read]),v=key([t.from,t.read,t.to,t.write,t.move]);if(seen.has(v))errors.push("Duplicate transition.");if(m.deterministic&&domain.has(k))errors.push("Deterministic transition collision.");seen.add(v);domain.add(k);
  }
  return errors;
 }
 function compile(m){const e=validateTm(m);if(e.length)throw Error(e.join("\n"));const by=new Map();m.transitions.forEach((t,i)=>{const k=key([t.from,t.read]);if(!by.has(k))by.set(k,[]);by.get(k).push([i,t]);});return by;}
 // Sparse two-way infinite tapes: absence is blank. Visited spans are
 // observational metrics and are deliberately excluded from configuration identity.
 function initial(m,word){return {state:m.start,heads:Array(m.tapes).fill(0),tapes:Array.from({length:m.tapes},(_,i)=>i===0?new Map(word.map((x,j)=>[j,x])):new Map()),min:Array(m.tapes).fill(0),max:Array(m.tapes).fill(0),depth:0,parent:-1,transition:null};}
 const identity=c=>key([c.state,c.heads,c.tapes.map(t=>[...t].sort((a,b)=>a[0]-b[0]))]);
 function snapshot(c){return {state:c.state,heads:[...c.heads],tapes:c.tapes.map(t=>[...t].sort((a,b)=>a[0]-b[0])),step:c.depth,transition:c.transition,space:c.max.reduce((sum,x,i)=>sum+x-c.min[i]+1,0)};}
 function successor(m,c,t,id,parent){
  const tapes=c.tapes.map((tape,i)=>{const next=new Map(tape);if(t.write[i]===m.blank)next.delete(c.heads[i]);else next.set(c.heads[i],t.write[i]);return next;});
  const heads=c.heads.map((h,i)=>h+t.move[i]);return {state:t.to,heads,tapes,min:heads.map((h,i)=>Math.min(c.min[i],h)),max:heads.map((h,i)=>Math.max(c.max[i],h)),depth:c.depth+1,parent,transition:id};
 }
 // Exact deterministic recurrence proves a loop. For nondeterministic
 // machines a repeated configuration is only redundant, not a halting proof.
 // BFS explores shortest accepting computations first; pruning yields unknown.
 function runTm(m,word,{maxSteps=500,maxConfigurations=2000,maxCells=256,maxTrace=501}={}){
  const by=compile(m);
  for(const n of [maxSteps,maxConfigurations,maxCells,maxTrace])if(!Number.isSafeInteger(n)||n<1)throw RangeError("Invalid execution budget.");
  if(!Array.isArray(word))throw TypeError("Input must be a token array.");
  const bad=word.findIndex(x=>!m.inputAlphabet.includes(x));if(bad>=0)return {status:"invalid-input",index:bad,explored:0,trace:[]};
  if(word.length>maxCells||m.tapes>maxCells)return {status:"limit",reason:"Initial tape exceeds cell budget.",explored:0,trace:[]};
  const c0=initial(m,word),queue=[c0],seen=new Map([[identity(c0),0]]),accept=new Set(m.accept),reject=new Set(m.reject);
  let pruned=false,explored=0,last=0,loop=null;
  function result(status,i,reason,cycleStart){let trace=[];for(let j=i;j>=0;j=queue[j].parent)trace.push(snapshot(queue[j]));trace.reverse();const traceTruncated=trace.length>maxTrace;if(traceTruncated)trace=trace.slice(0,maxTrace);return {status,explored,trace,traceTruncated,steps:queue[i].depth,space:snapshot(queue[i]).space,...(reason?{reason}:{}),...(cycleStart!==undefined?{cycleStart}:{})};}
  for(let i=0;i<queue.length;i++){
   const c=queue[i];last=i;explored++;
   if(accept.has(c.state))return result("accepted",i);
   if(reject.has(c.state))continue;
   const read=c.tapes.map((t,j)=>t.get(c.heads[j])??m.blank),edges=by.get(key([c.state,read]))??[];
   // A missing transition is a rejecting halt under this machine convention.
   if(!edges.length)continue;
   if(c.depth>=maxSteps){pruned=true;continue;}
   for(const [id,t] of edges){const next=successor(m,c,t,id,i),k=identity(next);
    if(seen.has(k)){if(m.deterministic)loop={i,first:seen.get(k),next};continue;}
    const cells=next.max.reduce((sum,x,j)=>sum+x-next.min[j]+1,0);
    const nonblank=next.tapes.reduce((sum,t)=>sum+t.size,0);
    if(cells>maxCells||nonblank>maxCells||queue.length>=maxConfigurations){pruned=true;continue;}
    seen.set(k,queue.length);queue.push(next);
   }
   if(loop&&m.deterministic){queue.push(loop.next);return result("loop",queue.length-1,"Exact deterministic configuration recurrence.",queue[loop.first].depth);}
  }
  return result(pruned?"limit":"rejected",last,pruned?"A computation exceeded a resource budget; acceptance is inconclusive.":undefined);
 }
 // Enumerate words in shortlex order. A bounded recognizer is not a decider:
 // retain unknown outcomes instead of silently omitting them from the report.
 function enumerateTm(m,maxLength=3,maxWords=100,options={}){
  compile(m);if(!Number.isSafeInteger(maxLength)||maxLength<0||maxLength>32||!Number.isSafeInteger(maxWords)||maxWords<1||maxWords>1000)throw RangeError("Invalid enumeration bounds.");
  const queue=[[]],rows=[];let truncated=false;
  for(let i=0;i<queue.length;i++){const w=queue[i],r=runTm(m,w,options);rows.push({word:w,status:r.status,steps:r.steps??0});if(w.length<maxLength)for(const a of m.inputAlphabet){if(queue.length>=maxWords){truncated=true;break;}queue.push([...w,a]);}}
  return {rows,truncated};
 }
 return {validateTm,runTm,enumerateTm};
}
export const {validateTm,runTm,enumerateTm}=turingEngine();
