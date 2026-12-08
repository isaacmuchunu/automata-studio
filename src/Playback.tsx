import {useEffect,useState} from 'react';

// Playback advances immutable engine traces. It cannot change an algorithm's
// result. One cancellable timeout per frame prevents stale intervals after edits.
export function usePlayback(length:number,index:number,setIndex:(i:number)=>void,enabled=true){
 const [playing,setPlaying]=useState(false);
 const [delay,setDelay]=useState(500);
 const last=Math.max(0,length-1);
 useEffect(()=>{
  if(!enabled||length<2||index>=last){if(playing)setPlaying(false);return;}
  if(!playing)return;
  const timer=window.setTimeout(()=>setIndex(Math.min(last,index+1)),delay);
  return ()=>window.clearTimeout(timer);
 },[playing,enabled,length,index,last,delay,setIndex]);
 function play(){if(!enabled||!length)return;if(index<0||index>=last)setIndex(0);setPlaying(length>1);}
 function pause(){setPlaying(false);}
 function seek(i:number){pause();setIndex(Math.max(0,Math.min(last,i)));}
 return {playing,delay,setDelay,play,pause,seek,last};
}
export function PlaybackControls({player,index,length,label='Execution'}:{player:ReturnType<typeof usePlayback>;index:number;length:number;label?:string}){
 const {playing,delay,setDelay,play,pause,seek,last}=player;
 return <div className="playback" aria-label={label+' playback'}>
  <div className="playback-buttons">
   <button disabled={!length} onClick={()=>seek(0)} aria-label={label+' first frame'}>⏮ First</button>
   <button disabled={!length||index<=0} onClick={()=>seek(index-1)} aria-label={label+' previous frame'}>‹ Previous</button>
   <button className="primary" disabled={!length} onClick={playing?pause:play} aria-label={label+(playing?' pause':' play')}>{playing?'Ⅱ Pause':'▶ Play'}</button>
   <button disabled={!length||index>=last} onClick={()=>seek(index+1)} aria-label={label+' next frame'}>Next ›</button>
   <button disabled={!length} onClick={()=>seek(last)} aria-label={label+' last frame'}>Last ⏭</button>
   <label className="playback-speed">Speed<select value={delay} onChange={e=>setDelay(Number(e.target.value))}><option value="1200">0.4×</option><option value="500">1×</option><option value="250">2×</option><option value="100">5×</option></select></label>
  </div>
  <div className="playback-position"><input aria-label={label+' frame'} type="range" min={0} max={last} value={Math.max(0,index)} disabled={!length} onChange={e=>seek(Number(e.target.value))}/><output>{length?Math.max(0,index)+1:0} / {length}</output></div>
 </div>;
}
// Keep the current symbol distinct from the already consumed prefix.
export function InputTape({tokens,position}:{tokens:string[];position:number}){
 const start=Math.max(0,position-12),end=Math.min(tokens.length,start+32);
 return <div className="input-tape" aria-label="Input tape">{start>0&&<span>…</span>}{tokens.slice(start,end).map((token,j)=>{const i=start+j;return <span key={i} className={'input-cell '+(i<position?'consumed':i===position?'next-symbol':'')}><small>{i}</small><b>{token}</b></span>;})}{end<tokens.length&&<span>…</span>}{!tokens.length&&<span className="input-cell">ε</span>}<span className="tape-progress">{Math.min(position,tokens.length)} / {tokens.length} consumed</span></div>;
}
