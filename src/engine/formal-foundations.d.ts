export interface FiniteStructure {domain:string[];relations:Record<string,{arity:number;tuples:string[][]}>}
export type Term={kind:'var'|'const';name:string};
export type Predicate={op:'true'|'false'}|{op:'atom';name:string;args:Term[]}|{op:'eq';left:Term;right:Term}|{op:'not';arg:Predicate}|{op:'and'|'or'|'implies';left:Predicate;right:Predicate}|{op:'forall'|'exists';variable:string;arg:Predicate};
export interface BuchiMachine {states:string[];alphabet:string[];initial:string[];acceptance:string[][];transitions:{from:string;to:string;symbol:string}[]}
export function evaluatePredicate(model:FiniteStructure,formula:Predicate,options?:{maxWork?:number}):{status:'true'|'false'|'limit';work:number;reason?:string};
export function buchiEmptiness(machine:BuchiMachine,options?:{maxNodes?:number;maxEdges?:number}):{status:'nonempty'|'empty'|'limit';reachable?:number;reason?:string;certificate?:{states:string[];loopStart:number;prefix:string[];cycle:string[]}|null};
