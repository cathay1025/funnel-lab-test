import {Decimal,decimal as d} from './decimal.ts';
import {isEvent,isNotice,eventSettings,noticeSettings,type Scenario,type FlowNode,type Edge} from './model.ts';
export type Row={node:FlowNode,input:number,yes:number,no:number,ad:number,orders:number,revenue:number,goods:number,attendees:number,eventCost:number,recipients:number,messages:number,notificationCost:number};
export function graphError(nodes:FlowNode[],edges:Edge[]):string|null{
 const map=new Map(nodes.map(n=>[n.id,n]));const seen=new Set<string>();
 for(const e of edges){const a=map.get(e.from),b=map.get(e.to);if(!a||!b)return '連線端點不存在';if(a.id===b.id)return '節點不能連回自己';if(b.kind==='traffic')return '流量入口不能作為連線終點';if(isNotice(a.kind))return '通知不會產生下游流量，請在通知設定填寫導向頁面';if(isNotice(b.kind)!==(e.kind==='notification'))return '通知需使用虛線連接，主流程需使用實線';if(e.kind==='notification'&&e.share!==undefined)return '通知不能分配或複製主流程流量';if(a.kind==='thanks'&&(e.kind!=='notification'||e.port==='no'))return '感謝頁是流程終點，只能接完成通知';if(a.kind==='traffic'&&e.port==='no')return '流量入口只有輸出端點';const k=e.from+e.port+e.to;if(seen.has(k))return '已有相同連線';seen.add(k);}
 for(const n of nodes)if(isNotice(n.kind)&&edges.filter(e=>e.to===n.id).length>1)return '每張通知只能連接一個來源，避免重複計算對象';
 for(const n of nodes)for(const port of ['yes','no']){
  const group=edges.filter(e=>e.from===n.id&&e.port===port&&e.kind!=='notification');
  if(group.some(e=>e.share!==undefined)){
   if(group.some(e=>e.share===undefined))return '同一出口不能混用複製與比例分配';
   if(group.some(e=>!Number.isFinite(e.share)||e.share!<0||e.share!>100))return '分配比例必須介於0與100';
   if(group.reduce((total,e)=>total.add(d(e.share!)),d(0)).number()!==100)return '同一出口的分配比例必須合計100%';
  }
 }
 const degree=new Map(nodes.map(n=>[n.id,0]));edges.forEach(e=>degree.set(e.to,degree.get(e.to)!+1));const queue=nodes.filter(n=>degree.get(n.id)===0).map(n=>n.id);let i=0;
 while(i<queue.length){const id=queue[i++];for(const e of edges.filter(e=>e.from===id)){degree.set(e.to,degree.get(e.to)!-1);if(degree.get(e.to)===0)queue.push(e.to);}}
 return i===nodes.length?null:'流程形成循環，請移除回流連線';
}

export function simulate(s:Scenario){
 const error=graphError(s.nodes,s.edges);if(error)throw new Error(error);
 const degree=new Map(s.nodes.map(n=>[n.id,0]));s.edges.forEach(e=>degree.set(e.to,degree.get(e.to)!+1));const queue=s.nodes.filter(n=>degree.get(n.id)===0);const input=new Map<string,Decimal>();const rows:Row[]=[];
 let revenueExact=d(0),adExact=d(0),goodsExact=d(0),ordersExact=d(0),eventsExact=d(0),notificationsExact=d(0);
 for(let i=0;i<queue.length;i++){
 const n=queue[i];let incoming=input.get(n.id)||d(0),ad=d(0);
 if(n.kind==='traffic'){incoming=n.mode==='cpm'?d(n.visitors).percent(n.ctr):d(n.visitors);ad=n.mode==='free'?d(0):n.mode==='cpm'?d(n.visitors).mul(d(n.cpm)).dividePowerOfTen(3):incoming.mul(d(n.cpc));}
 let yes=['traffic','thanks'].includes(n.kind)?incoming:incoming.percent(n.rate);let attendees=d(0),eventCost=d(0),recipients=d(0),messages=d(0),notificationCost=d(0);
 if(isEvent(n.kind)){const settings=eventSettings(n);attendees=(!settings.capacity||yes.number()<=settings.capacity)?yes:d(settings.capacity);yes=attendees.percent(settings.completionRate);eventCost=d(settings.fixedCost).add(attendees.mul(d(settings.perPersonCost)));}
 if(isNotice(n.kind)){const settings=noticeSettings(n);yes=d(0);if(settings.enabled){recipients=incoming.percent(settings.reachRate);messages=recipients.mul(d(settings.times));notificationCost=messages.mul(d(settings.unitCost)).add(d(s.edges.some(e=>e.to===n.id)?settings.fixedCost:0));}}
 eventsExact=eventsExact.add(eventCost);notificationsExact=notificationsExact.add(notificationCost);const no=incoming.sub(yes);const orders=['checkout','phone'].includes(n.kind)?yes:d(0);
 const revenue=orders.mul(d(n.price)),goods=orders.mul(d(n.cost));
 revenueExact=revenueExact.add(revenue);adExact=adExact.add(ad);goodsExact=goodsExact.add(goods);ordersExact=ordersExact.add(orders);
 rows.push({node:n,input:incoming.number(),yes:yes.number(),no:no.number(),ad:ad.number(),orders:orders.number(),revenue:revenue.number(),goods:goods.number(),attendees:attendees.number(),eventCost:eventCost.number(),recipients:recipients.number(),messages:messages.number(),notificationCost:notificationCost.number()});
 for(const e of s.edges.filter(e=>e.from===n.id)){input.set(e.to,(input.get(e.to)||d(0)).add(e.share===undefined?(e.port==='yes'?yes:no):(e.port==='yes'?yes:no).percent(e.share)));degree.set(e.to,degree.get(e.to)!-1);if(degree.get(e.to)===0)queue.push(s.nodes.find(n=>n.id===e.to)!);}

 }
 const sum=(fn:(r:Row)=>number)=>rows.reduce((a,r)=>a+fn(r),0);const revenue=revenueExact.round().number(),ad=adExact.round().number(),goods=goodsExact.round().number(),orders=ordersExact.number(),leads=sum(r=>['lead','application'].includes(r.node.kind)?r.yes:0),visitors=sum(r=>r.node.kind==='traffic'?r.input:0),appointments=sum(r=>r.node.kind==='calendar'?r.yes:0);
 const eventCost=eventsExact.round().number(),notificationCost=notificationsExact.round().number(),attendees=sum(r=>r.attendees),messages=sum(r=>r.messages);
 const fees=d(revenue).percent(s.feeRate).add(ordersExact.mul(d(s.feeFixed))).round().number(),refunds=d(revenue).percent(s.refundRate).round().number(),total=d(ad).add(d(goods)).add(d(fees)).add(d(s.fixedCost)).add(d(eventCost)).add(d(notificationCost)).round().number(),profit=d(revenue).sub(d(refunds)).sub(d(total)).round().number();
 return {rows,visitors,leads,appointments,attendees,messages,eventCost,notificationCost,orders,revenue,ad,goods,fees,refunds,total,profit,cpl:leads?ad/leads:null,cpa:orders?ad/orders:null,roas:ad?revenue/ad:null};
}
