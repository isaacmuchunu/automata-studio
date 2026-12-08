// Pure DFA algorithms. State IDs are opaque; transitions must be total.
function createEngine(){
  const key=(a,b)=>JSON.stringify([a,b]);
  // A complete DFA must have exactly one edge for every state-symbol pair.
  function validate(m){
    if(!m || !Array.isArray(m.states)||!Array.isArray(m.alphabet)||!Array.isArray(m.transitions)) return ["Invalid machine structure."];
    const errors=[], ids=new Set(), symbols=new Set(), seen=new Set();
    for(const s of m.states){if(!s||typeof s.id!=="string"||!s.id||ids.has(s.id))errors.push("State IDs must be unique nonempty strings.");else ids.add(s.id);if(typeof s?.accepting!=="boolean")errors.push("Each state needs a boolean accepting flag.");}
    for(const a of m.alphabet){if(typeof a!=="string"||Array.from(a).length!==1||symbols.has(a))errors.push("Alphabet symbols must be unique single Unicode characters.");else symbols.add(a);}
    if(!ids.has(m.start))errors.push("Choose an initial state.");
    for(const t of m.transitions){if(!t||!ids.has(t.from)||!ids.has(t.to)||!symbols.has(t.symbol)){errors.push("Transition references an unknown state or symbol.");continue;}const k=key(t.from,t.symbol);if(seen.has(k))errors.push("Duplicate transition: "+t.from+" / "+t.symbol);seen.add(k);}
    for(const s of ids)for(const a of symbols)if(!seen.has(key(s,a)))errors.push("Missing transition: "+s+" / "+a);
    return errors;
  }
  // Index transitions by an unambiguous pair key for constant-time lookup.
  function compile(m){const errors=validate(m);if(errors.length)throw new Error(errors.join("\n"));return {next:new Map(m.transitions.map(t=>[key(t.from,t.symbol),t.to])),final:new Set(m.states.filter(s=>s.accepting).map(s=>s.id)),alphabet:new Set(m.alphabet)};}
  // Trace includes the initial state; an out-of-alphabet symbol is not rejection.
  function run(m,input){const c=compile(m),trace=[m.start];let state=m.start;for(const a of input){if(!c.alphabet.has(a))return {status:"invalid-input",trace,index:trace.length-1,symbol:a};state=c.next.get(key(state,a));trace.push(state);}return {status:c.final.has(state)?"accepted":"rejected",trace};}
  // Breadth-first reachability excludes inaccessible states before minimization.
  function reachable(m){const c=compile(m),visited=new Set([m.start]),queue=[m.start];for(let i=0;i<queue.length;i++)for(const a of m.alphabet){const n=c.next.get(key(queue[i],a));if(!visited.has(n)){visited.add(n);queue.push(n);}}return queue;}
  // Refine accepting/nonaccepting partitions until no block splits further.
  function minimize(m){
    const c=compile(m),r=reachable(m);let blocks=[r.filter(s=>!c.final.has(s)),r.filter(s=>c.final.has(s))].filter(b=>b.length);
    while(true){const index=new Map(blocks.flatMap((b,i)=>b.map(s=>[s,i])));const next=blocks.flatMap(b=>{const groups=new Map();for(const s of b){const signature=JSON.stringify(m.alphabet.map(a=>index.get(c.next.get(key(s,a)))));if(!groups.has(signature))groups.set(signature,[]);groups.get(signature).push(s);}return [...groups.values()];});if(next.length===blocks.length)break;blocks=next;}
    const map=new Map(blocks.flatMap((b,i)=>b.map(s=>[s,"q"+i])));return {alphabet:[...m.alphabet],start:map.get(m.start),states:blocks.map((b,i)=>({id:"q"+i,label:"q"+i,accepting:c.final.has(b[0]),x:125+160*(i%4),y:120+145*Math.floor(i/4)})),transitions:blocks.flatMap((b,i)=>m.alphabet.map(a=>({from:"q"+i,symbol:a,to:map.get(c.next.get(key(b[0],a)))})))};
  }
  // BFS of the product machine yields a shortest distinguishing word.
  // Missing symbols transition to an implicit rejecting sink (null).
  function equivalent(a,b){
    const x=compile(a),y=compile(b),alphabet=[...new Set([...a.alphabet,...b.alphabet])],pairs=[[a.start,b.start]],parents=[[-1,""]],seen=new Set([key(a.start,b.start)]);
    for(let i=0;i<pairs.length;i++){const [p,q]=pairs[i];if(x.final.has(p)!==y.final.has(q)){let word=[];for(let j=i;parents[j][0]!==-1;j=parents[j][0])word.push(parents[j][1]);return {equivalent:false,witness:word.reverse().join("")};}for(const s of alphabet){const u=p===null?null:x.next.get(key(p,s))??null,v=q===null?null:y.next.get(key(q,s))??null,k=key(u,v);if(!seen.has(k)){seen.add(k);pairs.push([u,v]);parents.push([i,s]);}}}return {equivalent:true,witness:null};
  }
  return {validate,run,reachable,minimize,equivalent};
}
export const {validate,run,reachable,minimize,equivalent}=createEngine();
