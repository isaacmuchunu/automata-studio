import {usePlayback,PlaybackControls,InputTape} from './Playback';
import {useMemo,useState} from 'react';
import type {Grammar} from './engine/cfg.js';
import type {PdaMachine,PdaResult} from './engine/pda.js';
import type {Tree,LrMode,ParseResult,LlTable,LrTable} from './engine/parsing.js';
import {validate,analyze,simplify,cnf,gnf,removeLeftRecursion,leftFactor} from './engine/cfg.js';
import {grammarToPda,runPda,validatePda} from './engine/pda.js';
import {earley,cyk,llTable,llParse,lrTable,lrParse} from './engine/parsing.js';

type Tab='grammar'|'pda'|'parsing';
type Mode='Earley'|'CYK'|'LL1'|LrMode;
type Props={visible:boolean;onNeural:()=>void;onDfa:()=>void;onNfa:()=>void;onRegex:()=>void;onCompute:()=>void};
const mk=(nonterminals:string[],terminals:string[],rules:[string,string[]][]):Grammar=>({start:nonterminals[0],nonterminals,terminals,productions:rules.map(([lhs,rhs])=>({lhs,rhs}))});
const examples:Record<string,Grammar>={
 'Balanced aⁿbⁿ':mk(['S'],['a','b'],[['S',['a','S','b']],['S',[]]]),
 'Arithmetic expressions':mk(['E','T','F'],['id','+','*','(',')'],[['E',['E','+','T']],['E',['T']],['T',['T','*','F']],['T',['F']],['F',['(','E',')']],['F',['id']]]),
 'Predictive expressions':mk(['E','R','T'],['id','+'],[['E',['T','R']],['R',['+','T','R']],['R',[]],['T',['id']]]),
 'Ambiguous concatenation':mk(['S'],['a'],[['S',['S','S']],['S',['a']]]),
 'LR(1), not LALR(1)':mk(['S','A','B'],['a','b','c','d','e'],[['S',['a','A','d']],['S',['b','A','e']],['S',['a','B','e']],['S',['b','B','d']],['A',['c']],['B',['c']]])
};
const pretty=(x:unknown)=>JSON.stringify(x,null,2);
const message=(x:unknown)=>x instanceof Error?x.message:String(x);
const show=(x:string|null)=>x===null?'EOF':JSON.stringify(x);
const formatSet=(xs:Iterable<string|null>)=>'{ '+[...xs].map(show).join(', ')+' }';
const transforms={simplify,cnf,gnf,removeLeftRecursion,leftFactor};
type Transform=keyof typeof transforms;
const transformationNames:Record<Transform,string>={simplify:'Remove useless symbols',cnf:'Chomsky normal form',gnf:'Greibach normal form',removeLeftRecursion:'Eliminate left recursion',leftFactor:'Left factoring'};

// JSON is the lossless grammar notation: tokens may contain spaces or Unicode,
// and the empty RHS is not confused with a literal epsilon terminal.
function readGrammar(source:string):Grammar{
 if(source.length>100000)throw Error('Grammar source exceeds 100,000 characters.');
 const g=JSON.parse(source) as Grammar,errors=validate(g);if(errors.length)throw Error(errors.join('; '));
 if(g.nonterminals.length>64||g.terminals.length>64||g.productions.length>256||g.productions.some(p=>p.rhs.length>32))throw Error('Editor grammar budget: 64 variables, 64 terminals, 256 productions and 32 symbols per RHS.');
 return g;
}
function readWord(source:string):string[]{
 const w=JSON.parse(source);if(!Array.isArray(w)||w.some(x=>typeof x!=='string'))throw Error('Input must be a JSON array of terminal strings.');
 if(w.length>100)throw Error('Input token limit is 100.');return w;
}
function readPda(source:string):PdaMachine{
 if(source.length>200000)throw Error('PDA source too large.');
 const m=JSON.parse(source) as PdaMachine,errors=validatePda(m);if(errors.length)throw Error(errors.join('; '));
 if(m.states.length>100||m.transitions.length>512||m.initialStack.length>128||m.transitions.some(t=>t.push.length>128))throw Error('PDA editor budget exceeded.');
 return m;
}

