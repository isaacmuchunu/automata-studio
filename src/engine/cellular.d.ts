export type Boundary='fixed'|'periodic';
export interface Metrics {population:number;density:number;entropy:number}
export function elementaryStep(row:number[],rule:number,b?:Boundary):number[];
export function elementaryHistory(row:number[],rule:number,steps?:number,b?:Boundary):number[][];
export function parseLifeRule(source:string):{birth:number[];survive:number[]};
export function lifeStep(grid:number[][],rule?:string,b?:Boundary):number[][];
export function lifeHistory(grid:number[][],rule?:string,steps?:number,b?:Boundary):{frames:number[][][];stats:Metrics[];cycle:{start:number;period:number}|null};
export function metrics(grid:number[][]):Metrics;
export function randomGrid(width:number,height:number,seed?:number,density?:number):number[][];
