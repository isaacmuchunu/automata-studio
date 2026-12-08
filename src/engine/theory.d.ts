import type {Model} from './verification.js';
export interface DifferenceAtom {x:string;y:string;c:number}
export function solveDifference(variables:string[],atoms:DifferenceAtom[],clauses:number[][],options?:{maxAssignments?:number}):{status:'sat'|'unsat'|'limit';model?:Record<string,string>;assignment?:boolean[];reason?:string;booleanModels:number;work:number};
export function checkCycle(model:Model,path:string[],loopStart:number,terminal?:string[]):{status:'proved-existential-nontermination'|'invalid-certificate'};
