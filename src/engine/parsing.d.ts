import type {Grammar,Production} from './cfg.js';
export interface Tree {symbol:string;children:Tree[]}
export interface LlCell {nonterminal:string;lookahead:string|null;productions:number[]}
export interface LlTable {cells:LlCell[];conflicts:LlCell[]}
export type LrMode='LR0'|'SLR'|'LR1'|'LALR';
export interface LrItem {p:number;dot:number;look:string|null}
export type LrAction={kind:'shift';to:number}|{kind:'reduce';production:number}|{kind:'accept'};
export interface LrCell {state:number;terminal:string|null;actions:LrAction[]}
export interface LrTable {status:'ok';mode:LrMode;productions:Production[];states:LrItem[][];edges:{from:number;symbol:string;to:number}[];cells:LrCell[];gotos:{from:number;symbol:string;to:number}[];conflicts:LrCell[]}
export interface ParseResult {status:'accepted'|'rejected'|'invalid-input'|'limit'|'conflict';tree?:Tree|null;reason?:string;index?:number;trace?:{position:number;action:string;stack:(number|string)[]}[];chart?:unknown[];items?:number;grammar?:Grammar;table?:LlTable|LrTable}
export function earley(g:Grammar,w:string[],maxItems?:number):ParseResult;
export function cyk(g:Grammar,w:string[],maxCells?:number):ParseResult;
export function llTable(g:Grammar):LlTable;
export function llParse(g:Grammar,w:string[],maxSteps?:number):ParseResult;
export function lrTable(g:Grammar,mode?:LrMode,maxStates?:number,maxItems?:number):LrTable|{status:'limit';reason:string};
export function lrParse(g:Grammar,w:string[],mode?:LrMode,maxSteps?:number):ParseResult;
