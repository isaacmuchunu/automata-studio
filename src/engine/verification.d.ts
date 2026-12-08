export interface Model {states:{id:string;labels:string[]}[];initial:string[];transitions:{from:string;to:string}[]}
export type Formula={op:'true'|'false'}|{op:'atom';name:string}|{op:'not'|'EX'|'AX'|'EF'|'AF'|'EG'|'AG';arg:Formula}|{op:'and'|'or'|'implies'|'EU'|'AU';left:Formula;right:Formula};
export interface Certificate {kind:'witness'|'counterexample';path:string[];loopStart?:number}
export interface Verification {holds:boolean;violatingInitial:string[];satisfying?:string[];certificate:Certificate|null}
export function validateModel(m:unknown):string[];
export function verifyCtl(m:Model,f:Formula):Verification;
export function verifyLtlPattern(m:Model,pattern:'G'|'F'|'GF'|'FG',p:Formula):Verification;
export function inspectModel(m:Model):{reachable:string[];unreachable:string[];deadlocks:string[];reachableDeadlocks:string[];deadlockWitness:string[]|null};
