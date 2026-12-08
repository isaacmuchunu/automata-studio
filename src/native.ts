import {invoke,isTauri} from '@tauri-apps/api/core';
import type {Machine,Execution} from './engine/dfa.js';
import type {NfaMachine,NfaExecution,Conversion} from './engine/nfa.js';
export const nativeAvailable=()=>isTauri();
// Deliberately no silent fallback: native errors must be observable, not
// presented as evidence that the Rust backend executed successfully.
export function nativeDfaRun(machine:Machine,word:string){return invoke<Execution>('native_compute',{request:{op:'dfa_run',machine,word}});}
export function nativeDfaMinimize(machine:Machine){return invoke<Machine>('native_compute',{request:{op:'dfa_minimize',machine}});}
export function nativeNfaRun(machine:NfaMachine,word:string){return invoke<NfaExecution>('native_compute',{request:{op:'nfa_run',machine,word}});}
export function nativeNfaDeterminize(machine:NfaMachine,limit=100){return invoke<Conversion>('native_compute',{request:{op:'nfa_determinize',machine,limit}});}
export function nativeElementary(row:number[],rule:number,periodic:boolean){return invoke<number[]>('native_compute',{request:{op:'elementary',row,rule,periodic}});}
export function nativeLife(grid:number[][],rule:string,periodic:boolean){return invoke<number[][]>('native_compute',{request:{op:'life',grid,rule,periodic}});}
