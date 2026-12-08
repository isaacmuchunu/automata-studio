// Build an offline textbook from the canonical Markdown chapters. KaTeX
// renders at build time; readers need neither JavaScript nor a CDN.
import {mkdirSync,readdirSync,readFileSync,writeFileSync,copyFileSync,cpSync} from 'node:fs';
import {join,posix} from 'node:path';
import MarkdownIt from 'markdown-it';
import texmath from 'markdown-it-texmath';
import katex from 'katex';

const root='docs',out='public/manual';
mkdirSync(out,{recursive:true});
const order=['README.md','introduction-to-automata.md','finite-automata.md','regular-languages.md','context-free.md','turing-machines.md','cellular-automata.md','formal-verification.md','neural-automata.md','native-engine.md','desktop.md','browser-testing.md','mathematical-logic.md','linear-temporal-logic.md','fairness-and-liveness.md','symbolic-model-checking.md','sat-and-smt-solving.md','termination-analysis.md','mechanized-correctness.md','architecture.md','roadmap.md','verification-plan.md'];
const actual=readdirSync(root).filter(name=>name.endsWith('.md'));
const files=order.filter(name=>actual.includes(name));
if(actual.some(name=>!files.includes(name)))throw Error('Add every Markdown chapter to the textbook order.');
const title=name=>readFileSync(join(root,name),'utf8').split('\n').find(x=>x.startsWith('# '))?.slice(2)??name;
const url=name=>name==='README.md'?'index.html':name.replace(/\.md$/,'.html');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The repository viewer accepts a narrower macro set than standalone KaTeX.
// Keep the book portable and compare source expressions with rendered output.
const portableMacros=new Set('Gamma Leftrightarrow Rightarrow Sigma alpha beta bigcup bigl bigr bmod bullet cap cdots cup delta ell epsilon equiv exists exp forall frac gamma geq iff in ldots left leq lfloor log longrightarrow mathbb mathbf mathbin mathrm max mid min models mu ne neg nu omega oplus partial pmod qquad right rfloor sigma sim substack subseteq sum times to varepsilon varnothing varphi widehat'.split(' '));
function auditMath(source,file){
 // Fenced examples and inline code are literal, not mathematical prose.
 const prose=source.replace(/^(?:\x60{3,}|~{3,})[^\n]*\n[\s\S]*?^(?:\x60{3,}|~{3,})[ \t]*$/gm,'').replace(/\x60+([^\n]*?)\x60+/g,'');
 const expressions=[];
 const clean=prose.replace(/\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g,(_,block,inline)=>{
  const tex=block??inline;
  for(const match of tex.matchAll(/\\([a-zA-Z]+)/g)){
   if(!portableMacros.has(match[1]))throw Error(file+': unreviewed or nonportable LaTeX macro '+match[0]);
  }
  if(/\\[_{}]/.test(tex.replace(/\\[{}]/g,'')))throw Error(file+': unexpected escaped subscript; use _ for indices');
  // Standalone strict rendering independently validates the source before
  // Markdown parsing can hide a malformed expression.
  katex.renderToString(tex.trim(),{displayMode:block!==undefined,throwOnError:true,trust:false,strict:'error'});
  expressions.push(tex);
  return '';
 });
 if(/(?<!\\)\$/.test(clean))throw Error(file+': unmatched or malformed math delimiter');
 return expressions.length;
}
let mathCount=0,mathErrors=[];
// Some math plugins catch parse errors internally. Record them at the renderer
// boundary as well, so a malformed equation fails the publication build.
const mathEngine={renderToString(tex,options){try{const html=katex.renderToString(tex,{...options,throwOnError:true,trust:false,strict:'error'});mathCount++;return html;}catch(e){mathErrors.push(String(e));throw e;}}};
const md=new MarkdownIt({html:false,linkify:true,typographer:true}).use(texmath,{engine:mathEngine,delimiters:'dollars',katexOptions:{throwOnError:true,trust:false,strict:'error'}});
const original=md.renderer.rules.link_open??((tokens,i,options,env,self)=>self.renderToken(tokens,i,options));
md.renderer.rules.link_open=(tokens,i,options,env,self)=>{
 const a=tokens[i],href=a.attrGet('href')??'';
 if(href.startsWith('../'))a.attrSet('href','https://github.com/isaacmuchunu/automata-studio/blob/main/'+posix.normalize(href.slice(3)));
 else if(!/^(?:[a-z]+:|#|\/)/i.test(href)){
  const [path,fragment]=href.split('#');if(path.endsWith('.md')){
   if(!files.includes(path))throw Error('Unknown local chapter '+path+' in '+env.file);
   a.attrSet('href',url(path)+(fragment?'#'+fragment:''));
  }
 }
 return original(tokens,i,options,env,self);
};
md.core.ruler.push('chapter_anchors',state=>{
 const seen=new Map();for(let i=0;i<state.tokens.length;i++)if(state.tokens[i].type==='heading_open'){
  const raw=state.tokens[i+1]?.content??'section',base=raw.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').trim().replace(/\s+/g,'-')||'section';
  const n=seen.get(base)??0;seen.set(base,n+1);state.tokens[i].attrSet('id',n?base+'-'+n:base);
 }
});
for(const [i,file] of files.entries()){
 mathCount=0;mathErrors=[];
 const source=readFileSync(join(root,file),'utf8');
 const expectedMath=auditMath(source,file);
 const body=md.render(source,{file});
 if(mathErrors.length)throw Error('Invalid KaTeX in '+file+': '+mathErrors.join('; '));
 if(mathCount!==expectedMath)throw Error(file+': expected '+expectedMath+' equations, rendered '+mathCount);
 console.log(file+': '+mathCount+' rendered equations');
 if(/class=["'][^"']*katex-error/.test(body)||/<eq[^>]*>[^<]*ParseError/.test(body))throw Error('Invalid KaTeX in '+file);
 const nav=files.map(f=>'<a '+(f===file?'aria-current="page" ':'')+'href="'+url(f)+'">'+esc(title(f))+'</a>').join('');
 const prev=i>0?'<a href="'+url(files[i-1])+'">← '+esc(title(files[i-1]))+'</a>':'';
 const next=i+1<files.length?'<a href="'+url(files[i+1])+'">'+esc(title(files[i+1]))+' →</a>':'';
 writeFileSync(join(out,url(file)),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title(file))+' | Automata Studio</title><link rel="stylesheet" href="katex.min.css"><link rel="stylesheet" href="book.css"></head><body><a class="skip" href="#chapter">Skip navigation</a><header><a href="index.html">Automata Studio · Textbook</a><a href="../index.html">Open laboratory</a></header><div class="layout"><nav aria-label="Chapters">'+nav+'</nav><main id="chapter"><article>'+body+'</article><footer>'+prev+next+'</footer></main></div></body></html>');
}
copyFileSync('node_modules/katex/dist/katex.min.css',join(out,'katex.min.css'));
cpSync('node_modules/katex/dist/fonts',join(out,'fonts'),{recursive:true});
copyFileSync('assets/book.css',join(out,'book.css'));
console.log('Rendered '+files.length+' Markdown chapters with local KaTeX assets.');
