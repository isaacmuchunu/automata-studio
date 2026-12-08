import {test} from 'node:test';
import * as regex from '../src/engine/regex.js';
import {runNfa} from '../src/engine/nfa.js';
import {validate} from '../src/engine/dfa.js';
function regexTests(e,runNfa,validateDfa){
 let count=0;const check=(v,msg)=>{if(!v)throw Error("FAIL: "+msg);count++;};
 // Independent denotational evaluator: each AST denotes a relation on input offsets.
 // Kleene closure is a finite fixed point over offsets, so epsilon loops terminate.
 function accepts(ast,word){const w=Array.from(word),memo=new Map();function at(n,i){let m=memo.get(n);if(!m){m=new Map();memo.set(n,m);}if(m.has(i))return m.get(i);let out=new Set();switch(n.kind){case"empty":break;case"epsilon":out.add(i);break;case"literal":if(w[i]===n.value)out.add(i+1);break;case"union":for(const c of n.children)for(const j of at(c,i))out.add(j);break;case"concat":out=new Set([i]);for(const c of n.children)out=new Set([...out].flatMap(j=>[...at(c,j)]));break;case"optional":out=new Set([i,...at(n.children[0],i)]);break;case"star":case"plus":{out=new Set(n.kind==="star"?[i]:at(n.children[0],i));const q=[...out];for(let k=0;k<q.length;k++)for(const j of at(n.children[0],q[k]))if(!out.has(j)){out.add(j);q.push(j);}break;}}m.set(i,out);return out;}return at(ast,0).has(w.length);}
 function referenceRun(m,w){let active=new Set([m.start]);function close(){let changed=true;while(changed){changed=false;for(const t of m.transitions)if(t.symbol===null&&active.has(t.from)&&!active.has(t.to)){active.add(t.to);changed=true;}}}close();for(const a of w){active=new Set(m.transitions.filter(t=>t.symbol===a&&active.has(t.from)).map(t=>t.to));close();}return m.states.some(s=>s.accepting&&active.has(s.id));}
 const words=[""];for(let n=0;n<5;n++)for(const w of words.filter(s=>s.length===n))for(const a of ["a","b"])words.push(w+a);
 const atoms=["a","b","ε","∅"],expressions=[...atoms,"(a|b)*abb","(ε|a)+","a?b+","(a*)*","a(b|a?)*","\\ε","\\|","😀","a b"];
 for(const a of atoms)for(const b of atoms)expressions.push(a+b,`(${a}|${b})*`,`(${a}${b})?`,`${a}+${b}*`);
 for(const source of expressions){const ast=e.parse(source),n=e.thompson(ast,100).machine,round=e.parse(e.print(ast));for(const w of [...words,"ε","|","😀","a b"]){const expected=accepts(ast,w);check(accepts(round,w)===expected,"print round trip");const actual=runNfa?runNfa(n,w).status==="accepted":referenceRun(n,w);check(actual===expected,"Thompson denotation "+source+" "+w);}}
 for(const x of ["","a|","|a","()","(a","a)","*a","\\","a||b"]){let rejected=false;try{e.parse(x);}catch(err){rejected=err instanceof SyntaxError;}check(rejected,"syntax "+x);}
 let capped=false;try{e.thompson(e.parse("ab"),2);}catch(err){capped=err instanceof RangeError;}check(capped,"Thompson bound");
 const validate=validateDfa??(()=>[]);
 // All two-state binary DFAs, all words through length five: GNFA equivalence.
 for(let mask=0;mask<4;mask++)for(let code=0;code<16;code++){let x=code;const m={states:["0","1"].map((id,i)=>({id,label:id,accepting:!!(mask&(1<<i)),x:0,y:0})),alphabet:["a","b"],start:"0",transitions:[]};for(const from of ["0","1"])for(const symbol of m.alphabet){m.transitions.push({from,symbol,to:String(x%2)});x>>=1;}const r=e.eliminate(m,validate);check(r.status==="ok","GNFA result");const ast=e.parse(r.expression);for(const w of words){let q=m.start;for(const a of w)q=m.transitions.find(t=>t.from===q&&t.symbol===a).to;check(accepts(ast,w)===m.states.find(s=>s.id===q).accepting,"GNFA preserves language");}}
 check(e.eliminate({states:[{id:"s",accepting:true},{id:"t",accepting:false}],alphabet:[],start:"s",transitions:[]},validate,{maxStates:1}).status==="limit","GNFA cap");
 return count;
}
test('regex semantics, Thompson construction and exhaustive GNFA round trips',()=>{console.log(`${regexTests({...regex,eliminate:(m,_v,o)=>regex.eliminate(m,o)},runNfa,validate)} assertions passed`);});
