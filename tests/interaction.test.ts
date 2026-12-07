import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boundedZoom,movedGroup} from '../lib/interaction.ts';
test('zoom-out stays monotonic below thirty percent and respects limits',()=>{assert.equal(boundedZoom(26-10),16);assert.equal(boundedZoom(16-10),10);assert.equal(boundedZoom(155+10),160);});
test('group drag stops at boundaries without changing relative positions',()=>{const p={a:{x:40,y:90},b:{x:340,y:190}};const moved=movedGroup(p,-200,-200);assert.deepEqual(moved,{a:{x:20,y:70},b:{x:320,y:170}});const end=movedGroup(p,10000,10000);assert.equal(end.b.x,4800);assert.equal(end.b.y,2800);assert.equal(end.b.x-end.a.x,300);assert.deepEqual(p.a,{x:40,y:90});});
