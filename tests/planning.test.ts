import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeTemplate,makeNode,makeProject,initialWorkspace,workspaceSchema,uid,isNotice,noticeSettings,eventSettings,cloneScenario} from '../lib/model.ts';
import {simulate,graphError} from '../lib/engine.ts';
import {repairRouting} from '../lib/routing.ts';
import {mergeBackup} from '../lib/backup.ts';

test('Taiwan templates: independently specified activity, messaging and financial totals',()=>{
 for(const [type,expected] of [
  ['tw-seminar',[100,25,75000,15000,690,236,35361,39639]],
  ['tw-webinar',[100,20,60000,1000,700,236,18536,41464]],
  ['tw-evergreen',[80,16,48000,1000,708,236,16276,31724]]
 ] as const){const s=makeTemplate(type),r=simulate(s);assert.equal(graphError(s.nodes,s.edges),null);assert.deepEqual([r.attendees,r.orders,r.revenue,r.eventCost,r.messages,r.notificationCost,r.total,r.profit],expected);assert.equal(r.leads,200);assert.equal(s.nodes.filter(n=>isNotice(n.kind)).length,4);}
});
test('four overlapping notification channels do not multiply audience or revenue; disabling is independent',()=>{
 const s=makeTemplate('tw-webinar'),original=simulate(s);const copy=cloneScenario(s,'不提醒');copy.nodes.filter(n=>isNotice(n.kind)).forEach(n=>n.notice={...noticeSettings(n),enabled:false});const r=simulate(copy);assert.equal(r.messages,0);assert.equal(r.notificationCost,0);assert.equal(r.orders,original.orders);assert.equal(r.leads,original.leads);assert.equal(r.profit,original.profit+236);assert.equal(simulate(s).notificationCost,236);
});
test('notification recipients, frequency and decimal costs; orphan and zero reach',()=>{
 const s=makeTemplate('tw-webinar'),n=s.nodes.find(n=>n.kind==='email')!;s.nodes=s.nodes.filter(x=>!isNotice(x.kind)||x.id===n.id);s.edges=s.edges.filter(e=>s.nodes.some(n=>n.id===e.to));n.notice={...noticeSettings(n),reachRate:12.5,times:3,unitCost:0.135,fixedCost:2};let r=simulate(s);assert.equal(r.messages,75);assert.equal(r.notificationCost,12.13);n.notice.reachRate=0;r=simulate(s);assert.equal(r.messages,0);assert.equal(r.notificationCost,2);s.edges=s.edges.filter(e=>e.to!==n.id);assert.equal(simulate(s).notificationCost,0);
});
test('event capacity is applied before completion; costs use attendance not completions',()=>{
 const s=makeTemplate('tw-seminar'),n=s.nodes.find(n=>n.kind==='seminar')!;n.event={...eventSettings(n),capacity:10,completionRate:50};const r=simulate(s),row=r.rows.find(row=>row.node.id===n.id)!;assert.deepEqual([row.input,row.attendees,row.yes,row.no,row.eventCost],[200,10,5,195,6000]);n.rate=0;assert.equal(simulate(s).attendees,0);assert.equal(simulate(s).eventCost,5000);
});
test('notification dashed edges cannot route flow, allocate people or combine ambiguous sources',()=>{
 const s=makeTemplate('tw-webinar'),notice=s.nodes.find(n=>n.kind==='email')!,link=s.edges.find(e=>e.to===notice.id)!;
 assert.match(graphError(s.nodes,s.edges.map(e=>e.id===link.id?{...e,kind:undefined}:e))!,/虛線/);
 assert.match(graphError(s.nodes,[...s.edges,{id:uid(),from:notice.id,to:s.nodes[3].id,port:'yes'}])!,/下游流量/);
 assert.match(graphError(s.nodes,[...s.edges,{id:uid(),from:s.nodes[0].id,to:notice.id,port:'yes',kind:'notification'}])!,/一個來源/);
 assert.match(graphError(s.nodes,s.edges.map(e=>e.id===link.id?{...e,share:100}:e))!,/不能分配/);
});
test('notification edges neither change nor consume allocated branch shares; terminal thank-you may notify',()=>{
 const s=makeTemplate('sales'),n=makeNode('sms');s.nodes.push(n);s.edges[0].share=100;s.edges.push({id:uid(),from:s.nodes[0].id,to:n.id,port:'yes',kind:'notification'});repairRouting(s.edges);assert.equal(s.edges.at(-1)!.share,undefined);assert.equal(graphError(s.nodes,s.edges),null);assert.equal(simulate(s).orders,20);s.edges.at(-1)!.from=s.nodes[4].id;assert.equal(graphError(s.nodes,s.edges),null);assert.equal(simulate(s).messages,20);
});
test('old backups stay unchanged; new planning fields survive import and reject invalid settings',()=>{
 const old=initialWorkspace();assert.deepEqual(workspaceSchema.parse(JSON.parse(JSON.stringify(old))),old);
 const p=makeProject('活動方案',makeTemplate('tw-webinar')),data={projects:[p],templates:[],active:p.id};const merged=mergeBackup(old,{format:'funnel-tw-v1',data});assert.equal(simulate(merged.projects.at(-1)!.scenarios[0]).profit,41464);assert.equal(merged.projects[0].id,old.active);
 const notice=p.scenarios[0].nodes.find(n=>n.kind==='line')!;notice.notice!.times=1.5;assert.equal(workspaceSchema.safeParse(data).success,false);notice.notice!.times=1;notice.notice!.reachRate=101;assert.equal(workspaceSchema.safeParse(data).success,false);
});
