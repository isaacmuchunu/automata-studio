import {test} from 'node:test';
import * as engine from '../src/engine/nfa.js';
import * as dfa from '../src/engine/dfa.js';
function suite(e,dfa){
  const mk=(states,edges,alphabet=["0","1"])=>({states:states.map(([id,accepting])=>({id,label:id,accepting,x:0,y:0})),alphabet,start:states[0][0],transitions:edges.map(([from,symbol,to])=>({from,symbol,to}))});
  let count=0;const assert=(ok,msg)=>{if(!ok)throw Error("FAIL: "+msg);count++;};
  const m=mk([["s",false],["a",true],["b",false]],[["s",null,"a"],["a",null,"s"],["s","0","s"],["s","0","b"],["b","1","a"]]);
  assert(e.validateNfa(m).length===0,"valid branching epsilon cycle");
  assert(e.epsilonClosure(m,["s"]).join(",")==="a,s","closure cycle");
  assert(e.runNfa(m,"").status==="accepted","empty input");
  assert(e.runNfa(m,"01").status==="accepted","branch accepts");
  assert(e.runNfa(m,"1").status==="rejected","dead branches");
  assert(e.runNfa(m,"12").status==="invalid-input","dead branches still validate alphabet");
  assert(e.runNfa(m,"0").trace[1].join(",")==="a,b,s","all active states");
  assert(e.determinize(m,1).status==="limit","bounded conversion");
  assert(e.validateNfa({...m,transitions:[...m.transitions,m.transitions[0]]}).length>0,"duplicates");
  assert(e.validateNfa({...m,start:"missing"}).length>0,"bad start");
  assert(e.validateNfa({...m,transitions:[{from:"s",to:"a",symbol:"x"}]}).length>0,"bad symbol");
  const literal=mk([["s",false],["a",true]],[["s","ε","a"]],["ε"]);
  assert(e.runNfa(literal,"").status==="rejected"&&e.runNfa(literal,"ε").status==="accepted","literal epsilon distinct");
  const words=[""];for(let i=0;i<4;i++)for(const w of words.filter(w=>w.length===i))for(const a of ["0","1"])words.push(w+a);
  // Exhaustively enumerate all 2-state NFAs over one symbol plus epsilon:
  // 8 possible edges, 4 accepting-state assignments, 5 input lengths.
  for(let mask=0;mask<256;mask++)for(let finals=0;finals<4;finals++){
    const edges=[];let bit=0;for(const from of ["a","b"])for(const symbol of [null,"0"])for(const to of ["a","b"]){if(mask&(1<<bit))edges.push([from,symbol,to]);bit++;}
    const n=mk([["a",!!(finals&1)],["b",!!(finals&2)]],edges,["0"]);
    const d=e.determinize(n,4);assert(d.status==="ok","powerset bound");
    if(dfa){assert(dfa.validate(d.machine).length===0,"complete converted DFA");for(const word of ["","0","00","000","0000"])assert(e.runNfa(n,word).status===dfa.run(d.machine,word).status,"conversion preserves language");}
    else{const next=new Map(d.machine.transitions.map(t=>[JSON.stringify([t.from,t.symbol]),t.to]));for(const word of ["","0","00","000","0000"]){let q=d.machine.start;for(const a of word)q=next.get(JSON.stringify([q,a]));assert(e.runNfa(n,word).status===(d.machine.states.find(s=>s.id===q).accepting?"accepted":"rejected"),"conversion preserves language");}}
  }
  const d=e.determinize(m);assert(d.status==="ok"&&d.subsets.some(s=>s.members.length===0),"empty sink");
  for(const w of words){const t=d.machine.transitions;let q=d.machine.start;for(const a of w)q=t.find(x=>x.from===q&&x.symbol===a).to;assert(e.runNfa(m,w).status===(d.machine.states.find(s=>s.id===q).accepting?"accepted":"rejected"),"binary language preservation");}
  return count;
}
test('epsilon closure, branching, bounded conversion and exhaustive two-state NFAs',()=>{console.log(`${suite(engine,dfa)} assertions passed`);});
