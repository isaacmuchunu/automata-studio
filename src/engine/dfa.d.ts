export interface State {id:string;label:string;accepting:boolean;x:number;y:number}
export interface Transition {from:string;symbol:string;to:string}
export interface Machine {alphabet:string[];states:State[];start:string;transitions:Transition[]}
export interface Execution {status:'accepted'|'rejected'|'invalid-input';trace:string[];index?:number;symbol?:string}
export function validate(m:unknown):string[];
export function run(m:Machine,input:string):Execution;
export function reachable(m:Machine):string[];
export function minimize(m:Machine):Machine;
export function equivalent(a:Machine,b:Machine):{equivalent:boolean;witness:string|null};
