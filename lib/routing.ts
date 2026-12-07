import type {Edge} from './model.ts';
import {decimal as d} from './decimal.ts';
/** Keep allocated groups valid when an edge is removed. New links receive 0%. */
export function repairRouting(edges:Edge[]):void {
 const groups=new Map<string,Edge[]>();
 for(const edge of edges){if(edge.kind==='notification')continue;const key=JSON.stringify([edge.from,edge.port]);groups.set(key,[...(groups.get(key)||[]),edge]);}
 for(const group of groups.values()){
  if(!group.some(e=>e.share!==undefined))continue;
  group.forEach(e=>{e.share??=0;});
  const total=group.reduce((sum,e)=>sum.add(d(e.share!)),d(0));
  if(total.number()<100)group[0].share=d(group[0].share!).add(d(100).sub(total)).number();
 }
}
