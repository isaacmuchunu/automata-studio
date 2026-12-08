// Synchronous elementary and outer-totalistic cellular automata.
function cellularEngine(){
 const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 function validateRow(row){if(!Array.isArray(row)||!row.length||row.length>65536||row.some(x=>x!==0&&x!==1))throw RangeError("Expected a nonempty binary row of at most 65536 cells.");}
 function boundary(b){if(!["fixed","periodic"].includes(b))throw RangeError("Unknown boundary condition.");}
 // Wolfram indexing: neighborhood 111 maps to bit 7, 000 to bit 0.
 function elementaryStep(row,rule,b="fixed"){
  validateRow(row);boundary(b);if(!integer(rule,0,255))throw RangeError("Rule must be 0–255.");
  const n=row.length,get=i=>b==="periodic"?row[(i+n)%n]:row[i]??0;
  return row.map((_,i)=>(rule>>((get(i-1)<<2)|(get(i)<<1)|get(i+1)))&1);
 }
 function elementaryHistory(row,rule,steps=100,b="fixed"){
  validateRow(row);boundary(b);if(!integer(steps,0,10000)||(steps+1)*row.length>2000000)throw RangeError("Spacetime budget exceeded.");
  const rows=[[...row]];for(let i=0;i<steps;i++)rows.push(elementaryStep(rows.at(-1),rule,b));return rows;
 }
 function parseLifeRule(source){
  if(typeof source!=="string"||!/^B[0-8]*\/S[0-8]*$/.test(source))throw RangeError("Use outer-totalistic notation B3/S23.");
  const [b,s]=source.split("/").map(x=>Array.from(x.slice(1),Number));if(new Set(b).size!==b.length||new Set(s).size!==s.length)throw RangeError("Duplicate neighbor counts.");
  return {birth:b,survive:s};
 }
 function validateGrid(grid){
  if(!Array.isArray(grid)||!grid.length||!Array.isArray(grid[0])||!grid[0].length||grid.length*grid[0].length>65536||grid.some(r=>!Array.isArray(r)||r.length!==grid[0].length||r.some(x=>x!==0&&x!==1)))throw RangeError("Expected rectangular binary grid with at most 65536 cells.");
 }
 // Synchronous double buffering prevents in-place updates from introducing
 // direction-dependent dynamics. Periodic neighbors count offsets, even on
 // degenerate tori where multiple offsets map to the same cell.
 function lifeStep(grid,rule="B3/S23",b="fixed"){
  validateGrid(grid);boundary(b);const {birth,survive}=parseLifeRule(rule),B=new Set(birth),S=new Set(survive),h=grid.length,w=grid[0].length;
  const get=(y,x)=>b==="periodic"?grid[(y+h)%h][(x+w)%w]:grid[y]?.[x]??0;
  return grid.map((row,y)=>row.map((v,x)=>{let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)n+=get(y+dy,x+dx);return (v?S:B).has(n)?1:0;}));
 }
 function metrics(grid){
  validateGrid(grid);const count=grid.reduce((n,r)=>n+r.reduce((s,v)=>s+v,0),0),density=count/(grid.length*grid[0].length);
  const entropy=density===0||density===1?0:-density*Math.log2(density)-(1-density)*Math.log2(1-density);
  return {population:count,density,entropy};
 }
 // Exact whole-grid identity (not a hash) detects finite-state recurrence.
 // Period is for the selected finite boundary, not infinite-plane dynamics.
 function lifeHistory(grid,rule="B3/S23",steps=100,b="fixed"){
  validateGrid(grid);parseLifeRule(rule);boundary(b);
  if(!integer(steps,0,10000)||(steps+1)*grid.length*grid[0].length>2000000)throw RangeError("Spacetime budget exceeded.");
  const first=grid.map(r=>[...r]),frames=[first],stats=[metrics(first)],seen=new Map([[first.map(r=>r.join("")).join(""),0]]);let cycle=null;
  for(let i=1;i<=steps;i++){const next=lifeStep(frames.at(-1),rule,b),k=next.map(r=>r.join("")).join("");frames.push(next);stats.push(metrics(next));if(cycle===null&&seen.has(k))cycle={start:seen.get(k),period:i-seen.get(k)};if(!seen.has(k))seen.set(k,i);}
  return {frames,stats,cycle};
 }
 // Deterministic seeded generator for reproducible experiments.
 function randomGrid(width,height,seed=1,density=.25){
  if(!integer(width,1,256)||!integer(height,1,256)||!integer(seed,0,4294967295)||!Number.isFinite(density)||density<0||density>1)throw RangeError("Invalid random grid parameters.");
  let x=seed>>>0;return Array.from({length:height},()=>Array.from({length:width},()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296<density?1:0;}));
 }
 return {elementaryStep,elementaryHistory,parseLifeRule,lifeStep,lifeHistory,metrics,randomGrid};
}
export const {elementaryStep,elementaryHistory,parseLifeRule,lifeStep,lifeHistory,metrics,randomGrid}=cellularEngine();
