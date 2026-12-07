import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeTemplate,makeNode,workspaceSchema} from '../lib/model.ts';
import {bindNotices} from '../lib/notice-binding.ts';
import {simulate} from '../lib/engine.ts';
test('rebind notifications replaces old links, preserves main funnel and supports N branch',()=>{
 const s=makeTemplate('leads'), lead=s.nodes.find(n=>n.kind==='lead')!;
 const a=makeNode('email'),b=makeNode('line');s.nodes.push(a,b);
 const main=structuredClone(s.edges),before=simulate(s);
 s.edges=bindNotices(s,[a.id,b.id],lead.id,'yes');
 s.edges=bindNotices(s,[a.id],lead.id,'no');
 assert.equal(s.edges.filter(e=>e.to===a.id).length,1);
 assert.equal(s.edges.find(e=>e.to===a.id)!.port,'no');
 assert.equal(s.edges.find(e=>e.to===b.id)!.port,'yes');
 assert.deepEqual(s.edges.filter(e=>e.kind!=='notification'),main);
 assert.equal(simulate(s).orders,before.orders);
 assert.equal(simulate(s).revenue,before.revenue);
 assert.deepEqual(JSON.parse(JSON.stringify(s)).edges,s.edges);
});
test('invalid sources and N on traffic cannot modify notification links',()=>{
 const s=makeTemplate('leads'),n=makeNode('email');s.nodes.push(n);const before=JSON.stringify(s);
 assert.throws(()=>bindNotices(s,[n.id],n.id,'yes'));
 assert.throws(()=>bindNotices(s,[n.id],s.nodes.find(n=>n.kind==='traffic')!.id,'no'));
 assert.throws(()=>bindNotices(s,['missing'],s.nodes[0].id,'yes'));
 assert.equal(JSON.stringify(s),before);
});
