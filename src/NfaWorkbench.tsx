import {usePlayback,PlaybackControls,InputTape} from './Playback';
import {useMemo,useRef,useState} from 'react';
import type {PointerEvent,ChangeEvent} from 'react';
import type {Machine,State} from './engine/dfa.js';
import type {NfaMachine,NfaTransition} from './engine/nfa.js';
import {validateNfa,runNfa,epsilonClosure,determinize} from './engine/nfa.js';

// Example: accepts binary strings ending in 01, using a nondeterministic guess.
const example:NfaMachine={
 alphabet:['0','1'],start:'q0',
 states:[
  {id:'q0',label:'q0',accepting:false,x:140,y:220},
  {id:'q1',label:'q1',accepting:false,x:345,y:220},
  {id:'q2',label:'q2',accepting:false,x:550,y:220},
  {id:'q3',label:'q3',accepting:true,x:550,y:385}
 ],
 transitions:[
  {from:'q0',symbol:'0',to:'q0'},{from:'q0',symbol:'1',to:'q0'},
  {from:'q0',symbol:'0',to:'q1'},{from:'q1',symbol:'1',to:'q2'},
  {from:'q2',symbol:null,to:'q3'}
 ]
};
const display=(s:string|null)=>s===null?'ε':s==='ε'?'“ε”':s;
type History={past:NfaMachine[];present:NfaMachine;future:NfaMachine[]};
type Drag={id:string;pointer:number;dx:number;dy:number;x:number;y:number};
type Props={visible:boolean;onNeural:()=>void;initialMachine?:NfaMachine;onSwitch:()=>void;onRegex:()=>void;onContext:()=>void;onCompute:()=>void;onConvert:(machine:Machine)=>void};

