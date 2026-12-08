import {validate} from './dfa.js';

// Formal regular expressions: syntax, denotation-preserving compilation and GNFA elimination.
function createRegexEngine(){
  const META=new Set(["(",")","|","*","+","?","\\","ε","∅"]);
  const EMPTY={kind:"empty",size:1,depth:1}, EPS={kind:"epsilon",size:1,depth:1};
  const literal=value=>({kind:"literal",value,size:1,depth:1});
  function fail(message,offset){const e=new SyntaxError(`${message} at code-point offset ${offset}`);e.offset=offset;throw e;}
  // Offsets are Unicode code-point offsets, not UTF-16 code units. Whitespace
  // is literal; escaping quotes exactly one code point, not a JS escape sequence.
  function tokenize(source){
    if(typeof source!=="string")throw new TypeError("Expression must be a string.");
    const chars=Array.from(source);
    if(chars.length>2048)throw new RangeError("Expression exceeds 2048 code points.");
    const tokens=[];
    for(let i=0;i<chars.length;i++){
      const c=chars[i];
      if(c==="\\"){const start=i;if(++i===chars.length)fail("Dangling escape",start);tokens.push({kind:"literal",value:chars[i],offset:start});}
      else tokens.push({kind:META.has(c)?c:"literal",value:c,offset:i});
    }
    tokens.push({kind:"eof",value:"",offset:chars.length});
    return tokens;
  }
  // Every constructed node carries expanded-tree size, not DAG allocation size:
  // this bounds serialization even when state elimination shares subexpressions.
  function node(kind,children,budget=8192){
    const size=1+children.reduce((n,c)=>n+c.size,0),depth=1+Math.max(0,...children.map(c=>c.depth));
    if(size>budget||depth>128)throw new RangeError("Regular expression complexity limit exceeded.");
    return {kind,children,size,depth};
  }
  // Simplifications are language identities, never heuristic rewrites.
  function alt(xs,budget){const flat=xs.flatMap(x=>x.kind==="union"?x.children:[x]).filter(x=>x.kind!=="empty");const seen=new Set(),unique=[];for(const x of flat){const k=print(x);if(!seen.has(k)){seen.add(k);unique.push(x);}}return unique.length===0?EMPTY:unique.length===1?unique[0]:node("union",unique,budget);}
  function cat(xs,budget){if(xs.some(x=>x.kind==="empty"))return EMPTY;const flat=xs.flatMap(x=>x.kind==="concat"?x.children:[x]).filter(x=>x.kind!=="epsilon");return flat.length===0?EPS:flat.length===1?flat[0]:node("concat",flat,budget);}
  function star(x,budget){return x.kind==="empty"||x.kind==="epsilon"?EPS:x.kind==="star"?x:node("star",[x],budget);}
  // Recursive descent follows the grammar's precedence. Empty alternatives
  // and empty groups are rejected; use explicit epsilon to avoid ambiguity.
  function parse(source){
    const tokens=tokenize(source);let i=0;
    const peek=()=>tokens[i],take=()=>tokens[i++];
    function atom(depth){
      if(depth>64)fail("Parenthesis depth exceeds 64",peek().offset);
      const t=take();
      if(t.kind==="literal")return literal(t.value);
      if(t.kind==="ε")return EPS;if(t.kind==="∅")return EMPTY;
      if(t.kind==="("){const x=union(depth+1);if(peek().kind!==")")fail("Expected closing parenthesis",peek().offset);take();return x;}
      fail("Expected literal, epsilon, empty language or group",t.offset);
    }
    function repeat(depth){
      let x=atom(depth);
      while(["*","+","?"].includes(peek().kind)){const k=take().kind;x=node(k==="*"?"star":k==="+"?"plus":"optional",[x]);}
      return x;
    }
    function concat(depth){
      const xs=[repeat(depth)];
      while(["literal","ε","∅","("].includes(peek().kind))xs.push(repeat(depth));
      return xs.length===1?xs[0]:node("concat",xs);
    }
    function union(depth){const xs=[concat(depth)];while(peek().kind==="|"){take();xs.push(concat(depth));}return xs.length===1?xs[0]:node("union",xs);}
    const ast=union(0);if(peek().kind!=="eof")fail("Unexpected token",peek().offset);return ast;
  }
  function print(ast,parent=0){
    const k=ast.kind,p=k==="union"?1:k==="concat"?2:["star","plus","optional"].includes(k)?3:4;
    let out;
    switch(k){
      case "empty":out="∅";break;case "epsilon":out="ε";break;
      case "literal":out=(META.has(ast.value)?"\\":"")+ast.value;break;
      case "union":out=ast.children.map(c=>print(c,p)).join("|");break;
      case "concat":out=ast.children.map(c=>print(c,p)).join("");break;
      case "star":case "plus":case "optional":out=print(ast.children[0],p)+(k==="star"?"*":k==="plus"?"+":"?");break;
      default:throw new TypeError("Unknown AST node: "+k);
    }
    return p<parent?"("+out+")":out;
  }
  // Thompson invariant: each fragment has one entry and one exit, neither
  // with external edges until composition. The sole accepting state is the root exit.
  function thompson(ast,maxStates=100){
    if(!Number.isSafeInteger(maxStates)||maxStates<2)throw new RangeError("maxStates must be an integer >= 2.");
    const states=[],transitions=[],alphabet=new Set(),steps=[];
    function alloc(){if(states.length>=maxStates)throw new RangeError("Thompson state limit exceeded.");const i=states.length,id="R"+i;states.push({id,label:id,accepting:false,x:120+155*(i%4),y:120+145*Math.floor(i/4)});return id;}
    const edge=(from,symbol,to)=>transitions.push({from,symbol,to});
    function build(x){
      const entry=alloc(),exit=alloc(),before=transitions.length;
      if(x.kind==="literal"){alphabet.add(x.value);edge(entry,x.value,exit);}
      else if(x.kind==="epsilon")edge(entry,null,exit);
      else if(x.kind==="empty"){/* No path exists from entry to exit. */}
      else if(x.kind==="concat"){let prev=entry;for(const c of x.children){const f=build(c);edge(prev,null,f.entry);prev=f.exit;}edge(prev,null,exit);}
      else if(x.kind==="union"){for(const c of x.children){const f=build(c);edge(entry,null,f.entry);edge(f.exit,null,exit);}}
      else if(["star","plus","optional"].includes(x.kind)){const f=build(x.children[0]);edge(entry,null,f.entry);edge(f.exit,null,exit);if(x.kind!=="plus")edge(entry,null,exit);if(x.kind!=="optional")edge(f.exit,null,f.entry);}
      else throw new TypeError("Unknown AST node: "+x.kind);
      steps.push({rule:x.kind,expression:print(x),entry,exit,states:states.length,edges:transitions.length,addedEdges:transitions.length-before});
      return {entry,exit};
    }
    const root=build(ast);states.find(s=>s.id===root.exit).accepting=true;
    return {machine:{states,alphabet:[...alphabet].sort(),start:root.entry,transitions},steps};
  }
  // GNFA elimination: R_ij <- R_ij | R_ik (R_kk)* R_kj. Fresh source/sink
  // remain until the end. Sparse adjacency avoids materializing zero entries.
  // A degree-product heuristic reduces expression blowup; it is not optimal.
  function eliminate(machine,validateDfa,{maxStates=32,maxNodes=4096}={}){
    const errors=validateDfa(machine);if(errors.length)throw Error(errors.join("\n"));
    if(!Number.isSafeInteger(maxStates)||maxStates<1||!Number.isSafeInteger(maxNodes)||maxNodes<1)throw new RangeError("Invalid elimination budget.");
    const ids=machine.states.map(s=>s.id),start=Symbol("start"),end=Symbol("end");
    if(ids.length>maxStates)return {status:"limit",reason:"DFA exceeds elimination state budget.",steps:[]};
    const matrix=new Map(),steps=[];
    const get=(a,b)=>matrix.get(a)?.get(b)??EMPTY;
    function put(a,b,x){if(x.kind==="empty"){matrix.get(a)?.delete(b);return;}if(!matrix.has(a))matrix.set(a,new Map());matrix.get(a).set(b,x);}
    const add=(a,b,x)=>put(a,b,alt([get(a,b),x],maxNodes));
    try{
      add(start,machine.start,EPS);for(const s of machine.states)if(s.accepting)add(s.id,end,EPS);
      for(const t of machine.transitions)add(t.from,t.to,literal(t.symbol));
      let remaining=[...ids];
      while(remaining.length){
        const nodes=[start,...remaining,end];
        const cost=k=>nodes.filter(a=>a!==k&&get(a,k).kind!=="empty").length*nodes.filter(b=>b!==k&&get(k,b).kind!=="empty").length;
        let k=remaining[0];for(const candidate of remaining)if(cost(candidate)<cost(k))k=candidate;
        const survivors=nodes.filter(x=>x!==k),loop=star(get(k,k),maxNodes);let updates=0;
        // Only entries into/out of k are read; those remain invariant during this pass.
        for(const a of survivors){const incoming=get(a,k);if(incoming.kind==="empty")continue;for(const b of survivors){const outgoing=get(k,b);if(outgoing.kind==="empty")continue;add(a,b,cat([incoming,loop,outgoing],maxNodes));updates++;}}
        matrix.delete(k);for(const row of matrix.values())row.delete(k);
        remaining=remaining.filter(x=>x!==k);steps.push({eliminated:k,updates,remaining:remaining.length});
      }
      const ast=get(start,end),expression=print(ast);
      if(ast.size>maxNodes||Array.from(expression).length>2048)return {status:"limit",reason:"Output exceeds expression parser budget.",steps};
      // Ensure the emitted syntax fits the same parser contract (e.g. depth).
      parse(expression);
      return {status:"ok",expression,ast,steps};
    }catch(e){if(e instanceof RangeError||e instanceof SyntaxError)return {status:"limit",reason:e.message,steps};throw e;}
  }
  return {tokenize,parse,print,thompson,eliminate};
}
const engine=createRegexEngine();
export const {tokenize,parse,print,thompson}=engine;
export const eliminate=(machine,options)=>engine.eliminate(machine,validate,options);
