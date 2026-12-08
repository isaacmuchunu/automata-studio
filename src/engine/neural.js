import {validate,run,equivalent} from './dfa.js';

// All learners use the same exact teacher, but the neural learner receives
// finite labeled samples only. Equivalence queries are reserved for L* and evaluation.
function teacher(m){const errors=validate(m);if(errors.length)throw Error(errors.join('\n'));if(m.states.length>64||m.alphabet.length>8)throw RangeError('Teacher exceeds learner bounds.');return w=>run(m,w).status==='accepted';}
const key=JSON.stringify;
const state=(i,accepting)=>({id:'L'+i,label:'L'+i,accepting,x:120+155*(i%4),y:120+145*Math.floor(i/4)});
export function words(alphabet,min,max,limit=8192){
 if(!Number.isInteger(min)||!Number.isInteger(max)||min<0||max<min||max>24||!Number.isInteger(limit)||limit<1||limit>100000)throw RangeError('Invalid word bounds.');
 const result=[],queue=[''];for(let i=0;i<queue.length;i++){const w=queue[i],len=Array.from(w).length;if(len>=min){if(result.length>=limit)throw RangeError('Word enumeration budget exceeded.');result.push(w);}if(len<max)for(const a of alphabet){if(queue.length>=limit+Math.min(100000,limit))throw RangeError('Word enumeration budget exceeded.');queue.push(w+a);}}return result;
}
// Angluin L*: rows encode residual membership observations. Closure ensures
// every one-symbol successor has a representative; consistency makes the
// quotient transition function well-defined. Counterexamples add all prefixes.
export function learnExact(m,{maxQueries=20000,maxRounds=128,maxRows=512}={}){
 const oracle=teacher(m),S=[''],E=[''],cache=new Map(),history=[];let eq=0;
 if(![maxQueries,maxRounds,maxRows].every(n=>Number.isSafeInteger(n)&&n>0))throw RangeError('Invalid query bounds.');
 function ask(w){if(!cache.has(w)){if(cache.size>=maxQueries)throw RangeError('Membership query budget exceeded.');cache.set(w,oracle(w));}return cache.get(w);}
 const row=w=>key(E.map(e=>ask(w+e)));
 function addS(w){if(!S.includes(w)){if(S.length>=maxRows)throw RangeError('Prefix budget exceeded.');S.push(w);}}
 try{for(let round=0;round<maxRounds;round++){
  let changed=true;while(changed){changed=false;const rows=new Set(S.map(row));outer:for(const s of S)for(const a of m.alphabet)if(!rows.has(row(s+a))){addS(s+a);changed=true;break outer;}if(changed)continue;
   outer:for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++)if(row(S[i])===row(S[j]))for(const a of m.alphabet)if(row(S[i]+a)!==row(S[j]+a)){const e=E.find(e=>ask(S[i]+a+e)!==ask(S[j]+a+e));E.push(a+e);changed=true;break outer;}
  }
  const reps=new Map();for(const s of S){const r=row(s);if(!reps.has(r))reps.set(r,s);}
  const rs=[...reps.keys()],ids=new Map(rs.map((r,i)=>[r,'L'+i])),hyp={alphabet:[...m.alphabet],start:ids.get(row('')),states:rs.map((r,i)=>state(i,ask(reps.get(r)))),transitions:rs.flatMap(r=>m.alphabet.map(a=>({from:ids.get(r),symbol:a,to:ids.get(row(reps.get(r)+a))})))};
  const result=equivalent(m,hyp);eq++;history.push({states:hyp.states.length,prefixes:S.length,suffixes:E.length,queries:cache.size,witness:result.witness});
  if(result.equivalent)return {status:'exact',machine:hyp,history,queries:cache.size,equivalenceQueries:eq};
  let prefix='';addS(prefix);for(const a of result.witness){prefix+=a;addS(prefix);}
 }return {status:'limit',reason:'Equivalence round budget exceeded.',history,queries:cache.size,equivalenceQueries:eq};}
 catch(e){if(e instanceof RangeError)return {status:'limit',reason:e.message,history,queries:cache.size,equivalenceQueries:eq};throw e;}
}
const sigmoid=x=>1/(1+Math.exp(-x));
function softmax(xs){const max=Math.max(...xs),ys=xs.map(x=>Math.exp(x-max)),sum=ys.reduce((a,b)=>a+b,0);return ys.map(y=>y/sum);}
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};}
function probabilities(model){return {T:model.logits.map(rows=>rows.map(softmax)),f:model.final.map(sigmoid)};}
function forward(model,w,P=probabilities(model)){
 const k=model.final.length,ids=Array.from(w,a=>model.alphabet.indexOf(a));if(ids.some(i=>i<0))throw Error('Unknown input symbol.');
 const h=[Array.from({length:k},(_,i)=>i===0?1:0)];for(const a of ids){const prev=h.at(-1),next=Array(k).fill(0);for(let i=0;i<k;i++)for(let j=0;j<k;j++)next[j]+=prev[i]*P.T[a][i][j];h.push(next);}
 return {h,ids,p:h.at(-1).reduce((s,x,i)=>s+x*P.f[i],0)};
}
export const predict=(model,w)=>forward(model,w).p;
// Analytic reverse-mode differentiation: h' = h T_a, T_a row softmax.
// dL/dz_ij = T_ij (g_ij - sum_j T_ij g_ij). BCE uses an affine
// probability floor, so the derivative matches the numerical objective.
export function lossGradient(model,samples){
 if(!samples.length)throw Error('Empty training set.');
 const P=probabilities(model),k=model.final.length,G=model.logits.map(rows=>rows.map(r=>r.map(()=>0))),F=model.final.map(()=>0);let loss=0,correct=0;
 const eps=1e-8,scale=1-2*eps;
 for(const {word,label} of samples){
  const {h,ids,p}=forward(model,word,P),y=Number(label),q=eps+scale*p;
  loss-=y*Math.log(q)+(1-y)*Math.log1p(-q);correct+=Number((p>=.5)===Boolean(label));
  const d=scale*(q-y)/(q*(1-q)),last=h.at(-1);let adj=P.f.map(x=>d*x);
  for(let i=0;i<k;i++)F[i]+=d*last[i]*P.f[i]*(1-P.f[i]);
  for(let t=ids.length-1;t>=0;t--){const a=ids[t],prev=h[t],nextAdj=Array(k).fill(0);
   for(let i=0;i<k;i++){let mean=0;for(let j=0;j<k;j++)mean+=P.T[a][i][j]*adj[j];nextAdj[i]=mean;for(let j=0;j<k;j++)G[a][i][j]+=prev[i]*P.T[a][i][j]*(adj[j]-mean);}adj=nextAdj;
  }
 }
 const n=samples.length;return {loss:loss/n,accuracy:correct/n,logits:G.map(rows=>rows.map(r=>r.map(x=>x/n))),final:F.map(x=>x/n)};
}
export function extract(model){
 const P=probabilities(model),k=model.final.length;return {alphabet:[...model.alphabet],start:'L0',states:Array.from({length:k},(_,i)=>state(i,P.f[i]>=.5)),transitions:model.alphabet.flatMap((a,n)=>P.T[n].map((r,i)=>({from:'L'+i,symbol:a,to:'L'+r.indexOf(Math.max(...r))})))};
}
// Full-batch Adam, deterministic initialization and disjoint length splits.
// No exact teacher information participates in optimization beyond labels.
export function trainNeural(m,{states=3,epochs=150,seed=42,trainMax=4,testMax=7,rate=.05}={}){
 const oracle=teacher(m);if(!Number.isInteger(states)||states<2||states>12||!Number.isInteger(epochs)||epochs<1||epochs>500||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(trainMax)||!Number.isInteger(testMax)||trainMax<0||testMax<=trainMax||testMax>12||!Number.isFinite(rate)||rate<=0||rate>1)throw RangeError('Invalid training parameters.');
 const train=words(m.alphabet,0,trainMax,4096).map(word=>({word,label:oracle(word)})),test=words(m.alphabet,trainMax+1,testMax,8192).map(word=>({word,label:oracle(word)}));
 if(!test.length)throw RangeError('Empty held-out split.');
 if(epochs*train.reduce((n,s)=>n+Array.from(s.word).length+1,0)*states*states>30000000)throw RangeError('Training work budget exceeded.');
 const random=rng(seed),model={alphabet:[...m.alphabet],logits:m.alphabet.map(()=>Array.from({length:states},()=>Array.from({length:states},()=>random()*2-1))),final:Array.from({length:states},()=>random()*2-1)};
 const params=[...model.logits.flat(1),model.final],mom=params.map(r=>r.map(()=>0)),vel=params.map(r=>r.map(()=>0)),history=[];
 for(let t=1;t<=epochs;t++){const g=lossGradient(model,train),grad=[...g.logits.flat(1),g.final];if(!Number.isFinite(g.loss))throw Error('Non-finite objective.');for(let i=0;i<params.length;i++)for(let j=0;j<params[i].length;j++){const x=grad[i][j];mom[i][j]=.9*mom[i][j]+.1*x;vel[i][j]=.999*vel[i][j]+.001*x*x;params[i][j]-=rate*(mom[i][j]/(1-.9**t))/(Math.sqrt(vel[i][j]/(1-.999**t))+1e-8);}if(t===1||t%10===0||t===epochs)history.push({epoch:t,...((v)=>({loss:v.loss,accuracy:v.accuracy}))(lossGradient(model,train))});}
 const hard=extract(model),evaluate=s=>({count:s.length,neuralAccuracy:s.filter(x=>(predict(model,x.word)>=.5)===x.label).length/s.length,extractedAccuracy:s.filter(x=>(run(hard,x.word).status==='accepted')===x.label).length/s.length});
 return {model,machine:hard,history,train:evaluate(train),test:evaluate(test),equivalence:equivalent(m,hard)};
}
