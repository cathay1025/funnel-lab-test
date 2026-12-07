import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeTeacherTemplate} from '../lib/teacher-template.ts';
import {makeProject,makeNode,workspaceSchema,cloneScenario,eventSettings,noticeSettings,localDateSchema,isNotice} from '../lib/model.ts';
import {simulate,graphError} from '../lib/engine.ts';
import {scheduledTime,visibleNodeIds,planningIssues} from '../lib/teaching.ts';
test('teacher template has a valid independent flow, separate reminders and specified financial totals',()=>{
 const s=makeTeacherTemplate(),r=simulate(s);assert.equal(s.nodes.length,37);assert.equal(s.edges.length,36);assert.equal(graphError(s.nodes,s.edges),null);
 assert.deepEqual([r.leads,r.attendees,r.orders,r.revenue,r.notificationCost,r.total,r.profit],[400,200,24,288000,2359.68,69239.68,218760.32]);
 const clone=cloneScenario(s,'練習');clone.nodes[0].visitors=100;assert.equal(s.nodes[0].visitors,2000);assert.notEqual(simulate(clone).orders,r.orders);
 const p=makeProject('課堂',s);assert.deepEqual(workspaceSchema.parse({projects:[p],templates:[],active:p.id}).projects[0].scenarios[0],s);
});
test('Taipei schedules cross midnight and update with activity time; ambiguous activities stay unscheduled',()=>{
 const s=makeTeacherTemplate(),event=s.nodes.find(n=>n.kind==='webinar')!;event.event={...eventSettings(event),startAt:'2026-12-20T00:15',endAt:'2026-12-20T02:15'};
 const n=s.nodes.find(n=>n.notice?.timing==='before_event')!;n.notice={...noticeSettings(n),hours:.5};assert.equal(new Date(scheduledTime(s,n)!).toISOString(),'2026-12-19T15:45:00.000Z');
 n.notice.timing='after_start';n.notice.hours=1/6;assert.equal(new Date(scheduledTime(s,n)!).toISOString(),'2026-12-19T16:25:00.000Z');
 n.notice.timing='after_event';n.notice.hours=.5;assert.equal(new Date(scheduledTime(s,n)!).toISOString(),'2026-12-19T18:45:00.000Z');event.event.endAt='2026-12-21T02:15';assert.equal(new Date(scheduledTime(s,n)!).toISOString(),'2026-12-20T18:45:00.000Z');
 delete n.notice.eventId;s.nodes.push(makeNode('seminar'));assert.equal(scheduledTime(s,n),null);n.notice.eventId=event.id;assert.notEqual(scheduledTime(s,n),null);n.notice.timing='immediate';assert.equal(scheduledTime(s,n),null);
 assert.equal(localDateSchema.safeParse('2026-02-30T20:00').success,false);assert.equal(localDateSchema.safeParse('2028-02-29T20:00').success,true);
});
test('collapsed reminders preserve totals and orphan visibility; checks expose missing planning data',()=>{
 const s=makeTeacherTemplate(),before=simulate(s),main=s.nodes.filter(n=>!isNotice(n.kind));assert.equal(visibleNodeIds(s,[]).size,10);assert.equal(visibleNodeIds(s,[],true).size,37);
 const source=s.nodes.find(n=>n.kind==='lead')!;assert.equal(visibleNodeIds(s,[source.id]).size,21);assert.deepEqual(simulate(s),before);
 const orphan=makeNode('email');s.nodes.push(orphan);assert.equal(visibleNodeIds(s,[]).has(orphan.id),true);
 const issues=planningIssues(s);assert.ok(issues.some(x=>x.text.includes('通知文案待填')));assert.ok(issues.some(x=>x.text.includes('開始與結束時間')));assert.ok(issues.some(x=>x.nodeId===orphan.id&&x.text.includes('缺少通知來源')));
});
test('notification badge offsets survive save and clone without affecting the simulation',()=>{
 const s=makeTeacherTemplate(),before=simulate(s);const n=s.nodes.find(n=>n.kind==='lead')!;n.badgeOffsets={line:{x:-90,y:120},email:{x:300,y:10}};
 const p=makeProject('拖曳位置',s),parsed=workspaceSchema.parse(JSON.parse(JSON.stringify({projects:[p],templates:[],active:p.id})));
 assert.deepEqual(parsed.projects[0].scenarios[0].nodes.find(x=>x.id===n.id)!.badgeOffsets,n.badgeOffsets);
 const copy=cloneScenario(s,'副本');assert.deepEqual(copy.nodes.find(x=>x.kind==='lead')!.badgeOffsets,n.badgeOffsets);
 assert.equal(simulate(s).profit,before.profit);assert.equal(simulate(s).notificationCost,before.notificationCost);
});
