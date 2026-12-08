import {usePlayback,PlaybackControls} from './Playback';
import {useMemo,useState,useRef} from 'react';
import type {ChangeEvent} from 'react';
import type {Machine} from './engine/dfa.js';
import type {NfaMachine} from './engine/nfa.js';
import type {Ast} from './engine/regex.js';
import type {Operation} from './engine/language.js';
import {parse,print,tokenize,thompson,eliminate} from './engine/regex.js';
import {determinize,runNfa} from './engine/nfa.js';
import {minimize,validate,equivalent,run} from './engine/dfa.js';
import {product,complement} from './engine/language.js';

type Props={visible:boolean;onNeural:()=>void;onDfa:()=>void;onNfa:()=>void;onContext:()=>void;onCompute:()=>void;openDfa:(m:Machine)=>void;openNfa:(m:NfaMachine)=>void};
const errorText=(error:unknown)=>error instanceof Error?error.message:String(error);
const wordText=(word:string)=>word===''?'ε':word;
const symbolText=(s:string|null)=>s===null?'ε':JSON.stringify(s);
const operations:Record<Operation|'complement',string>={union:'Union (A ∪ B)',intersection:'Intersection (A ∩ B)',difference:'Difference (A ∖ B)',symmetricDifference:'Symmetric difference (A △ B)',complement:'Complement (Σ* ∖ A)'};

// Compilation and conversion are intentionally distinct. A valid regex can
// exceed the editor's finite budgets without being syntactically invalid.
function analyze(source:string){
 try{
  const ast=parse(source),tokens=tokenize(source);
  try{const construction=thompson(ast,100);const conversion=determinize(construction.machine,100);return {kind:'compiled' as const,ast,tokens,construction,conversion};}
  catch(error){return {kind:'bounded' as const,ast,tokens,error:errorText(error)};}
 }catch(error){return {kind:'error' as const,error:errorText(error)};}
}

// Lay out a real AST by assigning each leaf a column and internal nodes the
// midpoint of their children. This preserves child order, crucial for concat.
function AstDiagram({ast}:{ast:Ast}){
 const graph=useMemo(()=>{
  const nodes:{id:number;x:number;y:number;label:string;parent:number|null}[]=[];let leaves=0;
  function visit(a:Ast,depth:number,parent:number|null):number{
   const id=nodes.length,label=a.kind==='literal'?JSON.stringify(a.value):a.kind==='union'?'∪':a.kind==='concat'?'·':a.kind==='star'?'*':a.kind==='plus'?'+':a.kind==='optional'?'?':a.kind==='empty'?'∅':'ε';
   nodes.push({id,x:0,y:38+depth*70,label,parent});
   const kids='children' in a?a.children.map(c=>visit(c,depth+1,id)):[];
   nodes[id].x=kids.length?(nodes[kids[0]].x+nodes[kids[kids.length-1]].x)/2:45+leaves++*80;
   return id;
  }
  visit(ast,0,null);
  return {nodes,width:Math.max(360,leaves*80+15),height:Math.max(...nodes.map(n=>n.y))+38};
 },[ast]);
 if(ast.size>300)return <p className="warn">Tree visualization limited to 300 nodes. Parsing succeeded.</p>;
 return <div className="formal-scroll"><svg className="ast-svg" width={graph.width} height={graph.height} viewBox={'0 0 '+graph.width+' '+graph.height} aria-label="Regular expression abstract syntax tree">
 {graph.nodes.filter(n=>n.parent!==null).map(n=>{const p=graph.nodes[n.parent!];return <line key={n.id} x1={p.x} y1={p.y+17} x2={n.x} y2={n.y-17} className="edge"/>;})}
 {graph.nodes.map(n=><g key={n.id} transform={'translate('+n.x+' '+n.y+')'}><rect x="-30" y="-17" width="60" height="34" rx="4" className="ast-node"/><text className="ast-label" textAnchor="middle" y="5">{n.label}</text></g>)}
 </svg></div>;
}

