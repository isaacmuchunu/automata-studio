import {test} from 'node:test';
import * as cfg from '../src/engine/cfg.js';
import * as parsers from '../src/engine/parsing.js';
import * as pda from '../src/engine/pda.js';
function suite(cfg,p,pda){
 let count=0;const assert=(x,msg)=>{if(!x)throw Error("FAIL: "+msg);count++;};
 const grammar=(nonterminals,terminals,rs,start=nonterminals[0])=>({start,nonterminals,terminals,productions:rs.map(([lhs,rhs])=>({lhs,rhs}))});
 const balanced=grammar(["S"],["a","b"],[["S",["a","S","b"]],["S",[]]]);
 const expr=grammar(["E","T","F"],["id","+","*","(",")"],[["E",["E","+","T"]],["E",["T"]],["T",["T","*","F"]],["T",["F"]],["F",["(","E",")"]],["F",["id"]]]);
 const nullable=grammar(["S","A","B"],["a","b"],[["S",["A","B"]],["A",["A"]],["A",[]],["A",["a"]],["B",["b"]],["B",[]]]);
 const indirect=grammar(["S","A"],["a","b","c","d"],[["S",["A","a"]],["S",["b"]],["A",["S","c"]],["A",["d"]]]);
 const ambiguity=grammar(["S"],["a"],[["S",["S","S"]],["S",["a"]]]);
 const empty=grammar(["S"],["a"],[["S",["S"]]]);
 const ll=grammar(["E","R","T"],["id","+"],[["E",["T","R"]],["R",["+","T","R"]],["R",[]],["T",["id"]]]);
 const lr1only=grammar(["S","L","R"],["*","id","="],[["S",["L","=","R"]],["S",["R"]],["L",["*","R"]],["L",["id"]],["R",["L"]]]);
 const notLalr=grammar(["S","A","B"],["a","b","c","d","e"],[["S",["a","A","d"]],["S",["b","A","e"]],["S",["a","B","e"]],["S",["b","B","d"]],["A",["c"]],["B",["c"]]]);
 function words(alphabet,n){const rows=[[]];for(let i=0;i<n;i++)for(const w of rows.filter(x=>x.length===i))for(const a of alphabet)rows.push([...w,a]);return rows;}
 // Validate finite parse witnesses recursively against the actual production
 // relation and yield; an accepting status alone is insufficient evidence.
 function witness(g,tree,w){if(!tree||tree.symbol!==g.start)return false;const yieldTokens=[];function walk(t){if(g.terminals.includes(t.symbol)){yieldTokens.push(t.symbol);return t.children.length===0;}return g.productions.some(p=>p.lhs===t.symbol&&JSON.stringify(p.rhs)===JSON.stringify(t.children.map(c=>c.symbol)))&&t.children.every(walk);}return walk(tree)&&JSON.stringify(yieldTokens)===JSON.stringify(w);}
 function normal(g,kind){return g.productions.every(r=>r.rhs.length===0?r.lhs===g.start:kind==="cnf"?(r.rhs.length===1?g.terminals.includes(r.rhs[0]):r.rhs.length===2&&r.rhs.every(x=>g.nonterminals.includes(x))):g.terminals.includes(r.rhs[0])&&r.rhs.slice(1).every(x=>g.nonterminals.includes(x)))&&!g.productions.some(r=>r.rhs.includes(g.start));}
 // Cross-check original and transformed grammars using independent recognizers.
 for(const g of [balanced,nullable,indirect,ambiguity,empty,expr,ll]){
  const c=cfg.cnf(g),n=cfg.gnf(g),f=cfg.leftFactor(g),r=cfg.removeLeftRecursion(g);
  assert(normal(c,"cnf"),"CNF shape");assert(normal(n,"gnf"),"GNF shape");
  for(const w of words(g.terminals,3)){
   const a=p.earley(g,w),b=p.cyk(g,w);assert(a.status===b.status,"Earley/CYK agreement "+JSON.stringify(w));
   if(a.status==="accepted"){assert(witness(g,a.tree,w),"Earley witness");assert(witness(b.grammar,b.tree,w),"CYK witness");}
   for(const h of [c,n,f,r])assert(p.earley(h,w).status===a.status,"transformation membership");
   const np=pda.runPda(pda.grammarToPda(g),w,{maxConfigurations:1500,maxStack:12});
   if(np.status!=="limit")assert(np.status===a.status,"CFG/PDA membership");
  }
 }
 for(const w of words(["a","b"],6)){const expected=w.length%2===0&&w.join("")==="a".repeat(w.length/2)+"b".repeat(w.length/2);assert((p.earley(balanced,w).status==="accepted")===expected,"a^n b^n oracle");assert((p.cyk(balanced,w).status==="accepted")===expected,"CYK oracle");const z=pda.runPda(pda.grammarToPda(balanced),w);assert(z.status===(expected?"accepted":"rejected"),"PDA oracle");if(expected)assert(z.trace.at(-1).position===w.length&&z.trace.at(-1).stack.length===0,"PDA witness");}
 const a=cfg.analyze(nullable);assert(a.nullable.has("S")&&a.first.get("S").has("b")&&a.follow.get("A").has("b")&&a.follow.get("A").has(null),"nullable FIRST FOLLOW fixed point");
 assert(p.llTable(ll).conflicts.length===0,"LL1 grammar");assert(p.llTable(expr).conflicts.length>0,"LL conflict");
 for(const w of words(["id","+"],5)){const expected=p.earley(ll,w).status;const l=p.llParse(ll,w);assert(l.status===expected,"LL oracle");if(l.status==="accepted")assert(witness(ll,l.tree,w),"LL witness");for(const mode of ["SLR","LR1","LALR"]){const r=p.lrParse(ll,w,mode);assert(r.status===expected,"LR oracle "+mode);if(r.status==="accepted")assert(witness(ll,r.tree,w),"LR witness");}}
 assert(p.lrTable(expr,"LR0").conflicts.length>0,"LR0 conflict");assert(p.lrTable(expr,"SLR").conflicts.length===0,"SLR resolves");
 assert(p.lrTable(lr1only,"SLR").conflicts.length>0&&p.lrTable(lr1only,"LR1").conflicts.length===0,"LR1 not SLR");
 assert(p.lrTable(notLalr,"LR1").conflicts.length===0&&p.lrTable(notLalr,"LALR").conflicts.length>0,"LR1 not LALR");
 assert(p.lrTable(ambiguity,"LR1").conflicts.length>0,"ambiguous LR conflict");
 assert(p.lrTable(balanced,"LR1",1).status==="limit","LR state cap");
 assert(p.earley(balanced,["a","b"],1).status==="limit","Earley cap");
 assert(p.cyk(balanced,["a","b"],1).status==="limit","CYK cap");
 assert(pda.runPda(pda.grammarToPda(balanced),["a","b"],{maxConfigurations:1}).status==="limit","PDA cap");
 assert(pda.runPda(pda.grammarToPda(balanced),["?"]).status==="invalid-input","PDA invalid token");
 const cyclic={states:["q"],alphabet:["a"],stackAlphabet:["Z"],start:"q",initialStack:["Z"],final:[],acceptance:"empty",transitions:[{from:"q",input:null,pop:"Z",to:"q",push:["Z"]}]};
 assert(pda.runPda(cyclic,[]).status==="rejected","PDA epsilon cycle dedup");
 const grow={...cyclic,transitions:[{...cyclic.transitions[0],push:["Z","Z"]}]};assert(pda.runPda(grow,[],{maxStack:4}).status==="limit","PDA growth inconclusive");
 return count;
}
test('context-free transformations, PDA and parser agreement',()=>{console.log(`${suite(cfg,parsers,pda)} assertions passed`);});
