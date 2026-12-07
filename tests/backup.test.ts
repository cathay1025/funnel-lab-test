import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeBackup} from '../lib/backup.ts';
import {initialWorkspace,makeTemplate,uid} from '../lib/model.ts';

test('backup restores independent projects and templates without changing existing data',()=>{
 const current=initialWorkspace(), source=initialWorkspace();
 source.templates.push({id:uid(),name:'個人模板',description:'',scenario:makeTemplate('leads')});
 const before=JSON.stringify(current), raw=JSON.stringify(source);
 const merged=mergeBackup(current,{format:'funnel-tw-v1',data:source});
 assert.equal(merged.projects.length,2);assert.equal(merged.templates.length,1);
 assert.notEqual(merged.projects[1].id,source.projects[0].id);
 merged.templates[0].scenario.nodes[0].visitors=99;
 assert.equal(JSON.stringify(current),before);assert.equal(JSON.stringify(source),raw);
});
test('invalid graph in a personal template rejects the whole import',()=>{
 const current=initialWorkspace(), source=initialWorkspace(), scenario=makeTemplate('sales');
 scenario.edges.push({id:uid(),from:scenario.nodes[2].id,to:scenario.nodes[1].id,port:'yes'});
 source.templates.push({id:uid(),name:'循環模板',description:'',scenario});
 const before=JSON.stringify(current);
 assert.throws(()=>mergeBackup(current,{format:'funnel-tw-v1',data:source}));
 assert.equal(JSON.stringify(current),before);
});
test('combined capacity is checked before import and long names remain valid',()=>{
 const current=initialWorkspace(),source=initialWorkspace();source.projects[0].name='名'.repeat(100);
 const merged=mergeBackup(current,{format:'funnel-tw-v1',data:source});
 assert.equal(merged.projects[1].name.length,100);
 for(let i=0;i<50;i++)current.templates.push({id:uid(),name:'模板',description:'',scenario:makeTemplate('leads')});
 source.templates.push({id:uid(),name:'新模板',description:'',scenario:makeTemplate('leads')});
 assert.throws(()=>mergeBackup(current,{format:'funnel-tw-v1',data:source}),/上限/);
});