export function NfaWorkbench({initialMachine=example,onSwitch,onRegex,onContext,onCompute,onConvert,visible,onNeural}:Props){
 const [history,setHistory]=useState<History>({past:[],present:initialMachine,future:[]});
 const m=history.present;
 const [selected,setSelected]=useState(m.start);
 const [input,setInput]=useState('1101');
 const [step,setStep]=useState(-1);
 const [notice,setNotice]=useState('Explore nondeterministic branches and zero-input epsilon transitions.');
 const [light,setLight]=useState(false);
 const [zoom,setZoom]=useState(1);
 const [drag,setDrag]=useState<Drag|null>(null);
 const [symbol,setSymbol]=useState<string|null>(null);
 const [destination,setDestination]=useState(m.start);
 const [mapping,setMapping]=useState<{id:string;members:string[]}[]>([]);
 const [converted,setConverted]=useState<Machine|null>(null);
 const svg=useRef<SVGSVGElement>(null);
 const file=useRef<HTMLInputElement>(null);
 const errors=useMemo(()=>validateNfa(m),[m]);
 const result=useMemo(()=>errors.length?null:runNfa(m,input),[m,input,errors]);
 const player=usePlayback(result?.trace.length??0,step,setStep,visible);
 const active=new Set(step<0?[]:result?.trace[Math.min(step,result.trace.length-1)]??[]);
 const done=step>=0&&result!==null&&step>=result.trace.length-1;
 const chosen=m.states.find(s=>s.id===selected);
 const nodes=m.states.map(s=>drag?.id===s.id?{...s,x:drag.x,y:drag.y}:s);
 const width=Math.max(720,...nodes.map(s=>s.x+100)),height=Math.max(490,...nodes.map(s=>s.y+100));
 const symbols=[null,...m.alphabet];
 const clearDerived=()=>{player.pause();setStep(-1);setMapping([]);setConverted(null);};
 // Each edit is a snapshot; movement is committed only when a drag ends.
 function apply(next:NfaMachine){setHistory(h=>({past:[...h.past,h.present].slice(-100),present:next,future:[]}));clearDerived();}
 function undo(){if(!history.past.length)return;setHistory(h=>({past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]}));clearDerived();}
 function redo(){if(!history.future.length)return;setHistory(h=>({past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)}));clearDerived();}
 function edit(id:string,patch:Partial<State>){apply({...m,states:m.states.map(s=>s.id===id?{...s,...patch}:s)});}
 function addState(){if(m.states.length>=100){setNotice('Editor limit: 100 states.');return;}let n=0;while(m.states.some(s=>s.id==='q'+n))n++;const id='q'+n;apply({...m,states:[...m.states,{id,label:id,accepting:false,x:120+155*(m.states.length%4),y:120+145*Math.floor(m.states.length/4)}]});setSelected(id);}
 function removeState(){if(!chosen||chosen.id===m.start)return;apply({...m,states:m.states.filter(s=>s.id!==chosen.id),transitions:m.transitions.filter(t=>t.from!==chosen.id&&t.to!==chosen.id)});setSelected(m.start);setDestination(m.start);}
 function editAlphabet(value:string){const a=[...new Set(Array.from(value.replace(/\s/g,'')))];if(a.length>32){setNotice('Alphabet limit: 32 symbols.');return;}apply({...m,alphabet:a,transitions:m.transitions.filter(t=>t.symbol===null||a.includes(t.symbol))});if(symbol!==null&&!a.includes(symbol))setSymbol(null);}
 // NFA transitions are a relation: multiple destinations are legal, duplicates are not.
 function addEdge(){if(!chosen||!m.states.some(s=>s.id===destination)||(symbol!==null&&!m.alphabet.includes(symbol)))return;const t={from:chosen.id,symbol,to:destination};if(m.transitions.some(e=>e.from===t.from&&e.symbol===t.symbol&&e.to===t.to)){setNotice('Transition already exists.');return;}apply({...m,transitions:[...m.transitions,t]});setNotice('Transition added.');}
 function removeEdge(t:NfaTransition){apply({...m,transitions:m.transitions.filter(e=>e.from!==t.from||e.symbol!==t.symbol||e.to!==t.to)});}
 function coords(e:PointerEvent){const el=svg.current;if(!el)return null;const ctm=el.getScreenCTM();if(!ctm)return null;const p=el.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(ctm.inverse());}
 function beginDrag(e:PointerEvent<SVGGElement>,s:State){if(e.button!==0)return;const p=coords(e);if(!p)return;e.currentTarget.setPointerCapture(e.pointerId);setSelected(s.id);setDrag({id:s.id,pointer:e.pointerId,dx:s.x-p.x,dy:s.y-p.y,x:s.x,y:s.y});}
 function moveDrag(e:PointerEvent<SVGGElement>){if(!drag||drag.pointer!==e.pointerId)return;const p=coords(e);if(p)setDrag({...drag,x:Math.max(75,Math.min(width-50,p.x+drag.dx)),y:Math.max(105,Math.min(height-50,p.y+drag.dy))});}
 function endDrag(e:PointerEvent<SVGGElement>){if(!drag||drag.pointer!==e.pointerId)return;const old=m.states.find(s=>s.id===drag.id);if(old&&(old.x!==drag.x||old.y!==drag.y))edit(drag.id,{x:drag.x,y:drag.y});setDrag(null);}
 function exportJson(){const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,kind:'nfa',machine:m},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='nfa.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function importJson(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>1_000_000)throw Error('File exceeds 1 MB.');const raw=JSON.parse(await f.text());if(raw.version!==1||raw.kind!=='nfa')throw Error('Expected a version 1 NFA file.');const next=raw.machine as NfaMachine;const issues=validateNfa(next);if(issues.length)throw Error(issues.join('; '));if(next.states.length>100||next.alphabet.length>32)throw Error('Machine exceeds editor limits.');apply({...next,states:next.states.map((s,i)=>({...s,label:typeof s.label==='string'?s.label:s.id,x:Number.isFinite(s.x)?Math.max(75,Math.min(2000,s.x)):120+155*(i%4),y:Number.isFinite(s.y)?Math.max(105,Math.min(4000,s.y)):120+145*Math.floor(i/4)}))});setSelected(next.start);setDestination(next.start);setSymbol(null);setNotice('NFA imported.');}catch(err){setNotice('Import failed: '+(err instanceof Error?err.message:String(err)));}}
 function convert(){const d=determinize(m,100);if(d.status==='limit'){setMapping([]);setConverted(null);setNotice('Conversion stopped at 100 states. No partial DFA was produced.');return;}setMapping(d.subsets);setConverted(d.machine);setNotice('Constructed '+d.machine.states.length+' reachable DFA states.');}
 // Merge parallel labels and bend reverse edges in opposite directions.
 const groups=new Map<string,{from:string;to:string;symbols:(string|null)[]}>();
 for(const t of m.transitions){const k=JSON.stringify([t.from,t.to]);const g=groups.get(k)??{from:t.from,to:t.to,symbols:[]};g.symbols.push(t.symbol);groups.set(k,g);}
 return <div className={'app '+(light?'light':'')}>
 <header className="top"><div className="brand"><span className="mark">◈</span><div>Automata Studio<small>FORMAL COMPUTATION LAB</small></div></div><div className="top-actions"><button onClick={()=>file.current?.click()}>Import NFA</button><input ref={file} hidden type="file" accept=".json,application/json" onChange={importJson}/><button onClick={exportJson}>Export JSON</button><button onClick={()=>setLight(x=>!x)}>{light?'Dark':'Light'} theme</button></div></header>
 <div className="workspace"><aside className="sidebar"><div className="section-label">WORKBENCH</div><button className="nav switch-nav" onClick={onSwitch}>◉ Finite automata <b>DFA</b></button><div className="nav active-nav">◉ Nondeterministic <b>NFA</b></div><button className="nav switch-nav" onClick={onRegex}>◉ Regular languages <b>RE</b></button><button className="nav switch-nav" onClick={onContext}>◉ Context-free lab <b>CFG</b></button><button className="nav switch-nav" onClick={onCompute}>◉ Computation lab <b>TM</b></button><button className="nav switch-nav" onClick={onNeural}>Neural automata <b>ML</b></button><div className="side-bottom"><span className="dot"/> Browser preview · v0.5</div></aside>
 <main className="main"><div className="tabbar"><span className="tab">◉ &nbsp; NFA / ε-NFA</span><div className="top-actions"><button onClick={onSwitch}>DFA workbench</button><button onClick={onRegex}>Regex lab</button><button onClick={onContext}>CFG / PDA / Parsing</button><button onClick={onCompute}>TM / CA / CTL</button></div></div>
 <div className="toolbar"><button className="primary" onClick={addState}>+ State</button><button disabled={!history.past.length} onClick={undo}>Undo</button><button disabled={!history.future.length} onClick={redo}>Redo</button><span className="separator"/><button disabled={!!errors.length||!chosen} onClick={()=>chosen&&setNotice('ε-closure('+chosen.id+') = {'+epsilonClosure(m,[chosen.id]).join(', ')+'}')}>ε-closure</button><button disabled={!!errors.length} onClick={convert}>Convert to DFA</button><div className="zoom"><button onClick={()=>setZoom(z=>Math.max(.5,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(z=>Math.min(2,z+.25))}>+</button></div></div>
 <div className="canvas"><svg ref={svg} viewBox={'0 0 '+width+' '+height} style={{width:zoom*100+'%',minWidth:width*zoom,height:'auto'}} aria-label="NFA transition diagram"><defs><pattern id="nfa-grid" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="var(--grid)"/></pattern><marker id="nfa-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--edge)"/></marker></defs><rect width={width} height={height} fill="url(#nfa-grid)"/>
 {[...groups.values()].map(g=>{const a=nodes.find(s=>s.id===g.from)!,b=nodes.find(s=>s.id===g.to)!;let d:string,lx:number,ly:number;if(a.id===b.id){d='M '+(a.x-19)+' '+(a.y-24)+' C '+(a.x-85)+' '+(a.y-112)+' '+(a.x+85)+' '+(a.y-112)+' '+(a.x+19)+' '+(a.y-24);lx=a.x;ly=a.y-94;}else{const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,bend=groups.has(JSON.stringify([g.to,g.from]))?55:0;const ax=a.x+ux*32,ay=a.y+uy*32,bx=b.x-ux*35,by=b.y-uy*35,cx=(ax+bx)/2-uy*bend,cy=(ay+by)/2+ux*bend;d='M '+ax+' '+ay+' Q '+cx+' '+cy+' '+bx+' '+by;lx=(ax+2*cx+bx)/4;ly=(ay+2*cy+by)/4-10;}const moved=step>0&&result?.trace[step-1]?.includes(g.from)&&active.has(g.to)&&g.symbols.includes(Array.from(input)[step-1]);const closure=step>=0&&active.has(g.from)&&active.has(g.to)&&g.symbols.includes(null);return <g key={JSON.stringify([g.from,g.to])}><path className={'edge '+(g.symbols.every(s=>s===null)?'epsilon-edge ':'')+(moved?'live-edge':closure?'closure-edge':'')} d={d} markerEnd="url(#nfa-arrow)"/><text className={'edge-label '+(moved?'live-label':'')} x={lx} y={ly}>{g.symbols.map(display).join(', ')}</text>{moved&&<circle key={step} r="4" className="transition-token"><animateMotion path={d} dur={Math.max(80,player.delay*.8)+'ms'} fill="freeze"/></circle>}</g>;})}
 {nodes.map(s=><g key={s.id} transform={'translate('+s.x+' '+s.y+')'} className={'state '+(selected===s.id?'selected ':'')+(active.has(s.id)?'current':'')} onPointerDown={e=>beginDrag(e,s)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={()=>setDrag(null)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(s.id);}}} tabIndex={0} role="button" aria-label={'Select '+s.label}>{s.id===m.start&&<path d="M-68 0H-35" className="edge" markerEnd="url(#nfa-arrow)"/>}<circle r="32"/>{s.accepting&&<circle r="26" className="accept-ring"/>}<text textAnchor="middle" y="5">{s.label.slice(0,12)}</text></g>)}</svg></div>
 <section className="simulation"><div className="section-head"><h2>Nondeterministic simulation</h2><span className={'status '+(done&&result?.status==='accepted'?'ok':done?'warn':'')}>{done?result?.status:step<0?'Idle':'Running'}</span></div><div className="sim-controls"><label>Input string<input value={input} maxLength={4096} onChange={e=>{setInput(e.target.value);player.pause();setStep(-1);}} placeholder="Empty = ε"/></label><button className="primary" disabled={!result} onClick={()=>{setStep(0);player.play();}}>Run</button><button disabled={!result||done} onClick={()=>player.seek(step+1)}>Step</button><button disabled={!result} onClick={()=>player.seek((result?.trace.length??1)-1)}>Run instantly</button><button onClick={()=>{player.pause();setStep(-1);}}>Reset</button></div><InputTape tokens={Array.from(input)} position={Math.max(0,step)}/>{step>=0&&<PlaybackControls player={player} index={step} length={result?.trace.length??0} label="NFA"/>}<p className="muted">Highlighted states show the full epsilon-closed active set; highlighted symbol edges show possible moves, not a unique accepting path.</p>
 <p className="muted">Active states: {step<0?'—':active.size?'{'+[...active].join(', ')+'}':'∅'}</p><div className="trace">{result?.trace.map((states,i)=><span key={i} className={i===step?'trace-current':''}>{i===0?'ε-closure':display(Array.from(input)[i-1])} → {states.length?'{'+states.join(', ')+'}':'∅'}</span>)}</div>{done&&result?.status==='invalid-input'&&<p className="warn">Invalid symbol at index {result.index}: {result.symbol}</p>}</section>
 {mapping.length>0&&<section className="simulation"><div className="section-head"><h2>Subset construction</h2><button className="primary" disabled={!converted} onClick={()=>converted&&onConvert(converted)}>Open in DFA editor</button></div><div className="table-wrap"><table><thead><tr><th>DFA state</th><th>NFA subset</th><th>Accepting</th></tr></thead><tbody>{mapping.map(s=><tr key={s.id}><td>{s.id}</td><td>{s.members.length?'{'+s.members.join(', ')+'}':'∅'}</td><td>{converted?.states.find(q=>q.id===s.id)?.accepting?'Yes':'No'}</td></tr>)}</tbody></table></div></section>}</main>
 <aside className="inspector"><div className="section-head"><h2>Inspector</h2><span className="muted">ε-NFA</span></div><div className="panel"><h3>Machine properties</h3><label>Alphabet<input value={m.alphabet.join(' ')} onChange={e=>editAlphabet(e.target.value)}/></label><label>Initial state<select value={m.start} onChange={e=>apply({...m,start:e.target.value})}>{m.states.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><div className="stats"><span>States<b>{m.states.length}</b></span><span>Transitions<b>{m.transitions.length}</b></span></div></div>
 <div className="panel"><h3>Selected state</h3><label>State<select value={chosen?.id??''} onChange={e=>setSelected(e.target.value)}><option value="" disabled>Choose state</option>{m.states.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>{chosen&&<><label>Label<input value={chosen.label} maxLength={20} onChange={e=>edit(chosen.id,{label:e.target.value})}/></label><label className="check"><input type="checkbox" checked={chosen.accepting} onChange={e=>edit(chosen.id,{accepting:e.target.checked})}/>Accepting state</label><button className="danger" disabled={chosen.id===m.start} onClick={removeState}>Delete state</button></>}</div>
 <div className="panel"><h3>Transitions from {chosen?.id??'—'}</h3><label>Input symbol<select value={symbol===null?'epsilon':'symbol:'+symbol} onChange={e=>setSymbol(e.target.value==='epsilon'?null:e.target.value.slice(7))}>{symbols.map(s=><option key={s===null?'epsilon':'symbol:'+s} value={s===null?'epsilon':'symbol:'+s}>{display(s)}</option>)}</select></label><label>Destination<select value={destination} onChange={e=>setDestination(e.target.value)}>{m.states.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><button disabled={!chosen} className="primary" onClick={addEdge}>Add transition</button><div className="table-wrap"><table><thead><tr><th>Input</th><th>Target</th><th/></tr></thead><tbody>{m.transitions.filter(t=>t.from===chosen?.id).map(t=><tr key={JSON.stringify(t)}><td>{display(t.symbol)}</td><td>{t.to}</td><td><button aria-label={'Remove '+display(t.symbol)+' to '+t.to} onClick={()=>removeEdge(t)}>×</button></td></tr>)}</tbody></table></div></div>
 <div className="panel"><h3>Transition relation</h3><div className="table-wrap"><table><thead><tr><th>State</th>{symbols.map(s=><th key={JSON.stringify(s)}>{display(s)}</th>)}</tr></thead><tbody>{m.states.map(q=><tr key={q.id}><th>{q.id}</th>{symbols.map(s=>{const dest=m.transitions.filter(t=>t.from===q.id&&t.symbol===s).map(t=>t.to);return <td key={JSON.stringify(s)}>{dest.length?dest.join(', '):'∅'}</td>;})}</tr>)}</tbody></table></div></div></aside></div>
 <footer role="status"><span className={errors.length?'warn':'ok'}>{errors.length?'Invalid NFA':'● Valid NFA'}</span><span>{errors.length?errors.join(' · '):notice}</span><span>Σ = {'{'+m.alphabet.join(', ')+'}'}</span></footer></div>;
}
