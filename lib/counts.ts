import {decimal as d} from './decimal.ts';
/** Largest remainders; ties follow branch order. Display only, never used for money. */
export function integerCounts(values:number[]):number[]|null {
 if(values.some(value=>!Number.isFinite(value)||value<0))return null;
 const total=values.reduce((sum,value)=>sum.add(d(value)),d(0)).round(0).number();
 if(!Number.isSafeInteger(total))return null;
 const counts=values.map(Math.floor);
 const remaining=total-counts.reduce((sum,value)=>sum+value,0);
 const order=values.map((value,index)=>({index,remainder:d(value).sub(d(counts[index])).number()})).sort((a,b)=>b.remainder-a.remainder||a.index-b.index);
 for(let i=0;i<remaining;i++)counts[order[i].index]++;
 return counts;
}
