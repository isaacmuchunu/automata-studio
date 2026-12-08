// Nondeterministic finite automata and bounded powerset construction.
function createNfaEngine(){
  // null represents an epsilon edge. A literal Greek epsilon can still be an input symbol.
  function validateNfa(m){
    if(!m||!Array.isArray(m.states)||!Array.isArray(m.alphabet)||!Array.isArray(m.transitions))return ["Invalid NFA structure."];
    const errors=[],ids=new Set(),alphabet=new Set(),edges=new Set();
    for(const s of m.states){if(!s||typeof s.id!=="string"||!s.id||ids.has(s.id))errors.push("State IDs must be unique and nonempty.");else ids.add(s.id);if(typeof s?.accepting!=="boolean")errors.push("State accepting flag must be boolean.");}
    for(const a of m.alphabet){if(typeof a!=="string"||Array.from(a).length!==1||alphabet.has(a))errors.push("Alphabet symbols must be unique Unicode code points.");else alphabet.add(a);}
    if(!ids.has(m.start))errors.push("Choose an initial state.");
    for(const t of m.transitions){if(!t||!ids.has(t.from)||!ids.has(t.to)||(t.symbol!==null&&!alphabet.has(t.symbol))){errors.push("Invalid transition endpoint or symbol.");continue;}const k=JSON.stringify([t.from,t.symbol,t.to]);if(edges.has(k))errors.push("Duplicate transition: "+k);edges.add(k);}
    return errors;
  }
  // Index transitions once, avoiding repeated scans during closure and simulation.
  function compile(m){
    const errors=validateNfa(m);if(errors.length)throw new Error(errors.join("\n"));
    const edges=new Map(m.states.map(s=>[s.id,new Map()]));
    for(const t of m.transitions){const map=edges.get(t.from);if(!map.has(t.symbol))map.set(t.symbol,[]);map.get(t.symbol).push(t.to);}
    return {edges,final:new Set(m.states.filter(s=>s.accepting).map(s=>s.id)),alphabet:new Set(m.alphabet)};
  }
  // Worklist fixed point: every reachable state enters the queue at most once,
  // so epsilon cycles terminate. Sorting produces stable subset identities.
  function closure(c,seeds){
    const seen=new Set(seeds),queue=[...seen];
    for(let i=0;i<queue.length;i++){const edges=c.edges.get(queue[i]);if(!edges)throw new Error("Unknown state: "+queue[i]);for(const to of edges.get(null)??[])if(!seen.has(to)){seen.add(to);queue.push(to);}}
    return [...seen].sort();
  }
  function epsilonClosure(m,seeds){return closure(compile(m),seeds);}
  // Move on one input symbol, then take every possible zero-cost epsilon path.
  function advance(c,states,symbol){const next=new Set();for(const s of states)for(const to of c.edges.get(s).get(symbol)??[])next.add(to);return closure(c,next);}
  function runNfa(m,input){
    const c=compile(m);let active=closure(c,[m.start]);const trace=[active];
    // Validate the entire alphabet even if all branches have already died.
    for(const symbol of input){if(!c.alphabet.has(symbol))return {status:"invalid-input",trace,index:trace.length-1,symbol};active=advance(c,active,symbol);trace.push(active);}
    return {status:active.some(s=>c.final.has(s))?"accepted":"rejected",trace};
  }
  // Construct only reachable powerset states, including the empty sink when needed.
  // State-limit exhaustion is explicitly inconclusive; never return a partial DFA.
  function determinize(m,maxStates=100){
    if(!Number.isSafeInteger(maxStates)||maxStates<1)throw new RangeError("maxStates must be a positive integer.");
    const c=compile(m),subsets=[],ids=new Map(),transitions=[];
    function intern(subset){
      const key=JSON.stringify(subset);if(ids.has(key))return ids.get(key);
      if(subsets.length>=maxStates)return null;
      const id="D"+subsets.length;ids.set(key,id);subsets.push(subset);return id;
    }
    intern(closure(c,[m.start]));
    for(let i=0;i<subsets.length;i++)for(const symbol of m.alphabet){
      const to=intern(advance(c,subsets[i],symbol));if(to===null)return {status:"limit",limit:maxStates,discovered:subsets.length};
      transitions.push({from:"D"+i,symbol,to});
    }
    const states=subsets.map((subset,i)=>({id:"D"+i,label:"D"+i,accepting:subset.some(s=>c.final.has(s)),x:120+155*(i%4),y:120+145*Math.floor(i/4)}));
    return {status:"ok",machine:{alphabet:[...m.alphabet],states,start:"D0",transitions},subsets:subsets.map((members,i)=>({id:"D"+i,members}))};
  }
  return {validateNfa,epsilonClosure,runNfa,determinize};
}
export const {validateNfa,epsilonClosure,runNfa,determinize}=createNfaEngine();
