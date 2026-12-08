import {validate as validateGrammar} from './cfg.js';
const key=JSON.stringify;
// Stack is bottom-to-top; a transition replaces exactly one top symbol with
// push[0] at the new top. null input consumes nothing; [] pushes nothing.
export function validatePda(m){
 if(!m||!Array.isArray(m.states)||!Array.isArray(m.alphabet)||!Array.isArray(m.stackAlphabet)||!Array.isArray(m.final)||!Array.isArray(m.initialStack)||!Array.isArray(m.transitions))return ["Malformed PDA."];
 const errors=[],q=new Set(m.states),a=new Set(m.alphabet),z=new Set(m.stackAlphabet);
 for(const [name,list,set] of [["state",m.states,q],["input",m.alphabet,a],["stack",m.stackAlphabet,z]])if(list.length!==set.size||list.some(x=>typeof x!=="string"||!x.length))errors.push("Invalid "+name+" alphabet.");
 if(!q.has(m.start)||m.final.some(x=>!q.has(x))||m.initialStack.some(x=>!z.has(x))||!["empty","final","both"].includes(m.acceptance))errors.push("Invalid initial or accepting configuration.");
 const seen=new Set();
 for(const t of m.transitions){if(!t||!q.has(t.from)||!q.has(t.to)||(t.input!==null&&!a.has(t.input))||!z.has(t.pop)||!Array.isArray(t.push)||t.push.some(x=>!z.has(x))){errors.push("Invalid PDA transition.");continue;}const k=key([t.from,t.input,t.pop,t.to,t.push]);if(seen.has(k))errors.push("Duplicate transition.");seen.add(k);}
 return errors;
}
// Standard one-state CFG-to-NPDA construction: nondeterministically expand
// variables, or match a terminal against the input and pop it. Stack alphabet
// includes both namespaces. Empty stack after all input is the acceptance test.
export function grammarToPda(g){
 const errors=validateGrammar(g);if(errors.length)throw Error(errors.join("\n"));
 return {states:["q"],alphabet:[...g.terminals],stackAlphabet:[...g.nonterminals,...g.terminals],start:"q",initialStack:[g.start],final:["q"],acceptance:"empty",transitions:[...g.productions.map(p=>({from:"q",input:null,pop:p.lhs,to:"q",push:[...p.rhs]})),...g.terminals.map(t=>({from:"q",input:t,pop:t,to:"q",push:[]}))]};
}
// BFS in the configuration graph, not the transition graph. Deduplication
// is sound because the future depends only on control state, input position,
// and complete stack. A pruned branch means UNKNOWN unless another accepts.
export function runPda(m,word,{maxConfigurations=10000,maxStack=128}={}){
 const errors=validatePda(m);if(errors.length)throw Error(errors.join("\n"));
 if(!Number.isSafeInteger(maxConfigurations)||maxConfigurations<1||!Number.isSafeInteger(maxStack)||maxStack<0)throw RangeError("Invalid PDA limits.");
 const bad=word.findIndex(x=>!m.alphabet.includes(x));if(bad>=0)return {status:"invalid-input",index:bad,explored:0,trace:[]};
 const by=new Map(),final=new Set(m.final);
 for(const [i,t] of m.transitions.entries()){const k=key([t.from,t.pop]);if(!by.has(k))by.set(k,[]);by.get(k).push([i,t]);}
 const queue=[],seen=new Set();let truncated=false;
 function add(state,position,stack,parent,transition){const k=key([state,position,stack]);if(seen.has(k))return;if(stack.length>maxStack||queue.length>=maxConfigurations){truncated=true;return;}seen.add(k);queue.push({state,position,stack,parent,transition});}
 add(m.start,0,[...m.initialStack],-1,null);
 let explored=0;
 for(let i=0;i<queue.length;i++){
  const c=queue[i];explored++;
  const empty=c.stack.length===0,accept=final.has(c.state),done=c.position===word.length;
  if(done&&(m.acceptance==="empty"?empty:m.acceptance==="final"?accept:empty&&accept)){
   const trace=[];for(let j=i;j>=0;j=queue[j].parent){const {parent,...step}=queue[j];trace.push(step);}return {status:"accepted",explored,trace:trace.reverse()};
  }
  for(const [id,t] of by.get(key([c.state,c.stack.at(-1)]))??[]){
   if(t.input!==null&&(c.position>=word.length||word[c.position]!==t.input))continue;
   add(t.to,c.position+(t.input===null?0:1),[...c.stack.slice(0,-1),...t.push.slice().reverse()],i,id);
  }
 }
 return {status:truncated?"limit":"rejected",explored,trace:[],...(truncated?{reason:"Configuration or stack budget exhausted; membership is inconclusive."}:{})};
}