// Each Thompson event records cumulative counts. The prefix of the edge list
// is exactly the graph constructed at that point, including child fragments.
function ConstructionGraph({machine,states,edges}:{machine:NfaMachine;states:number;edges:number}){
 const nodes=machine.states.slice(0,states),transitions=machine.transitions.slice(0,edges);
 const width=750,height=Math.max(260,...nodes.map(s=>s.y+70));
 return <div className="formal-scroll"><svg width={width} height={height} viewBox={'0 0 '+width+' '+height} aria-label="Thompson construction graph">
 <defs><marker id="regex-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="var(--edge)"/></marker></defs>
 {transitions.map((t,i)=>{const a=nodes.find(n=>n.id===t.from)!,b=nodes.find(n=>n.id===t.to)!;const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,ax=a.x+ux*24,ay=a.y+uy*24,bx=b.x-ux*27,by=b.y-uy*27,cx=(ax+bx)/2-uy*20,cy=(ay+by)/2+ux*20;return <g key={i}><path d={'M '+ax+' '+ay+' Q '+cx+' '+cy+' '+bx+' '+by} className={'edge '+(t.symbol===null?'epsilon-edge':'')} markerEnd="url(#regex-arrow)"/><text className="edge-label" x={(ax+2*cx+bx)/4} y={(ay+2*cy+by)/4-6}>{symbolText(t.symbol)}</text></g>;})}
 {nodes.map(n=><g className="state" key={n.id} transform={'translate('+n.x+' '+n.y+')'}>{n.id===machine.start&&<path d="M-48 0H-28" className="edge" markerEnd="url(#regex-arrow)"/>}<circle r="23"/>{n.accepting&&edges===machine.transitions.length&&states===machine.states.length&&<circle r="18" className="accept-ring"/>}<text textAnchor="middle" y="4">{n.id}</text></g>)}</svg></div>;
}

