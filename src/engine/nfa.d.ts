import type {Machine,State} from './dfa.js';
export interface NfaTransition {from:string;symbol:string|null;to:string}
export interface NfaMachine {states:State[];alphabet:string[];start:string;transitions:NfaTransition[]}
export interface NfaExecution {status:'accepted'|'rejected'|'invalid-input';trace:string[][];index?:number;symbol?:string}
export type Conversion={status:'ok';machine:Machine;subsets:{id:string;members:string[]}[]}|{status:'limit';limit:number;discovered:number};
export function validateNfa(m:unknown):string[];
export function epsilonClosure(m:NfaMachine,seeds:string[]):string[];
export function runNfa(m:NfaMachine,input:string):NfaExecution;
export function determinize(m:NfaMachine,maxStates?:number):Conversion;
