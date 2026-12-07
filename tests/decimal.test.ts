import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decimal as d} from '../lib/decimal.ts';
import {makeTemplate} from '../lib/model.ts';
import {simulate} from '../lib/engine.ts';
test('decimal arithmetic handles ties, negative values, and scientific notation',()=>{
 assert.equal(d(0.1).add(d(0.2)).number(),0.3);
 assert.equal(d(10.075).round().number(),10.08);
 assert.equal(d(-10.075).round().number(),-10.08);
 assert.equal(d(1e-7).mul(d(1e9)).number(),100);
 assert.equal(d(1).percent(33.33).mul(d(3)).number(),0.9999);
});
test('funnel money rounds decimal half cents correctly and preserves fractional orders',()=>{
 const s=makeTemplate('sales');s.nodes[0].visitors=1;s.nodes[0].cpc=10.075;
 s.nodes.forEach(n=>n.rate=100);s.nodes[3].price=20.075;s.nodes[3].cost=0;
 s.feeRate=0;s.feeFixed=0;s.fixedCost=0;
 let r=simulate(s);assert.equal(r.ad,10.08);assert.equal(r.revenue,20.08);assert.equal(r.profit,10);
 s.nodes[1].rate=10;s.nodes[3].price=100.75;r=simulate(s);
 assert.equal(r.orders,0.1);assert.equal(r.revenue,10.08);assert.equal(r.profit,0);
});
