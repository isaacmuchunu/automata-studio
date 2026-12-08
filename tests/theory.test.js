import {test} from 'node:test';
import assert from 'node:assert/strict';
import {solveDifference,checkCycle} from '../src/engine/theory.js';
test('integer difference logic detects negative cycles and validates models',()=>{
 const vars=['x','y'],atoms=[{x:'x',y:'y',c:1},{x:'y',y:'x',c:-2}];
 assert.equal(solveDifference(vars,atoms,[[1],[2]]).status,'unsat');
 for(const clauses of [[[1]],[[2]],[[-1]],[[-2]],[[1,2]]]){
  const r=solveDifference(vars,atoms,clauses);assert.equal(r.status,'sat');const m=r.model;
  assert.ok(clauses.every(c=>c.some(l=>r.assignment[Math.abs(l)-1]===(l>0))));
  atoms.forEach((a,i)=>assert.equal(BigInt(m[a.x])-BigInt(m[a.y])<=BigInt(a.c),r.assignment[i]));
 }
 assert.equal(solveDifference(vars,atoms,[[1],[-1]]).status,'unsat');
 assert.equal(solveDifference(vars,atoms,[[-1],[-2]]).status,'unsat');
});
test('nontermination certificate checks actual edges and terminal exclusion',()=>{
 const m={states:[{id:'a',labels:[]},{id:'b',labels:[]}],initial:['a'],transitions:[{from:'a',to:'b'},{from:'b',to:'b'}]};
 assert.equal(checkCycle(m,['a','b','b'],1).status,'proved-existential-nontermination');
 assert.equal(checkCycle(m,['a','a'],0).status,'invalid-certificate');
 assert.equal(checkCycle(m,['a','b','b'],1,['b']).status,'invalid-certificate');
});
