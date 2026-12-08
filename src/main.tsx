import {useState,useRef,useMemo} from 'react';
import type {PointerEvent,ChangeEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {validate,run,reachable,minimize,equivalent} from './engine/dfa.js';
import type {Machine,State} from './engine/dfa.js';
import {NfaWorkbench} from './NfaWorkbench';
import {RegexWorkbench} from './RegexWorkbench';
import {ContextWorkbench} from './ContextWorkbench';
import {ComputationWorkbench} from './ComputationWorkbench';
import {NeuralWorkbench} from './NeuralWorkbench';
import {FormalMethodsWorkbench} from './FormalMethodsWorkbench';
import type {NfaMachine} from './engine/nfa.js';
import {usePlayback,PlaybackControls,InputTape} from './Playback';
import './style.css';

const initial:Machine={alphabet:['0','1'],start:'q0',states:[{id:'q0',label:'q0',accepting:true,x:200,y:220},{id:'q1',label:'q1',accepting:false,x:490,y:220}],transitions:[{from:'q0',symbol:'0',to:'q0'},{from:'q0',symbol:'1',to:'q1'},{from:'q1',symbol:'0',to:'q1'},{from:'q1',symbol:'1',to:'q0'}]};
type History={past:Machine[];present:Machine;future:Machine[]};
type Drag={id:string;x:number;y:number;offsetX:number;offsetY:number;pointer:number};
const pos=(svg:SVGSVGElement,e:PointerEvent)=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const matrix=svg.getScreenCTM();return matrix?p.matrixTransform(matrix.inverse()):p;};
// The DFA editor can also start with a machine produced by subset construction.
function App({initialMachine=initial,onSwitch,onRegex,onContext,onCompute,onNeural,visible}:{initialMachine?:Machine;onNeural:()=>void;visible:boolean;onSwitch:()=>void;onRegex:()=>void;onContext:()=>void;onCompute:()=>void}){
 const [history,setHistory]=useState<History>({past:[],present:initialMachine,future:[]});
 const m=history.present;
 const [selected,setSelected]=useState(initialMachine.start);
 const [input,setInput]=useState('10110');
 const [step,setStep]=useState(0);
 const [started,setStarted]=useState(false);
 const [baseline,setBaseline]=useState<Machine|null>(null);
 const [notice,setNotice]=useState('Ready. Edit states or enter a string to simulate.');
 const [zoom,setZoom]=useState(1);
 const [light,setLight]=useState(false);
 const [drag,setDrag]=useState<Drag|null>(null);
 const svg=useRef<SVGSVGElement>(null);
 const upload=useRef<HTMLInputElement>(null);
 const errors=useMemo(()=>validate(m),[m]);
 const result=useMemo(()=>errors.length?null:run(m,input),[m,input,errors]);
 const player=usePlayback(result?.trace.length??0,step,setStep,visible);
 const active=started?result?.trace[Math.min(step,result.trace.length-1)]:undefined;
 const done=started&&result!==null&&step>=result.trace.length-1;
 const chosen=m.states.find(s=>s.id===selected);
 const shown=m.states.map(s=>s.id===drag?.id?{...s,x:drag.x,y:drag.y}:s);
 const width=Math.max(720,...shown.map(s=>s.x+100)),height=Math.max(460,...shown.map(s=>s.y+100));
 // All machine mutations invalidate the current simulation trace.
 const reset=()=>{player.pause();setStep(0);setStarted(false);};
 // Snapshot history makes undo and redo independent of the graph rendering.
 function apply(next:Machine){setHistory(h=>({past:[...h.past,h.present].slice(-100),present:next,future:[]}));reset();}
 function undo(){if(!history.past.length)return;setHistory(h=>({past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]}));reset();}
 function redo(){if(!history.future.length)return;setHistory(h=>({past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)}));reset();}
 function edit(id:string,patch:Partial<State>){apply({...m,states:m.states.map(s=>s.id===id?{...s,...patch}:s)});}
 function addState(){if(m.states.length>=100){setNotice('State limit: 100.');return;}let n=0;while(m.states.some(s=>s.id==='q'+n))n++;const id='q'+n;apply({...m,states:[...m.states,{id,label:id,accepting:false,x:115+155*(m.states.length%4),y:120+145*Math.floor(m.states.length/4)}],transitions:[...m.transitions,...m.alphabet.map(symbol=>({from:id,symbol,to:id}))]});setSelected(id);}
 function removeState(){if(!chosen||m.states.length===1||chosen.id===m.start){setNotice('Choose a different initial state before deleting this state.');return;}apply({...m,states:m.states.filter(s=>s.id!==chosen.id),transitions:m.transitions.filter(t=>t.from!==chosen.id).map(t=>t.to===chosen.id?{...t,to:m.start}:t)});setSelected(m.start);setNotice('Incoming transitions redirected to the initial state.');}
 function alphabet(value:string){const next=[...new Set(Array.from(value.replaceAll(/\s/g,'')))];if(next.length>32){setNotice('Alphabet limit: 32 symbols.');return;}apply({...m,alphabet:next,transitions:m.states.flatMap(s=>next.map(symbol=>m.transitions.find(t=>t.from===s.id&&t.symbol===symbol)??{from:s.id,symbol,to:s.id}))});}
 function target(from:string,symbol:string,to:string){apply({...m,transitions:m.transitions.map(t=>t.from===from&&t.symbol===symbol?{...t,to}:t)});}
 // Convert screen coordinates to SVG space to preserve dragging at any zoom.
 function startDrag(e:PointerEvent<SVGGElement>,s:State){if(e.button!==0||!svg.current)return;const p=pos(svg.current,e);e.currentTarget.setPointerCapture(e.pointerId);setSelected(s.id);setDrag({id:s.id,x:s.x,y:s.y,offsetX:s.x-p.x,offsetY:s.y-p.y,pointer:e.pointerId});}
 function moveDrag(e:PointerEvent<SVGGElement>){if(!drag||drag.pointer!==e.pointerId||!svg.current)return;const p=pos(svg.current,e);setDrag({...drag,x:Math.max(65,Math.min(width-50,p.x+drag.offsetX)),y:Math.max(75,Math.min(height-50,p.y+drag.offsetY))});}
 function finishDrag(e:PointerEvent<SVGGElement>){if(!drag||drag.pointer!==e.pointerId)return;const old=m.states.find(s=>s.id===drag.id);if(old&&(old.x!==drag.x||old.y!==drag.y))edit(drag.id,{x:drag.x,y:drag.y});setDrag(null);}
 function exportMachine(){const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,machine:m},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='automaton.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function importMachine(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>1_000_000)throw Error('File exceeds 1 MB.');const raw=JSON.parse(await f.text());if(raw.version!==1)throw Error('Expected version 1 machine.');const next=raw.machine as Machine;const problems=validate(next);if(problems.length)throw Error(problems.join('; '));if(next.states.length>100||next.alphabet.length>32)throw Error('Machine exceeds editor limits.');apply({...next,states:next.states.map((s,i)=>({...s,label:typeof s.label==='string'?s.label:s.id,x:Number.isFinite(s.x)?Math.max(65,Math.min(2000,s.x)):120+155*(i%4),y:Number.isFinite(s.y)?Math.max(75,Math.min(2000,s.y)):120+145*Math.floor(i/4)}))});setSelected(next.start);setNotice('Machine imported.');}catch(err){setNotice('Import failed: '+(err instanceof Error?err.message:String(err)));}}
 function minimizeMachine(){const next=minimize(m);apply(next);setSelected(next.start);setNotice('Minimized '+m.states.length+' states to '+next.states.length+'.');}
 function compare(){if(!baseline)return;const c=equivalent(m,baseline);setNotice(c.equivalent?'Equivalent languages.':'Not equivalent. Shortest witness: '+(c.witness===''?'ε':c.witness));}
 // Group parallel edges by endpoints so multiple input labels share one path.
 const groups=new Map<string,{from:string;to:string;symbols:string[]}>();
 for(const t of m.transitions){const k=JSON.stringify([t.from,t.to]);const g=groups.get(k)??{from:t.from,to:t.to,symbols:[]};g.symbols.push(t.symbol);groups.set(k,g);}
 return <div className={'app '+(light?'light':'')}>
 <header className="top"><div className="brand"><span className="mark">◈</span><div>Automata Studio<small>FORMAL COMPUTATION LAB</small></div></div><div className="top-actions"><button onClick={()=>upload.current?.click()}>Import</button><input ref={upload} type="file" accept=".json,application/json" hidden onChange={importMachine}/><button onClick={exportMachine}>Export JSON</button><button onClick={()=>setLight(v=>!v)}>{light?'Dark':'Light'} theme</button></div></header>
 <div className="workspace"><aside className="sidebar"><div className="section-label">WORKBENCH</div><div className="nav active-nav"><span>◉</span> Finite automata <b>DFA</b></div><button className="nav switch-nav" onClick={onSwitch}>◉ Nondeterministic <b>NFA</b></button><button className="nav switch-nav" onClick={onRegex}>◉ Regular languages <b>RE</b></button><button className="nav switch-nav" onClick={onContext}>◉ Context-free lab <b>CFG</b></button><button className="nav switch-nav" onClick={onCompute}>◉ Computation lab <b>TM</b></button><button className="nav switch-nav" onClick={onNeural}>Neural automata <b>ML</b></button><div className="side-bottom"><span className="dot"/> Browser preview · v0.6</div></aside>
 <main className="main"><div className="tabbar"><span className="tab">◉ &nbsp; Deterministic finite automaton</span><div className="top-actions"><button onClick={onSwitch}>NFA workbench</button><button onClick={onRegex}>Regex lab</button><button onClick={onContext}>CFG / PDA / Parsing</button><button onClick={onCompute}>TM / CA / CTL</button></div></div>
 <div className="toolbar"><button className="primary" onClick={addState}>+ State</button><button onClick={undo} disabled={!history.past.length}>Undo</button><button onClick={redo} disabled={!history.future.length}>Redo</button><span className="separator"/><button disabled={!!errors.length} onClick={minimizeMachine}>Minimize</button><button disabled={!!errors.length} onClick={()=>{setBaseline(structuredClone(m));setNotice('Comparison baseline saved.');}}>Save baseline</button><button disabled={!baseline||!!errors.length} onClick={compare}>Compare</button><div className="zoom"><button onClick={()=>setZoom(z=>Math.max(.5,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(z=>Math.min(2,z+.25))}>+</button></div></div>
 <div className="canvas"><svg ref={svg} viewBox={'0 0 '+width+' '+height} style={{width:zoom*100+'%',minWidth:zoom*width,height:'auto'}} aria-label="Interactive state transition diagram"><defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="var(--grid)"/></pattern><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--edge)"/></marker></defs><rect width={width} height={height} fill="url(#grid)"/>
 {[...groups.values()].map(g=>{const a=shown.find(s=>s.id===g.from)!,b=shown.find(s=>s.id===g.to)!;let d:string,lx:number,ly:number;if(a.id===b.id){d='M '+(a.x-19)+' '+(a.y-24)+' C '+(a.x-85)+' '+(a.y-112)+' '+(a.x+85)+' '+(a.y-112)+' '+(a.x+19)+' '+(a.y-24);lx=a.x;ly=a.y-94;}else{const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,bend=groups.has(JSON.stringify([g.to,g.from]))?55:0;const ax=a.x+ux*32,ay=a.y+uy*32,bx=b.x-ux*35,by=b.y-uy*35,cx=(ax+bx)/2-uy*bend,cy=(ay+by)/2+ux*bend;d='M '+ax+' '+ay+' Q '+cx+' '+cy+' '+bx+' '+by;lx=(ax+2*cx+bx)/4;ly=(ay+2*cy+by)/4-10;}const traversed=started&&step>0&&result?.trace[step-1]===g.from&&active===g.to&&g.symbols.includes(Array.from(input)[step-1]);return <g key={JSON.stringify([g.from,g.to])}><path d={d} className={'edge '+(traversed?'live-edge':'')} markerEnd="url(#arrow)"/><text className={'edge-label '+(traversed?'live-label':'')} x={lx} y={ly}>{g.symbols.join(', ')}</text>{traversed&&<circle key={step} r="5" className="transition-token"><animateMotion path={d} dur={Math.max(80,player.delay*.8)+'ms'} fill="freeze"/></circle>}</g>;})}
 {shown.map(s=><g key={s.id} transform={'translate('+s.x+' '+s.y+')'} className={'state '+(selected===s.id?'selected ':'')+(active===s.id?'current':'')} onPointerDown={e=>startDrag(e,s)} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={()=>setDrag(null)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(s.id);}}} tabIndex={0} role="button" aria-label={'Select state '+s.label}>{s.id===m.start&&<path d="M-68 0H-35" className="edge" markerEnd="url(#arrow)"/>}<circle r="32"/>{s.accepting&&<circle r="26" className="accept-ring"/>}<text textAnchor="middle" y="5">{s.label.slice(0,12)}</text></g>)}</svg></div>
 <section className="simulation"><div className="section-head"><h2>Simulation</h2><span className={'status '+(done&&result?.status==='accepted'?'ok':done?'warn':'')}>{done?result?.status:started?'Running':'Idle'}</span></div><div className="sim-controls"><label>Input string<input value={input} onChange={e=>{setInput(e.target.value);reset();}} placeholder="Empty = ε"/></label><button className="primary" disabled={!result} onClick={()=>{setStarted(true);setStep(0);player.play();}}>Run</button><button disabled={!result||done} onClick={()=>{setStarted(true);player.seek(step+1);}}>Step</button><button onClick={()=>{player.pause();setStarted(true);setStep((result?.trace.length??1)-1);}} disabled={!result}>Run instantly</button><button onClick={reset}>Reset</button></div><InputTape tokens={Array.from(input)} position={started?step:0}/>{started&&<PlaybackControls player={player} index={step} length={result?.trace.length??0} label="DFA"/>}<div className="trace">{result?.trace.map((id,i)=><span className={started&&i===step?'trace-current':''} key={i}>{i===0?'START':Array.from(input)[i-1]} → {id}</span>)}</div>{done&&result?.status==='invalid-input'&&<p className="muted">Symbol {result.symbol} at index {result.index} is outside the alphabet.</p>}</section>
 </main><aside className="inspector"><div className="section-head"><h2>Inspector</h2><span className="muted">DFA</span></div><div className="panel"><h3>Machine properties</h3><label>Alphabet<input value={m.alphabet.join(' ')} onChange={e=>alphabet(e.target.value)}/></label><label>Initial state<select value={m.start} onChange={e=>apply({...m,start:e.target.value})}>{m.states.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><div className="stats"><span>States<b>{m.states.length}</b></span><span>Reachable<b>{errors.length?'—':reachable(m).length}</b></span></div></div><div className="panel"><h3>Selected state</h3><label>State<select value={chosen?.id??''} onChange={e=>setSelected(e.target.value)}><option value="" disabled>Choose state</option>{m.states.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>{chosen&&<><label>Label<input value={chosen.label} maxLength={20} onChange={e=>edit(chosen.id,{label:e.target.value})}/></label><label className="check"><input type="checkbox" checked={chosen.accepting} onChange={e=>edit(chosen.id,{accepting:e.target.checked})}/>Accepting state</label><button className="danger" onClick={removeState} disabled={chosen.id===m.start}>Delete state</button></>}</div><div className="panel"><h3>Transition table</h3><div className="table-wrap"><table><thead><tr><th>State</th>{m.alphabet.map(a=><th key={a}>{a}</th>)}</tr></thead><tbody>{m.states.map(s=><tr key={s.id}><th>{s.id}</th>{m.alphabet.map(a=><td key={a}><select aria-label={s.id+' on '+a} value={m.transitions.find(t=>t.from===s.id&&t.symbol===a)?.to??''} onChange={e=>target(s.id,a,e.target.value)}>{m.states.map(q=><option key={q.id} value={q.id}>{q.id}</option>)}</select></td>)}</tr>)}</tbody></table></div></div></aside></div>
 <footer role="status"><span className={errors.length?'warn':'ok'}>{errors.length?'Invalid machine':'● Valid DFA'}</span><span>{errors.length?errors.join(' · '):notice}</span><span>Σ = {'{'+m.alphabet.join(', ')+'}'}</span></footer>
 </div>;
}
// Keep both editors mounted while navigating. Only explicit conversion replaces
// the DFA workspace; its existing machine is not silently overwritten.
function Studio(){
 const [mode,setMode]=useState<'dfa'|'nfa'|'regex'|'context'|'compute'|'neural'|'formal'>('dfa');
 const [dfa,setDfa]=useState<Machine>(initial);
 const [revision,setRevision]=useState(0);
 const [nfa,setNfa]=useState<NfaMachine|undefined>(undefined);
 const [nfaRevision,setNfaRevision]=useState(0);
 function openConverted(machine:Machine){
  if(!window.confirm('Replace the current DFA workspace with the converted machine? Export your existing DFA first if needed.'))return;
  setDfa(machine);setRevision(v=>v+1);setMode('dfa');
 }
 // Conversion is an explicit, confirmed replacement; tab navigation preserves edits.
 function openNfa(machine:NfaMachine){
  if(!window.confirm('Replace the current NFA workspace? Export your existing NFA first if needed.'))return;
  setNfa(machine);setNfaRevision(v=>v+1);setMode('nfa');
 }
 return <><nav className="global-tools" aria-label="Research and documentation"><button onClick={()=>setMode('formal')}>Formal methods laboratory</button><button onClick={()=>setMode('neural')}>Neural automata laboratory</button><a href="/manual/index.html" target="_blank" rel="noreferrer">Technical textbook</a></nav><div hidden={mode!=='dfa'}><App key={revision} visible={mode==='dfa'} onNeural={()=>setMode('neural')} initialMachine={dfa} onSwitch={()=>setMode('nfa')} onRegex={()=>setMode('regex')} onContext={()=>setMode('context')} onCompute={()=>setMode('compute')}/></div><div hidden={mode!=='nfa'}><NfaWorkbench visible={mode==='nfa'} onNeural={()=>setMode('neural')} key={nfaRevision} initialMachine={nfa} onSwitch={()=>setMode('dfa')} onRegex={()=>setMode('regex')} onContext={()=>setMode('context')} onCompute={()=>setMode('compute')} onConvert={openConverted}/></div><div hidden={mode!=='regex'}><RegexWorkbench visible={mode==='regex'} onNeural={()=>setMode('neural')} onDfa={()=>setMode('dfa')} onNfa={()=>setMode('nfa')} openDfa={openConverted} openNfa={openNfa} onContext={()=>setMode('context')} onCompute={()=>setMode('compute')}/></div><div hidden={mode!=='context'}><ContextWorkbench visible={mode==='context'} onNeural={()=>setMode('neural')} onDfa={()=>setMode('dfa')} onNfa={()=>setMode('nfa')} onRegex={()=>setMode('regex')} onCompute={()=>setMode('compute')}/></div><div hidden={mode!=='compute'}><ComputationWorkbench visible={mode==='compute'} onNeural={()=>setMode('neural')} onDfa={()=>setMode('dfa')} onNfa={()=>setMode('nfa')} onRegex={()=>setMode('regex')} onContext={()=>setMode('context')}/></div><div hidden={mode!=='neural'}><NeuralWorkbench onBack={()=>setMode('dfa')} openDfa={openConverted}/></div><div hidden={mode!=='formal'}><FormalMethodsWorkbench onBack={()=>setMode('dfa')} visible={mode==='formal'}/></div></>;
}
const root=document.getElementById('root');if(!root)throw Error('Missing application root');createRoot(root).render(<Studio/>);
