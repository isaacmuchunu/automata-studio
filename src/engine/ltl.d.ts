import type {Model} from './verification.js';
export type Ltl={op:'true'|'false'}|{op:'atom';name:string}|{op:'not'|'X'|'F'|'G';arg:Ltl}|{op:'and'|'or'|'implies'|'U'|'R'|'W';left:Ltl;right:Ltl};
export type Fairness={kind:'justice';proposition:string}|{kind:'weak'|'strong'|'compassion';enabled:string;executed:string};
export interface Lasso {path:string[];loopStart:number;productPath?:number[]}
export interface LtlResult {status:'holds'|'violated'|'limit';nodes:number;edges:number;acceptanceSets?:number;components?:number;reason?:string;certificate?:Lasso|null}
export function parseLtl(source:string):Ltl;
export function checkLtl(model:Model,formula:string|Ltl,options?:{fairness?:Fairness[];maxNodes?:number;maxExpansion?:number;maxEdges?:number}):LtlResult;
export function evaluateLasso(model:Model,formula:string|Ltl,certificate:Lasso):boolean;
