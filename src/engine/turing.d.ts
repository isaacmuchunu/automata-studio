export interface TmTransition {from:string;read:string[];to:string;write:string[];move:number[]}
export interface TmMachine {states:string[];inputAlphabet:string[];tapeAlphabet:string[];blank:string;tapes:number;start:string;accept:string[];reject:string[];deterministic:boolean;transitions:TmTransition[]}
export interface TmSnapshot {state:string;heads:number[];tapes:[number,string][][];step:number;transition:number|null;space:number}
export interface TmOptions {maxSteps?:number;maxConfigurations?:number;maxCells?:number;maxTrace?:number}
export type TmStatus='accepted'|'rejected'|'loop'|'limit'|'invalid-input';
export interface TmResult {status:TmStatus;explored:number;trace:TmSnapshot[];traceTruncated?:boolean;steps?:number;space?:number;reason?:string;cycleStart?:number;index?:number}
export function validateTm(m:unknown):string[];
export function runTm(m:TmMachine,word:string[],options?:TmOptions):TmResult;
export function enumerateTm(m:TmMachine,maxLength?:number,maxWords?:number,options?:TmOptions):{rows:{word:string[];status:TmStatus;steps:number}[];truncated:boolean};
