import type {Machine} from './dfa.js';
export type Operation='union'|'intersection'|'difference'|'symmetricDifference';
export type LanguageResult={status:'ok';machine:Machine;mapping:{id:string;left:string|null;right:string|null}[]}|{status:'limit';limit:number;discovered:number};
export interface LanguageOptions {alphabet?:string[];maxStates?:number}
export function product(a:Machine,b:Machine,operation:Operation,options?:LanguageOptions):LanguageResult;
export function complement(a:Machine,options?:LanguageOptions):LanguageResult;
