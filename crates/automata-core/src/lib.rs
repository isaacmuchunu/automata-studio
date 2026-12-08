//! Native finite-state and discrete-dynamics kernels. The browser engine
//! remains the reference for domains not yet ported. No filesystem or network IO.
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeSet, HashMap, HashSet, VecDeque};

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct State {
    pub id: String,
    pub label: String,
    pub accepting: bool,
    pub x: f64,
    pub y: f64,
}
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Edge {
    pub from: String,
    pub symbol: String,
    pub to: String,
}
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Machine {
    pub alphabet: Vec<String>,
    pub states: Vec<State>,
    pub start: String,
    pub transitions: Vec<Edge>,
}
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct NfaEdge {
    pub from: String,
    pub symbol: Option<String>,
    pub to: String,
}
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Nfa {
    pub alphabet: Vec<String>,
    pub states: Vec<State>,
    pub start: String,
    pub transitions: Vec<NfaEdge>,
}
fn alphabet(xs: &[String]) -> Result<(), String> {
    if xs.len() > 64 || xs.iter().any(|s| s.chars().count() != 1) ||
        xs.iter().collect::<HashSet<_>>().len() != xs.len() {
        return Err("Invalid alphabet or alphabet budget".into());
    }
    Ok(())
}
fn index(states: &[State], start: &str) -> Result<(HashMap<String, usize>, usize), String> {
    if states.is_empty() || states.len() > 1000 { return Err("Invalid state count".into()); }
    let ids: HashMap<_,_> = states.iter().enumerate().map(|(i,s)|(s.id.clone(),i)).collect();
    if ids.len()!=states.len() || states.iter().any(|s|s.id.is_empty()) { return Err("Invalid state IDs".into()); }
    let start=*ids.get(start).ok_or("Unknown initial state")?;
    Ok((ids,start))
}
/// Dense indexed DFA after validation. No unchecked indexing of user IDs.
struct Dfa<'a> { m: &'a Machine, start: usize, next: Vec<Vec<usize>>, symbols: HashMap<String,usize> }
impl<'a> Dfa<'a> {
    fn new(m: &'a Machine) -> Result<Self,String> {
        alphabet(&m.alphabet)?;
        let (ids,start)=index(&m.states,&m.start)?;
        let symbols:HashMap<_,_>=m.alphabet.iter().cloned().enumerate().map(|(i,s)|(s,i)).collect();
        let mut next=vec![vec![usize::MAX;m.alphabet.len()];m.states.len()];
        for e in &m.transitions {
            let p=*ids.get(&e.from).ok_or("Unknown source")?;
            let q=*ids.get(&e.to).ok_or("Unknown target")?;
            let a=*symbols.get(&e.symbol).ok_or("Unknown symbol")?;
            if next[p][a]!=usize::MAX { return Err("Duplicate transition".into()); }
            next[p][a]=q;
        }
        if next.iter().flatten().any(|x|*x==usize::MAX) {return Err("Incomplete DFA".into());}
        Ok(Self{m,start,next,symbols})
    }
    fn step(&self,q:Option<usize>,a:&str)->Option<usize>{
        Some(self.next[q?][*self.symbols.get(a)?])
    }
    fn final_state(&self,q:Option<usize>)->bool{q.is_some_and(|i|self.m.states[i].accepting)}
    fn reachable(&self)->Vec<usize>{
        let mut seen=HashSet::from([self.start]);let mut queue=vec![self.start];let mut i=0;
        while i<queue.len(){for &q in &self.next[queue[i]]{if seen.insert(q){queue.push(q);}}i+=1;}queue
    }
}
pub fn dfa_run(m:&Machine,word:&str)->Result<Value,String>{
    let d=Dfa::new(m)?;if word.chars().count()>100_000{return Err("Input budget exceeded".into());}
    let mut q=d.start;let mut trace=vec![m.states[q].id.clone()];
    for (i,c) in word.chars().enumerate(){let a=c.to_string();if let Some(n)=d.step(Some(q),&a){q=n;trace.push(m.states[q].id.clone());}else{return Ok(json!({"status":"invalid-input","trace":trace,"index":i,"symbol":a}));}}
    Ok(json!({"status":if d.final_state(Some(q)){"accepted"}else{"rejected"},"trace":trace}))
}
pub fn dfa_reachable(m:&Machine)->Result<Vec<String>,String>{
    let d=Dfa::new(m)?;Ok(d.reachable().iter().map(|&q|m.states[q].id.clone()).collect())
}
fn new_state(i:usize,accepting:bool,prefix:&str)->State{
    let id=format!("{prefix}{i}");State{id:id.clone(),label:id,accepting,x:120.0+155.0*(i%4) as f64,y:120.0+145.0*(i/4) as f64}
}
/// Monotone partition refinement: a block splits only when members disagree
/// on their successor-block vector. Stable reachable quotient is minimal.
pub fn dfa_minimize(m:&Machine)->Result<Machine,String>{
    let d=Dfa::new(m)?;let r=d.reachable();
    let mut blocks:Vec<Vec<usize>>=[false,true].iter().map(|&a|r.iter().copied().filter(|&q|m.states[q].accepting==a).collect::<Vec<_>>()).filter(|b|!b.is_empty()).collect();
    loop{
        let mut owner=vec![usize::MAX;m.states.len()];for (i,b) in blocks.iter().enumerate(){for &q in b{owner[q]=i;}}
        let mut refined=Vec::new();
        for b in &blocks{let mut groups:Vec<Vec<usize>>=Vec::new();let mut ids=HashMap::new();for &q in b{
            let sig:Vec<_>=d.next[q].iter().map(|&x|owner[x]).collect();
            let idx=*ids.entry(sig).or_insert_with(||{groups.push(Vec::new());groups.len()-1});groups[idx].push(q);
        }refined.extend(groups);}
        if refined.len()==blocks.len(){
            let states=blocks.iter().enumerate().map(|(i,b)|new_state(i,m.states[b[0]].accepting,"q")).collect();
            let mut transitions=Vec::new();for (i,b) in blocks.iter().enumerate(){for (a,symbol) in m.alphabet.iter().enumerate(){transitions.push(Edge{from:format!("q{i}"),symbol:symbol.clone(),to:format!("q{}",owner[d.next[b[0]][a]])});}}
            return Ok(Machine{alphabet:m.alphabet.clone(),states,start:format!("q{}",owner[d.start]),transitions});
        }blocks=refined;
    }
}
/// BFS over the lifted product, with None denoting the rejecting sink.
pub fn dfa_equivalent(a:&Machine,b:&Machine)->Result<Value,String>{
    let x=Dfa::new(a)?;let y=Dfa::new(b)?;let mut sigma=a.alphabet.clone();for s in &b.alphabet{if !sigma.contains(s){sigma.push(s.clone());}}
    let init=(Some(x.start),Some(y.start));let mut pairs=vec![init];let mut seen=HashSet::from([init]);let mut parents:Vec<Option<(usize,String)>>=vec![None];let mut i=0;
    while i<pairs.len(){let(p,q)=pairs[i];if x.final_state(p)!=y.final_state(q){
        let mut word=Vec::new();let mut j=i;while let Some((prev,s))=&parents[j]{word.push(s.clone());j=*prev;}word.reverse();return Ok(json!({"equivalent":false,"witness":word.concat()}));
    }
    for s in &sigma{let pair=(x.step(p,s),y.step(q,s));if seen.insert(pair){if pairs.len()>=100_000{return Err("Product search budget exceeded".into());}pairs.push(pair);parents.push(Some((i,s.clone())));}}i+=1;}
    Ok(json!({"equivalent":true,"witness":null}))
}
struct IndexedNfa<'a>{m:&'a Nfa,start:usize,edges:HashMap<(usize,Option<String>),Vec<usize>>,ids:HashMap<String,usize>}
impl<'a> IndexedNfa<'a>{
    fn new(m:&'a Nfa)->Result<Self,String>{
        alphabet(&m.alphabet)?;let(ids,start)=index(&m.states,&m.start)?;if m.transitions.len()>100_000{return Err("Transition budget exceeded".into());}
        let mut edges:HashMap<_,Vec<usize>>=HashMap::new();for t in &m.transitions{
            let p=*ids.get(&t.from).ok_or("Unknown source")?;let q=*ids.get(&t.to).ok_or("Unknown target")?;
            if t.symbol.as_ref().is_some_and(|s|!m.alphabet.contains(s)){return Err("Unknown symbol".into());}
            let row=edges.entry((p,t.symbol.clone())).or_default();if row.contains(&q){return Err("Duplicate edge".into());}row.push(q);
        }Ok(Self{m,start,edges,ids})
    }
    /// The visited set makes epsilon cycles harmless.
    fn close(&self,seeds:impl IntoIterator<Item=usize>)->Vec<usize>{
        let mut seen:BTreeSet<usize>=seeds.into_iter().collect();let mut queue:VecDeque<_>=seen.iter().copied().collect();
        while let Some(p)=queue.pop_front(){if let Some(ns)=self.edges.get(&(p,None)){for &q in ns{if seen.insert(q){queue.push_back(q);}}}}
        seen.into_iter().collect()
    }
    fn advance(&self,set:&[usize],a:&str)->Vec<usize>{
        self.close(set.iter().flat_map(|&p|self.edges.get(&(p,Some(a.to_string()))).into_iter().flatten().copied()))
    }
    fn names(&self,qs:&[usize])->Vec<String>{let mut xs:Vec<_>=qs.iter().map(|&q|self.m.states[q].id.clone()).collect();xs.sort();xs}
}
pub fn nfa_run(m:&Nfa,word:&str)->Result<Value,String>{
    let n=IndexedNfa::new(m)?;if word.chars().count()>4096{return Err("Input budget exceeded".into());}
    let mut active=n.close([n.start]);let mut trace=vec![n.names(&active)];
    for(i,c)in word.chars().enumerate(){let a=c.to_string();if !m.alphabet.contains(&a){return Ok(json!({"status":"invalid-input","trace":trace,"index":i,"symbol":a}));}active=n.advance(&active,&a);trace.push(n.names(&active));}
    Ok(json!({"status":if active.iter().any(|&q|m.states[q].accepting){"accepted"}else{"rejected"},"trace":trace}))
}
pub fn nfa_closure(m:&Nfa,seeds:&[String])->Result<Vec<String>,String>{
    let n=IndexedNfa::new(m)?;let qs=seeds.iter().map(|s|n.ids.get(s).copied().ok_or("Unknown seed")).collect::<Result<Vec<_>,_>>()?;Ok(n.names(&n.close(qs)))
}
pub fn nfa_determinize(m:&Nfa,limit:usize)->Result<Value,String>{
    let n=IndexedNfa::new(m)?;if !(1..=1000).contains(&limit){return Err("Invalid subset budget".into());}
    let first=n.close([n.start]);let mut sets=vec![first.clone()];let mut ids=HashMap::from([(first,0usize)]);let mut transitions=Vec::new();let mut i=0;
    while i<sets.len(){for a in &m.alphabet{let subset=n.advance(&sets[i],a);let j=if let Some(&j)=ids.get(&subset){j}else{if sets.len()>=limit{return Ok(json!({"status":"limit","limit":limit,"discovered":sets.len()}));}let j=sets.len();ids.insert(subset.clone(),j);sets.push(subset);j};transitions.push(Edge{from:format!("D{i}"),symbol:a.clone(),to:format!("D{j}")});}i+=1;}
    let states=sets.iter().enumerate().map(|(i,s)|new_state(i,s.iter().any(|&q|m.states[q].accepting),"D")).collect();
    let subsets:Vec<_>=sets.iter().enumerate().map(|(i,s)|json!({"id":format!("D{i}"),"members":n.names(s)})).collect();
    Ok(json!({"status":"ok","machine":Machine{alphabet:m.alphabet.clone(),states,start:"D0".into(),transitions},"subsets":subsets}))
}
pub fn elementary(row:&[u8],rule:u8,periodic:bool)->Result<Vec<u8>,String>{
    if row.is_empty()||row.len()>65536||row.iter().any(|&x|x>1){return Err("Invalid binary row".into());}
    let n=row.len();Ok((0..n).map(|i|{let l=if i>0{row[i-1]}else if periodic{row[n-1]}else{0};let r=if i+1<n{row[i+1]}else if periodic{row[0]}else{0};(rule>>((l<<2)|(row[i]<<1)|r))&1}).collect())
}
pub fn life(grid:&[Vec<u8>],rule:&str,periodic:bool)->Result<Vec<Vec<u8>>,String>{
    let h=grid.len();let w=grid.first().map_or(0,Vec::len);
    if h==0||w==0||h.checked_mul(w).is_none_or(|n|n>65536)||grid.iter().any(|r|r.len()!=w||r.iter().any(|&x|x>1)){return Err("Invalid binary grid".into());}
    let (b,s)=rule.split_once('/').ok_or("Invalid Life rule")?;
    fn counts(s:&str,prefix:char)->Result<HashSet<u8>,String>{
        let digits=s.strip_prefix(prefix).ok_or("Invalid rule prefix")?;let mut out=HashSet::new();for c in digits.chars(){let n=c.to_digit(10).filter(|&n|n<=8).ok_or("Invalid neighbor count")? as u8;if !out.insert(n){return Err("Duplicate neighbor count".into());}}Ok(out)
    }
    let b=counts(b,'B')?;let s=counts(s,'S')?;
    let mut next=vec![vec![0;w];h];for y in 0..h{for x in 0..w{let mut count=0u8;for dy in -1isize..=1{for dx in -1isize..=1{if dx==0&&dy==0{continue;}let yy=y as isize+dy;let xx=x as isize+dx;if periodic{count+=grid[yy.rem_euclid(h as isize) as usize][xx.rem_euclid(w as isize) as usize];}else if yy>=0&&xx>=0&&(yy as usize)<h&&(xx as usize)<w{count+=grid[yy as usize][xx as usize];}}}next[y][x]=u8::from(if grid[y][x]==0{b.contains(&count)}else{s.contains(&count)});}}
    Ok(next)
}
/// A closed command enum is the sole IPC/CLI surface; arbitrary code, paths,
/// shell commands and network destinations cannot be encoded as requests.
#[derive(Deserialize)]
#[serde(tag="op",rename_all="snake_case")]
pub enum Request {
    DfaRun{machine:Machine,word:String},
    DfaReachable{machine:Machine},
    DfaMinimize{machine:Machine},
    DfaEquivalent{left:Machine,right:Machine},
    NfaRun{machine:Nfa,word:String},
    NfaClosure{machine:Nfa,seeds:Vec<String>},
    NfaDeterminize{machine:Nfa,limit:usize},
    Elementary{row:Vec<u8>,rule:u8,periodic:bool},
    Life{grid:Vec<Vec<u8>>,rule:String,periodic:bool},
}
pub fn dispatch(req:Request)->Result<Value,String>{
    match req{
        Request::DfaRun{machine,word}=>dfa_run(&machine,&word),
        Request::DfaReachable{machine}=>Ok(json!(dfa_reachable(&machine)?)),
        Request::DfaMinimize{machine}=>Ok(json!(dfa_minimize(&machine)?)),
        Request::DfaEquivalent{left,right}=>dfa_equivalent(&left,&right),
        Request::NfaRun{machine,word}=>nfa_run(&machine,&word),
        Request::NfaClosure{machine,seeds}=>Ok(json!(nfa_closure(&machine,&seeds)?)),
        Request::NfaDeterminize{machine,limit}=>nfa_determinize(&machine,limit),
        Request::Elementary{row,rule,periodic}=>Ok(json!(elementary(&row,rule,periodic)?)),
        Request::Life{grid,rule,periodic}=>Ok(json!(life(&grid,&rule,periodic)?)),
    }
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn rule90(){assert_eq!(elementary(&[0,0,1,0,0],90,false).unwrap(),vec![0,1,0,1,0]);}
    #[test]fn still_life(){let g=vec![vec![0,0,0,0],vec![0,1,1,0],vec![0,1,1,0],vec![0,0,0,0]];assert_eq!(life(&g,"B3/S23",false).unwrap(),g);}
    #[test]fn invalid(){assert!(elementary(&[2],30,false).is_err());assert!(life(&[vec![0]],"B33/S23",false).is_err());}
}
