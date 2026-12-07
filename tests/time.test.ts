import {test} from 'node:test';
import assert from 'node:assert/strict';
import {taipeiTimestamp} from '../lib/time.ts';
test('reports use Taipei date across UTC day and year boundaries',()=>{
 assert.equal(taipeiTimestamp(new Date('2026-12-31T16:00:00Z')),'2027/01/01 00:00:00（台北時間）');
 assert.equal(taipeiTimestamp(new Date('2026-12-02T01:02:03Z')),'2026/12/02 09:02:03（台北時間）');
});
