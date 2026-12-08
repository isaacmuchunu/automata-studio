import type {Machine} from './dfa.js';
export interface NeuralModel {alphabet:string[];logits:number[][][];final:number[]}
export interface Sample {word:string;label:boolean}
export interface LearningStep {states:number;prefixes:number;suffixes:number;queries:number;witness:string|null}
export type ExactResult={status:'exact';machine:Machine;history:LearningStep[];queries:number;equivalenceQueries:number}|{status:'limit';reason:string;history:LearningStep[];queries:number;equivalenceQueries:number};
export interface TrainingResult {model:NeuralModel;machine:Machine;history:{epoch:number;loss:number;accuracy:number}[];train:{count:number;neuralAccuracy:number;extractedAccuracy:number};test:{count:number;neuralAccuracy:number;extractedAccuracy:number};equivalence:{equivalent:boolean;witness:string|null}}
export function words(alphabet:string[],min:number,max:number,limit?:number):string[];
export function learnExact(m:Machine,opts?:{maxQueries?:number;maxRounds?:number;maxRows?:number}):ExactResult;
export function predict(model:NeuralModel,w:string):number;
export function lossGradient(model:NeuralModel,samples:Sample[]):{loss:number;accuracy:number;logits:number[][][];final:number[]};
export function extract(model:NeuralModel):Machine;
export function trainNeural(m:Machine,opts?:{states?:number;epochs?:number;seed?:number;trainMax?:number;testMax?:number;rate?:number}):TrainingResult;
