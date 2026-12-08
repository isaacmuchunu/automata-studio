import type {Grammar} from './cfg.js';
export interface PdaTransition {from:string;input:string|null;pop:string;to:string;push:string[]}
export interface PdaMachine {states:string[];alphabet:string[];stackAlphabet:string[];start:string;initialStack:string[];final:string[];acceptance:'empty'|'final'|'both';transitions:PdaTransition[]}
export interface Configuration {state:string;position:number;stack:string[];transition:number|null}
export interface PdaResult {status:'accepted'|'rejected'|'limit'|'invalid-input';explored:number;trace:Configuration[];reason?:string;index?:number}
export function validatePda(m:unknown):string[];
export function grammarToPda(g:Grammar):PdaMachine;
export function runPda(m:PdaMachine,word:string[],options?:{maxConfigurations?:number;maxStack?:number}):PdaResult;
