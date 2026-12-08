import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluatePredicate,buchiEmptiness} from '../src/engine/formal-foundations.js';
test('finite quantification and relation validation',()=>{
 const v={kind:'var',name:'x'},atom={op:'atom',name:'P',args:[v]},m={domain:['a','b'],relations:{P:{arity:1,tuples:[['a']]}}};
 assert.equal(evaluatePredicate(m,{op:'exists',variable:'x',arg:atom}).status,'true');
 assert.equal(evaluatePredicate(m,{op:'forall',variable:'x',arg:atom}).status,'false');
 assert.throws(()=>evaluatePredicate(m,atom));
 assert.equal(evaluatePredicate(m,{op:'exists',variable:'x',arg:atom},{maxWork:1}).status,'limit');
});
test('generalized Buchi emptiness validates lasso symbols and all acceptance sets',()=>{
 const m={states:['a','b','c'],alphabet:['0','1'],initial:['a'],acceptance:[['a'],['b']],transitions:[{from:'a',to:'b',symbol:'0'},{from:'b',to:'a',symbol:'1'},{from:'b',to:'c',symbol:'0'}]};
 const r=buchiEmptiness(m);assert.equal(r.status,'nonempty');const c=r.certificate,w=[...c.prefix,...c.cycle];
 assert.ok(c.cycle.length>0);assert.equal(c.states.at(-1),c.states[c.loopStart]);
 assert.ok(m.acceptance.every(a=>a.some(s=>c.states.slice(c.loopStart,-1).includes(s))));
 assert.ok(w.every((symbol,i)=>m.transitions.some(e=>e.from===c.states[i]&&e.to===c.states[i+1]&&e.symbol===symbol)));
 assert.equal(buchiEmptiness({...m,acceptance:[['c']]}).status,'empty');
 assert.equal(buchiEmptiness({...m,transitions:m.transitions.slice(2),acceptance:[]}).status,'empty');
 assert.equal(buchiEmptiness({...m,acceptance:[[]]}).status,'empty');
 assert.equal(buchiEmptiness(m,{maxNodes:1}).status,'limit');
});
