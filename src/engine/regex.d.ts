import type {Machine} from './dfa.js';
import type {NfaMachine} from './nfa.js';
export type Ast={kind:'empty'|'epsilon';size:number;depth:number}|{kind:'literal';value:string;size:number;depth:number}|{kind:'union'|'concat'|'star'|'plus'|'optional';children:Ast[];size:number;depth:number};
export interface Token {kind:string;value:string;offset:number}
export interface ConstructionStep {rule:string;expression:string;entry:string;exit:string;states:number;edges:number;addedEdges:number}
export interface EliminationStep {eliminated:string;updates:number;remaining:number}
export type Elimination={status:'ok';expression:string;ast:Ast;steps:EliminationStep[]}|{status:'limit';reason:string;steps:EliminationStep[]};
export function tokenize(source:string):Token[];
export function parse(source:string):Ast;
export function print(ast:Ast,parent?:number):string;
export function thompson(ast:Ast,maxStates?:number):{machine:NfaMachine;steps:ConstructionStep[]};
export function eliminate(machine:Machine,options?:{maxStates?:number;maxNodes?:number}):Elimination;