export function RegexWorkbench({onDfa,onNfa,openDfa,openNfa,onContext,onCompute,visible,onNeural}:Props){
 const [source,setSource]=useState('(0|1)*01');
 const [other,setOther]=useState('1(0|1)*');
 const [word,setWord]=useState('1101');
 const [op,setOp]=useState<Operation|'complement'>('intersection');
 const [universe,setUniverse]=useState('');
 const [event,setEvent]=useState(-1);
 const [light,setLight]=useState(false);
 const [imported,setImported]=useState<Machine|null>(null);
 const [eliminationSource,setEliminationSource]=useState<'A'|'result'|'import'>('A');
 const [notice,setNotice]=useState('');
 const file=useRef<HTMLInputElement>(null);
 const a=useMemo(()=>analyze(source),[source]),b=useMemo(()=>analyze(other),[other]);
 const dfaA=useMemo(()=>a.kind==='compiled'&&a.conversion.status==='ok'?minimize(a.conversion.machine):null,[a]);
 const dfaB=useMemo(()=>b.kind==='compiled'&&b.conversion.status==='ok'?minimize(b.conversion.machine):null,[b]);
 const result=useMemo(()=>{
  if(!dfaA||(op!=='complement'&&!dfaB))return null;
  try{const sigma=universe===''?undefined:[...new Set(Array.from(universe))];return {value:op==='complement'?complement(dfaA,{alphabet:sigma}):product(dfaA,dfaB!,op,{alphabet:sigma})};}
  catch(error){return {error:errorText(error)};}
 },[dfaA,dfaB,op,universe]);
 const algebra=result&&'value' in result&&result.value?.status==='ok'?result.value:null;
 const output=eliminationSource==='A'?dfaA:eliminationSource==='result'?algebra?.machine:imported;
 const eliminated=useMemo(()=>output?eliminate(output):null,[output]);
 const equivalence=useMemo(()=>dfaA&&dfaB?equivalent(dfaA,dfaB):null,[dfaA,dfaB]);
 const execution=useMemo(()=>a.kind==='compiled'?runNfa(a.construction.machine,word):null,[a,word]);
 const shown=a.kind==='compiled'?a.construction.steps[event<0?0:Math.min(event,a.construction.steps.length-1)]:null;
 const maxEvent=a.kind==='compiled'?a.construction.steps.length-1:0;
 const player=usePlayback(a.kind==='compiled'?a.construction.steps.length:0,event,setEvent,visible);
 async function importDfa(e:ChangeEvent<HTMLInputElement>){
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  try{if(f.size>1_000_000)throw Error('File exceeds 1 MB.');const raw=JSON.parse(await f.text());if(raw.version!==1)throw Error('Expected version 1 DFA JSON.');const m=raw.machine as Machine;const errors=validate(m);if(errors.length)throw Error(errors.join('; '));if(m.states.length>100||m.alphabet.length>32)throw Error('Machine exceeds editor limits.');setImported(m);setEliminationSource('import');setNotice('DFA imported for state elimination.');}
  catch(error){setNotice('Import failed: '+errorText(error));}
 }
 return <div className={'app '+(light?'light':'')}>
 <header className="top"><div className="brand"><span className="mark">◈</span><div>Automata Studio<small>FORMAL COMPUTATION LAB</small></div></div><div className="top-actions"><button onClick={()=>file.current?.click()}>Import DFA</button><input hidden ref={file} type="file" accept=".json,application/json" onChange={importDfa}/><button onClick={()=>setLight(v=>!v)}>{light?'Dark':'Light'} theme</button></div></header>
 <div className="workspace"><aside className="sidebar"><div className="section-label">WORKBENCH</div><button className="nav switch-nav" onClick={onDfa}>◉ Finite automata <b>DFA</b></button><button className="nav switch-nav" onClick={onNfa}>◉ Nondeterministic <b>NFA</b></button><div className="nav active-nav">◉ Regular languages <b>RE</b></div><button className="nav switch-nav" onClick={onContext}>◉ Context-free lab <b>CFG</b></button><button className="nav switch-nav" onClick={onCompute}>◉ Computation lab <b>TM</b></button><button className="nav switch-nav" onClick={onNeural}>Neural automata <b>ML</b></button><div className="side-bottom"><span className="dot"/> Browser preview · v0.6</div></aside>
 <main className="main"><div className="tabbar"><span className="tab">◉ &nbsp; Regular expression laboratory</span><div className="top-actions"><button onClick={onDfa}>DFA</button><button onClick={onNfa}>NFA</button><button onClick={onContext}>CFG / PDA / Parsing</button><button onClick={onCompute}>TM / CA / CTL</button></div></div>
 <section className="formal-section"><div className="section-head"><h2>01 · Expression and lexical analysis</h2><span className="status">Formal regex</span></div><label>Expression A<input className="mono" maxLength={2048} value={source} onChange={e=>{setSource(e.target.value);player.pause();setEvent(-1);}} spellCheck={false}/></label>
 <div className="top-actions">{['(0|1)*01','a?b+','(ε|a)*','∅'].map(x=><button key={x} onClick={()=>{setSource(x);player.pause();setEvent(-1);}}>{x}</button>)}</div>
 {a.kind==='error'?<p className="warn" role="alert">{a.error}</p>:<><p className="muted">Canonical form: <code>{print(a.ast)}</code> · {a.ast.size} AST nodes</p><div className="trace">{a.tokens.filter(t=>t.kind!=='eof').map((t,i)=><span key={i} title={t.kind+' at '+t.offset}>{t.value} · {t.offset}</span>)}</div><AstDiagram ast={a.ast}/>{a.kind==='bounded'&&<p className="warn">{a.error}</p>}</>}
 </section>
 {a.kind==='compiled'&&<section className="formal-section"><div className="section-head"><h2>02 · Thompson construction</h2><span className="muted">{a.construction.machine.states.length} NFA states</span></div>
 <PlaybackControls player={player} index={event} length={maxEvent+1} label="Thompson construction"/><div className="top-actions"><button className="primary" onClick={()=>openNfa(a.construction.machine)}>Open NFA</button></div>
 {shown&&<><p className="muted">Step {Math.max(0,event)+1} / {a.construction.steps.length} · {shown.rule} · {shown.expression} · {shown.entry} → {shown.exit}</p><ConstructionGraph machine={a.construction.machine} states={shown.states} edges={shown.edges}/></>}
 <div className="table-wrap"><table><thead><tr><th>Step</th><th>Rule</th><th>Fragment</th><th>Entry / exit</th><th>States</th><th>Edges</th></tr></thead><tbody>{a.construction.steps.map((s,i)=><tr key={i} className={shown===s?'formal-selected':''}><td><button onClick={()=>player.seek(i)}>{i+1}</button></td><td>{s.rule}</td><td className="mono">{s.expression}</td><td>{s.entry} / {s.exit}</td><td>{s.states}</td><td>{s.edges}</td></tr>)}</tbody></table></div>
 <div className="top-actions">{a.conversion.status==='ok'?<><span className="muted">{a.conversion.machine.states.length} DFA states → {dfaA?.states.length} minimized</span><button onClick={()=>a.conversion.status==='ok'&&openDfa(a.conversion.machine)}>Open DFA</button><button disabled={!dfaA} onClick={()=>dfaA&&openDfa(dfaA)}>Open minimized DFA</button></>:<p className="warn">Subset construction reached the 100-state budget.</p>}</div>
 </section>}
 <section className="formal-section"><div className="section-head"><h2>03 · Regular language algebra</h2><span className="muted">Reachable product automata</span></div><label>Expression B<input className="mono" maxLength={2048} value={other} onChange={e=>setOther(e.target.value)} spellCheck={false}/></label>{b.kind==='error'||b.kind==='bounded'?<p className="warn">{b.error}</p>:b.conversion.status==='limit'?<p className="warn">Expression B exceeds DFA state budget.</p>:null}
 <div className="formal-fields"><label>Operation<select value={op} onChange={e=>setOp(e.target.value as Operation|'complement')}>{Object.entries(operations).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Universe alphabet (optional)<input value={universe} maxLength={64} onChange={e=>setUniverse(e.target.value)} placeholder="Default: operand alphabet(s)"/></label></div>
 {equivalence&&<p className="muted">A and B: {equivalence.equivalent?'equivalent':'different; shortest witness '+wordText(equivalence.witness??'')}</p>}
 {result&&'error' in result&&<p className="warn">{result.error}</p>}{result&&'value' in result&&result.value?.status==='limit'&&<p className="warn">Product exceeded {result.value.limit} states. No partial result returned.</p>}
 {algebra&&<><div className="top-actions"><span className="muted">{algebra.machine.states.length} reachable result states · Σ = {JSON.stringify(algebra.machine.alphabet)}</span><button className="primary" onClick={()=>openDfa(algebra.machine)}>Open result DFA</button><button onClick={()=>openDfa(minimize(algebra.machine))}>Minimize result</button></div><div className="table-wrap"><table><thead><tr><th>State</th><th>Left</th><th>Right</th><th>Accepting</th></tr></thead><tbody>{algebra.mapping.map((p,i)=><tr key={p.id}><td>{p.id}</td><td>{p.left??'sink'}</td><td>{op==='complement'?'—':p.right??'sink'}</td><td>{algebra.machine.states[i].accepting?'Yes':'No'}</td></tr>)}</tbody></table></div></>}
 </section>
 <section className="formal-section"><div className="section-head"><h2>04 · DFA to regular expression</h2><span className="muted">GNFA state elimination</span></div><label>Source<select value={eliminationSource} onChange={e=>setEliminationSource(e.target.value as typeof eliminationSource)}><option value="A">Minimized DFA A</option><option value="result" disabled={!algebra}>Language operation result</option><option value="import" disabled={!imported}>Imported DFA</option></select></label>{eliminated?.status==='ok'?<><pre className="formal-expression">{eliminated.expression}</pre><button onClick={()=>{setSource(eliminated.expression);player.pause();setEvent(-1);}}>Use expression as A</button></>:eliminated?.status==='limit'?<p className="warn">{eliminated.reason}</p>:<p className="muted">No complete DFA available.</p>}
 {eliminated&&<div className="table-wrap"><table><thead><tr><th>Eliminated state</th><th>Updated pairs</th><th>Remaining</th></tr></thead><tbody>{eliminated.steps.map((s,i)=><tr key={i}><td>{s.eliminated}</td><td>{s.updates}</td><td>{s.remaining}</td></tr>)}</tbody></table></div>}
 </section></main>
 <aside className="inspector"><div className="section-head"><h2>Inspector</h2><span className="muted">RE</span></div><div className="panel"><h3>Membership query</h3><label>Input string<input maxLength={4096} value={word} onChange={e=>setWord(e.target.value)} placeholder="Empty = ε"/></label><p className={execution?.status==='accepted'?'ok':'muted'}>A: {execution?.status??'Unavailable'}</p>{dfaB&&<p className="muted">B: {run(dfaB,word).status}</p>}{algebra&&<p className="muted">Result: {run(algebra.machine,word).status}</p>}{execution&&<div className="trace formal-trace">{execution.trace.map((s,i)=><span key={i}>{i}: {s.length?s.join(', '):'∅'}</span>)}</div>}</div>
 <div className="panel"><h3>Grammar</h3><pre className="grammar-text">{'union  := concat (| concat)*\nconcat := repeat+\nrepeat := atom (* | + | ?)*\natom   := literal | ε | ∅\n          | ( union )'}</pre><p className="muted">Precedence: postfix, concatenation, union. Backslash quotes the next code point. Whitespace is literal. No lookaround, backreferences or character classes.</p></div>
 <div className="panel"><h3>Resource bounds</h3><p className="muted">2,048 source code points; 100 NFA/DFA/product states; GNFA: 32 input states and 4,096 expanded AST nodes per expression. Limits do not prove rejection.</p></div></aside></div>
 <footer role="status"><span className={a.kind==='error'?'warn':'ok'}>{a.kind==='error'?'Syntax error':'● Valid expression'}</span><span>{notice||'Formal regular languages · Unicode code-point semantics'}</span><span>v0.5.0</span></footer></div>;
}
