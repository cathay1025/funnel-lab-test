import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeTemplate,makeNode,uid} from '../lib/model.ts';
import {simulate,graphError} from '../lib/engine.ts';
import {repairRouting} from '../lib/routing.ts';

test('allocated and copied traffic differ and allocation survives serialization',()=>{
 const s=makeTemplate('leads'),other=makeNode('content');s.nodes.push(other);
 s.edges.push({id:uid(),from:s.nodes[0].id,to:other.id,port:'yes'});
 let r=simulate(s);assert.equal(r.rows.find(row=>row.node.id===other.id)!.input,1000);
 const group=s.edges.filter(e=>e.from===s.nodes[0].id);group[0].share=33.33;group[1].share=66.67;
 r=simulate(JSON.parse(JSON.stringify(s)));
 assert.equal(r.rows.find(row=>row.node.kind==='lead')!.input,333.3);
 assert.equal(r.rows.find(row=>row.node.id===other.id)!.input,666.7);
 group[0].share=30;assert.match(graphError(s.nodes,s.edges)!,/100/);
 group[0].share=undefined;assert.match(graphError(s.nodes,s.edges)!,/混用/);
});
test('removed allocated edge gives remainder to first surviving edge; new edge gets zero',()=>{
 const s=makeTemplate('leads');s.edges[0].share=40;
 repairRouting(s.edges);assert.equal(s.edges[0].share,100);
 const extra={id:uid(),from:s.edges[0].from,to:uid(),port:'yes' as const};s.edges.push(extra);
 repairRouting(s.edges);assert.equal(s.edges[2].share,0);assert.equal(s.edges[0].share,100);
});
