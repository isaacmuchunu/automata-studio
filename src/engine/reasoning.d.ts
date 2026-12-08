import type {Model,Formula} from './verification.js';
export interface SymbolicResult {status:'holds'|'violated'|'limit';reason?:string;satisfying?:string[];allocatedNodes:number;iterations:number;variableCount?:number;trace:{operator:string;root:number;allocated:number}[]}
export function symbolicCtl(model:Model,formula:Formula,options?:{maxBddNodes?:number}):SymbolicResult;
export function solveSat(clauses:number[][],options?:{maxWork?:number}):{status:'sat'|'unsat'|'limit';assignment?:Record<string,boolean>;reason?:string;work:number;decisions:number};
export function checkRanking(model:Model,terminal:string[],ranking:Record<string,number>):{status:'proved-termination'|'invalid-certificate';reachable:string[];violations:{state:string;to?:string;reason:string}[];bound:number|null};