// Render one finite witness. Bound visual nodes independently of parser budgets;
// a successful recognition must not fail merely because a tree is very large.
function TreeDiagram({tree}:{tree:Tree}){
 const graph=useMemo(()=>{
  const nodes:{id:number;x:number;y:number;label:string;parent:number|null}[]=[];let leaves=0,overflow=false;
  function visit(t:Tree,depth:number,parent:number|null):number{
   if(nodes.length>=300||depth>80){overflow=true;return -1;}
   const id=nodes.length;nodes.push({id,x:0,y:35+depth*64,label:t.symbol,parent});
   const kids=t.children.map(c=>visit(c,depth+1,id)).filter(x=>x>=0);
   nodes[id].x=kids.length?(nodes[kids[0]].x+nodes[kids[kids.length-1]].x)/2:48+leaves++*96;return id;
  }visit(tree,0,null);return {nodes,overflow,width:Math.max(360,leaves*96+20),height:Math.max(...nodes.map(n=>n.y))+40};
 },[tree]);
 return <>{graph.overflow&&<p className="warn">Witness visualization truncated at 300 nodes / depth 80.</p>}<div className="formal-scroll"><svg width={graph.width} height={graph.height} aria-label="Parse tree">
 {graph.nodes.filter(n=>n.parent!==null).map(n=>{const p=graph.nodes[n.parent!];return <line key={n.id} className="edge" x1={p.x} y1={p.y+16} x2={n.x} y2={n.y-16}/>;})}
 {graph.nodes.map(n=><g key={n.id} transform={'translate('+n.x+' '+n.y+')'}><rect x="-42" y="-16" width="84" height="32" rx="4" className="ast-node"/><text className="ast-label" textAnchor="middle" y="4"><title>{n.label}</title>{n.label.slice(0,10)}</text></g>)}</svg></div></>;
}
function Rules({grammar:g}:{grammar:Grammar}){return <div className="table-wrap"><table><thead><tr><th>#</th><th>Variable</th><th>Production</th></tr></thead><tbody>{g.productions.slice(0,500).map((p,i)=><tr key={i}><td>{i}</td><td>{p.lhs}</td><td className="mono">{p.rhs.length?p.rhs.map(x=>g.terminals.includes(x)?show(x):x).join(' '):'ε'}</td></tr>)}</tbody></table>{g.productions.length>500&&<p className="muted">Showing first 500 of {g.productions.length} productions.</p>}</div>;}
function ParseTables({ll,lr}:{ll:LlTable|null;lr:LrTable|null}){
 const [state,setState]=useState(0);
 const i=Math.min(state,Math.max(0,(lr?.states.length??1)-1));
 return <>{ll&&<><h3>Predictive table · {ll.conflicts.length} conflicts</h3><div className="table-wrap"><table><thead><tr><th>Variable</th><th>Lookahead</th><th>Productions</th></tr></thead><tbody>{ll.cells.map((c,j)=><tr key={j} className={c.productions.length>1?'warn':''}><td>{c.nonterminal}</td><td>{show(c.lookahead)}</td><td>{c.productions.join(' / ')}</td></tr>)}</tbody></table></div></>}
 {lr&&<><h3>{lr.mode} automaton · {lr.states.length} states · {lr.conflicts.length} conflicts</h3><label>Item set<select value={i} onChange={e=>setState(Number(e.target.value))}>{lr.states.map((_,j)=><option key={j} value={j}>I{j}</option>)}</select></label><div className="formal-expression">{lr.states[i].map((x,j)=>{const p=lr.productions[x.p];return <div key={j}>{p.lhs} → {[...p.rhs.slice(0,x.dot),'•',...p.rhs.slice(x.dot)].join(' ')}{lr.mode==='LR1'||lr.mode==='LALR'?' , '+show(x.look):''}</div>;})}</div>
 <h3>ACTION table</h3><div className="table-wrap"><table><thead><tr><th>State</th><th>Terminal</th><th>Action(s)</th></tr></thead><tbody>{lr.cells.slice(0,5000).map((c,j)=><tr key={j} className={c.actions.length>1?'warn':''}><td>{c.state}</td><td>{show(c.terminal)}</td><td>{c.actions.map(a=>a.kind==='shift'?'s'+a.to:a.kind==='reduce'?'r'+a.production:'accept').join(' / ')}</td></tr>)}</tbody></table></div>
 <h3>GOTO table</h3><div className="table-wrap"><table><thead><tr><th>State</th><th>Variable</th><th>Target</th></tr></thead><tbody>{lr.gotos.slice(0,5000).map((e,j)=><tr key={j}><td>{e.from}</td><td>{e.symbol}</td><td>{e.to}</td></tr>)}</tbody></table></div></>}</>;
}
export function ContextWorkbench({onDfa,onNfa,onRegex,onCompute,visible,onNeural}:Props){
 const [tab,setTab]=useState<Tab>('grammar'),[light,setLight]=useState(false);
 const [source,setSource]=useState(pretty(examples['Balanced aⁿbⁿ']));
 const [word,setWord]=useState('["a","a","b","b"]');
 const [transform,setTransform]=useState<Transform>('cnf'),[derived,setDerived]=useState<Grammar|null>(null);
 const [pdaSource,setPdaSource]=useState(pretty(grammarToPda(examples['Balanced aⁿbⁿ'])));
 const [pdaResult,setPdaResult]=useState<PdaResult|null>(null),[step,setStep]=useState(0);
 const [mode,setMode]=useState<Mode>('Earley'),[parsed,setParsed]=useState<ParseResult|null>(null);
 const [ll,setLl]=useState<LlTable|null>(null),[lr,setLr]=useState<LrTable|null>(null);
 const [notice,setNotice]=useState(''),[error,setError]=useState('');
 const [maxConfigs,setMaxConfigs]=useState(10000),[maxStack,setMaxStack]=useState(128);
 const checked=useMemo(()=>{try{return {g:readGrammar(source),error:''};}catch(e){return {g:null,error:message(e)};}},[source]);
 const g=checked.g,a=useMemo(()=>g?analyze(g):null,[g]);
 function resetGrammar(s:string){parsePlayer.pause();setParseStep(0);setSource(s);setDerived(null);setParsed(null);setLl(null);setLr(null);setError('');setNotice('');}
 function updateWord(s:string){pdaPlayer.pause();parsePlayer.pause();setParseStep(0);setWord(s);setParsed(null);setPdaResult(null);setStep(0);setError('');}
 function attempt(fn:()=>void){setError('');setNotice('');try{fn();}catch(e){setError(message(e));}}
 function applyTransform(){if(!g)return;attempt(()=>{setDerived(null);const next=transforms[transform](g);setDerived(next);setNotice(transformationNames[transform]+' produced '+next.productions.length+' productions.');});}
 function convertPda(){if(!g)return;attempt(()=>{setPdaSource(pretty(grammarToPda(g)));setPdaResult(null);setStep(0);setTab('pda');setNotice('CFG converted to one-state empty-stack NPDA.');});}
 function parseInput(){parsePlayer.pause();setParseStep(0);if(!g)return;attempt(()=>{setParsed(null);setLl(null);setLr(null);const w=readWord(word);if(mode==='Earley')setParsed(earley(g,w));else if(mode==='CYK')setParsed(cyk(g,w));else if(mode==='LL1'){setLl(llTable(g));setParsed(llParse(g,w));}else{const t=lrTable(g,mode);if(t.status==='ok')setLr(t);setParsed(t.status==='limit'?t:lrParse(g,w,mode));}});}
 function buildTable(){if(!g)return;attempt(()=>{setParsed(null);setLl(null);setLr(null);if(mode==='LL1')setLl(llTable(g));else if(mode!=='Earley'&&mode!=='CYK'){const t=lrTable(g,mode);if(t.status==='limit')setError(t.reason);else setLr(t);}});}
 function executePda(){pdaPlayer.pause();attempt(()=>{setPdaResult(null);setStep(0);setPdaResult(runPda(readPda(pdaSource),readWord(word),{maxConfigurations:maxConfigs,maxStack}));});}
 const pdaPlayer=usePlayback(pdaResult?.trace.length??0,step,setStep,visible&&tab==='pda');
 const [parseStep,setParseStep]=useState(0);
 const parseLength=parsed?.trace?.length??parsed?.chart?.length??0;
 const parsePlayer=usePlayback(parseLength,parseStep,setParseStep,visible&&tab==='parsing');
 const current=pdaResult?.trace[Math.min(step,pdaResult.trace.length-1)];
 let tokens:string[]=[];try{tokens=readWord(word);}catch{/* Invalid input is reported by the engine action. */}
 return <div className={'app '+(light?'light':'')}><header className="top"><div className="brand"><span className="mark">◈</span><div>Automata Studio<small>FORMAL COMPUTATION LAB</small></div></div><div className="top-actions"><button onClick={onDfa}>DFA</button><button onClick={onNfa}>NFA</button><button onClick={onRegex}>Regex</button><button onClick={onCompute}>TM / CA / CTL</button><button onClick={()=>setLight(v=>!v)}>{light?'Dark':'Light'} theme</button></div></header>
 <div className="workspace"><aside className="sidebar"><div className="section-label">WORKBENCH</div><button className="nav switch-nav" onClick={onDfa}>Finite automata <b>DFA</b></button><button className="nav switch-nav" onClick={onNfa}>Nondeterministic <b>NFA</b></button><button className="nav switch-nav" onClick={onRegex}>Regular languages <b>RE</b></button>{([['grammar','Grammar laboratory','CFG'],['pda','Pushdown automata','PDA'],['parsing','Parsing engines','PARSE']] as const).map(([t,n,b])=><button key={t} className={'nav switch-nav '+(tab===t?'active-nav':'')} onClick={()=>{setTab(t);setError('');}}>{n}<b>{b}</b></button>)}<button className="nav switch-nav" onClick={onCompute}>◉ Computation lab <b>TM</b></button><button className="nav switch-nav" onClick={onNeural}>Neural automata <b>ML</b></button><div className="side-bottom"><span className="dot"/> Browser preview · v0.6</div></aside>
 <main className="main"><div className="tabbar"><div className="top-actions">{(['grammar','pda','parsing'] as const).map(t=><button key={t} className={tab===t?'primary':''} onClick={()=>{setTab(t);setError('');}}>{t==='grammar'?'CFG':t==='pda'?'PDA':'Parsing'}</button>)}</div><span className="muted">Context-free computation</span></div>
 {tab==='grammar'&&<><section className="formal-section"><div className="section-head"><h2>01 · Grammar definition</h2><span className="status">CFG</span></div><div className="top-actions">{Object.entries(examples).map(([name,example])=><button key={name} onClick={()=>resetGrammar(pretty(example))}>{name}</button>)}</div><label>Grammar JSON<textarea className="code-editor" rows={14} value={source} onChange={e=>resetGrammar(e.target.value)} spellCheck={false}/></label>{checked.error&&<p className="warn">{checked.error}</p>}{g&&<Rules grammar={g}/>}</section>
 {g&&a&&<section className="formal-section"><div className="section-head"><h2>02 · Fixed-point analysis</h2></div><div className="table-wrap"><table><thead><tr><th>Variable</th><th>Nullable</th><th>Productive</th><th>Reachable</th><th>FIRST</th><th>FOLLOW</th></tr></thead><tbody>{g.nonterminals.map(n=><tr key={n}><td>{n}</td><td>{a.nullable.has(n)?'Yes':'No'}</td><td>{a.productive.has(n)?'Yes':'No'}</td><td>{a.reachable.has(n)?'Yes':'No'}</td><td>{formatSet(a.first.get(n)??[])}{a.nullable.has(n)?' ∪ {ε}':''}</td><td>{formatSet(a.follow.get(n)??[])}</td></tr>)}</tbody></table></div></section>}
 <section className="formal-section"><div className="section-head"><h2>03 · Grammar transformations</h2></div><label>Transformation<select value={transform} onChange={e=>{setTransform(e.target.value as Transform);setDerived(null);}}>{Object.entries(transformationNames).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><div className="top-actions"><button className="primary" disabled={!g} onClick={applyTransform}>Transform</button><button disabled={!g} onClick={convertPda}>Convert CFG → PDA</button><button disabled={!g} onClick={()=>setTab('parsing')}>Open parsing lab</button></div>{derived&&<><p className="muted">Start: {derived.start} · {derived.nonterminals.length} variables · {derived.productions.length} rules</p><Rules grammar={derived}/><button onClick={()=>{if(window.confirm('Replace the current grammar with the transformed grammar?'))resetGrammar(pretty(derived));}}>Use transformed grammar</button></>}</section></>}
 {tab==='pda'&&<><section className="formal-section"><div className="section-head"><h2>01 · Pushdown machine</h2><button disabled={!g} onClick={convertPda}>Generate from CFG</button></div><label>Machine JSON<textarea className="code-editor" rows={16} value={pdaSource} onChange={e=>{setPdaSource(e.target.value);setPdaResult(null);setStep(0);}} spellCheck={false}/></label><p className="muted">Stack is bottom-to-top; each rule pops one symbol and pushes a list with its first symbol on top. Null input is epsilon. Acceptance: empty stack, final state, or both.</p></section><section className="formal-section"><div className="section-head"><h2>02 · Configuration search</h2></div><label>Input tokens (JSON array)<input value={word} onChange={e=>updateWord(e.target.value)}/></label><div className="formal-fields"><label>Configuration budget<select value={maxConfigs} onChange={e=>{setMaxConfigs(Number(e.target.value));setPdaResult(null);}}>{[1000,10000,25000].map(n=><option key={n}>{n}</option>)}</select></label><label>Stack depth budget<select value={maxStack} onChange={e=>{setMaxStack(Number(e.target.value));setPdaResult(null);}}>{[16,32,64,128].map(n=><option key={n}>{n}</option>)}</select></label></div><button className="primary" onClick={executePda}>Execute NPDA</button>{pdaResult&&<><p className={pdaResult.status==='accepted'?'ok':'warn'}>{pdaResult.status.toUpperCase()} · {pdaResult.explored} explored configurations {pdaResult.reason??''}</p>{current&&<><PlaybackControls player={pdaPlayer} index={step} length={pdaResult.trace.length} label="PDA witness"/><InputTape tokens={tokens} position={current.position}/><div className="formal-fields"><div><h3>Control configuration</h3><p>State: {current.state} · input position: {current.position}</p><p>Transition: {current.transition===null?'initial':current.transition}</p></div><div><h3>Stack (top first)</h3><div className="stack-view">{[...current.stack].reverse().map((x,i)=><div key={i+':'+x} className="stack-frame">{x}</div>)}{!current.stack.length&&<span>∅</span>}</div></div></div><div className="table-wrap"><table><thead><tr><th>Step</th><th>State</th><th>Input index</th><th>Stack (bottom → top)</th></tr></thead><tbody>{pdaResult.trace.slice(0,500).map((c,i)=><tr key={i} className={i===step?'formal-selected':''}><td><button onClick={()=>pdaPlayer.seek(i)}>{i}</button></td><td>{c.state}</td><td>{c.position}</td><td>{c.stack.join(' ')||'∅'}</td></tr>)}</tbody></table></div></>}</>}</section></>}
 {tab==='parsing'&&<><section className="formal-section"><div className="section-head"><h2>01 · Parser configuration</h2><button onClick={()=>setTab('grammar')}>Edit grammar</button></div>{!g?<p className="warn">{checked.error}</p>:<p className="muted">Start: {g.start} · {g.productions.length} productions</p>}<label>Algorithm<select value={mode} onChange={e=>{setMode(e.target.value as Mode);setParsed(null);setLl(null);setLr(null);}}>{(['Earley','CYK','LL1','LR0','SLR','LR1','LALR'] as const).map(m=><option key={m}>{m}</option>)}</select></label><label>Input tokens (JSON array)<input value={word} onChange={e=>updateWord(e.target.value)}/></label><div className="top-actions"><button className="primary" disabled={!g} onClick={parseInput}>Parse input</button><button disabled={!g||mode==='Earley'||mode==='CYK'} onClick={buildTable}>Construct parsing table</button></div></section>
 {parsed&&<section className="formal-section"><div className="section-head"><h2>02 · Recognition and witness</h2><span className={parsed.status==='accepted'?'ok':'warn'}>{parsed.status.toUpperCase()}</span></div>{parsed.reason&&<p className="warn">{parsed.reason}</p>}{parsed.status==='conflict'&&<p className="warn">Parsing table is conflicting. No arbitrary precedence or production-order resolution was applied.</p>}{parsed.status==='invalid-input'&&<p className="warn">Unknown terminal at index {parsed.index}.</p>}{parsed.tree&&<><p className="muted">{mode==='CYK'?'Witness in the CNF grammar.':'One finite parse witness (not an ambiguity count).'}</p><TreeDiagram tree={parsed.tree}/></>}{parsed.grammar&&<Rules grammar={parsed.grammar}/>}
 {parseLength>0&&<><PlaybackControls player={parsePlayer} index={parseStep} length={parseLength} label="Parser"/>{parsed.trace?.[parseStep]&&<><InputTape tokens={tokens} position={parsed.trace[parseStep].position}/><p className="live-readout">{parsed.trace[parseStep].action} · Stack: {parsed.trace[parseStep].stack.join(' ')||'∅'}</p></>}{parsed.chart?.[parseStep]!==undefined&&<pre className="chart-entry live-readout">{JSON.stringify(parsed.chart[parseStep],null,2).slice(0,12000)}</pre>}</>}{parsed.trace&&<div className="table-wrap"><table><thead><tr><th>Position</th><th>Action</th><th>Stack</th></tr></thead><tbody>{parsed.trace.slice(0,500).map((r,i)=><tr key={i} className={i===parseStep?'formal-selected':''}><td>{r.position}</td><td className="mono">{r.action}</td><td>{r.stack.join(' ')}</td></tr>)}</tbody></table></div>}
 {parsed.chart&&<><h3>Chart · {parsed.items??parsed.chart.length} {mode==='Earley'?'items':'spans'}</h3><div className="table-wrap"><table><thead><tr><th>Entry</th><th>Chart data</th></tr></thead><tbody>{parsed.chart.slice(0,500).map((r,i)=><tr key={i} className={i===parseStep?'formal-selected':''}><td>{i}</td><td><pre className="chart-entry">{JSON.stringify(r,null,2).slice(0,12000)}</pre></td></tr>)}</tbody></table></div></>}</section>}
 {(ll||lr)&&<section className="formal-section"><div className="section-head"><h2>03 · Parsing tables and item sets</h2></div><ParseTables ll={ll} lr={lr}/></section>}</>}
 </main><aside className="inspector"><div className="section-head"><h2>Inspector</h2><span className="muted">{tab.toUpperCase()}</span></div><div className="panel"><h3>Notation</h3><p className="muted">Use disjoint terminal and nonterminal namespaces. Epsilon is an empty production RHS, EOF is distinct from terminals, and input is an array of tokens rather than raw characters.</p></div><div className="panel"><h3>Correctness contract</h3><p className="muted">A bounded computation can return inconclusive. An LR or LL conflict is not language rejection. Earley and CYK return one parse witness; ambiguity is not enumerated.</p></div><div className="panel"><h3>Budget</h3><p className="muted">100 input tokens, 20,000 transformation expansions per phase, 50,000 Earley items, 200 LR states, and configurable PDA configuration/stack limits.</p></div></aside></div>
 <footer role="status"><span className={error?'warn':'ok'}>{error?'Operation error':'● Context-free lab'}</span><span>{error||notice||'Ready'}</span><span>v0.5.0</span></footer></div>;
}
