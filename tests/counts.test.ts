import {test} from 'node:test';
import assert from 'node:assert/strict';
import {integerCounts} from '../lib/counts.ts';
test('integer references conserve rounded totals with deterministic ties',()=>{
 assert.deepEqual(integerCounts([0.5,0.5]),[1,0]);
 assert.deepEqual(integerCounts([66.66,266.64]),[67,266]);
 assert.deepEqual(integerCounts([0,0]),[0,0]);
 assert.deepEqual(integerCounts([333.3,666.7]),[333,667]);
 assert.deepEqual(integerCounts([0.2,0.2,0.2]),[1,0,0]);
 for(let i=0;i<=100;i++){
  const values=[12.345*i/100,12.345*(100-i)/100],ints=integerCounts(values)!;
  assert.equal(ints.reduce((a,b)=>a+b),12);assert.ok(ints.every(x=>x>=0));
 }
 assert.equal(integerCounts([Number.MAX_SAFE_INTEGER,1]),null);
});
