import {validate} from './dfa.js';

function createLanguageEngine(validate){
  // Complete machines over their native alphabet can be lifted to any superset
  // by adding an implicit rejecting sink. Complements are relative to Sigma*.
  const key=(a,b)=>JSON.stringify([a,b]);
  function compile(m){const errors=validate(m);if(errors.length)throw Error(errors.join("\n"));return {next:new Map(m.transitions.map(t=>[key(t.from,t.symbol),t.to])),final:new Set(m.states.filter(s=>s.accepting).map(s=>s.id))};}
  function universe(a,b,alphabet){const required=[...new Set([...a.alphabet,...(b?.alphabet??[])])];const sigma=alphabet??required.sort();if(!Array.isArray(sigma)||sigma.some(s=>typeof s!=="string"||Array.from(s).length!==1)||new Set(sigma).size!==sigma.length||required.some(s=>!sigma.includes(s)))throw new RangeError("Universe must be a unique alphabet containing every operand symbol.");return [...sigma];}
  function budget(n){if(!Number.isSafeInteger(n)||n<1)throw new RangeError("State budget must be a positive integer.");}
  function successor(c,state,symbol){return state===null?null:c.next.get(key(state,symbol))??null;}
  // BFS enumerates only reachable product states. Pair keys use JSON encoding,
  // so arbitrary user state identifiers cannot collide with the null sink.
  function product(a,b,operation,{alphabet,maxStates=100}={}){
    budget(maxStates);const x=compile(a),y=compile(b),sigma=universe(a,b,alphabet);
    const predicates={union:(p,q)=>p||q,intersection:(p,q)=>p&&q,difference:(p,q)=>p&&!q,symmetricDifference:(p,q)=>p!==q};
    if(!Object.hasOwn(predicates,operation))throw new RangeError("Unknown language operation.");
    const accept=predicates[operation],pairs=[],ids=new Map(),transitions=[];
    function intern(p,q){const k=key(p,q);if(ids.has(k))return ids.get(k);if(pairs.length>=maxStates)return null;const id="P"+pairs.length;ids.set(k,id);pairs.push([p,q]);return id;}
    intern(a.start,b.start);
    for(let i=0;i<pairs.length;i++)for(const symbol of sigma){const [p,q]=pairs[i],to=intern(successor(x,p,symbol),successor(y,q,symbol));if(to===null)return {status:"limit",limit:maxStates,discovered:pairs.length};transitions.push({from:"P"+i,symbol,to});}
    return {status:"ok",machine:{alphabet:sigma,start:"P0",states:pairs.map(([p,q],i)=>({id:"P"+i,label:"P"+i,accepting:accept(x.final.has(p),y.final.has(q)),x:120+155*(i%4),y:120+145*Math.floor(i/4)})),transitions},mapping:pairs.map(([left,right],i)=>({id:"P"+i,left,right}))};
  }
  // Complement must flip acceptance *after* extending the alphabet. Otherwise
  // words containing previously absent symbols would be incorrectly rejected.
  function complement(a,{alphabet,maxStates=100}={}){
    budget(maxStates);const c=compile(a),sigma=universe(a,null,alphabet),states=[],ids=new Map(),transitions=[];
    function intern(q){if(ids.has(q))return ids.get(q);if(states.length>=maxStates)return null;const id="C"+states.length;ids.set(q,id);states.push(q);return id;}
    intern(a.start);
    for(let i=0;i<states.length;i++)for(const symbol of sigma){const to=intern(successor(c,states[i],symbol));if(to===null)return {status:"limit",limit:maxStates,discovered:states.length};transitions.push({from:"C"+i,symbol,to});}
    return {status:"ok",machine:{alphabet:sigma,start:"C0",states:states.map((q,i)=>({id:"C"+i,label:"C"+i,accepting:!c.final.has(q),x:120+155*(i%4),y:120+145*Math.floor(i/4)})),transitions},mapping:states.map((left,i)=>({id:"C"+i,left,right:null}))};
  }
  return {product,complement};
}
export const {product,complement}=createLanguageEngine(validate);
