export interface Production {lhs:string;rhs:string[]}
export interface Grammar {start:string;nonterminals:string[];terminals:string[];productions:Production[]}
export interface Analysis {nullable:Set<string>;productive:Set<string>;reachable:Set<string>;first:Map<string,Set<string>>;follow:Map<string,Set<string|null>>;firstSeq(rhs:string[]):{tokens:Set<string>;nullable:boolean}}
export function validate(g:unknown):string[];
export function analyze(g:Grammar):Analysis;
export function simplify(g:Grammar):Grammar;
export function cnf(g:Grammar,max?:number):Grammar;
export function gnf(g:Grammar,max?:number):Grammar;
export function removeLeftRecursion(g:Grammar,max?:number):Grammar;
export function leftFactor(g:Grammar,max?:number):Grammar;
