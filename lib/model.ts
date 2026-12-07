import { z } from 'zod';
export const kinds = ['traffic','lead','content','sales','checkout','thanks','application','calendar','phone','seminar','webinar','evergreen','email','line','message','sms'] as const;
export type Kind = typeof kinds[number];
export const labels: Record<Kind,string> = {traffic:'流量入口',lead:'名單收集',content:'內容頁',sales:'銷售頁',checkout:'結帳',thanks:'感謝頁',application:'申請表',calendar:'預約',phone:'電話成交',seminar:'實體說明會',webinar:'線上說明會',evergreen:'自動化直播',email:'Email 通知',line:'LINE 通知',message:'電話通知',sms:'簡訊通知'};
const num = z.number().finite().min(0).max(1e9);
const pct = z.number().finite().min(0).max(100);
const id = z.string().min(1).max(100);
export const localDateSchema=z.string().refine(v=>!v||(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'+08:00'))&&new Date(Date.parse(v+'+08:00')+8*3600000).toISOString().slice(0,16)===v),'請填有效的台北日期時間');
export const taskSchema=z.object({tool:z.string().max(200),owner:z.string().max(100),status:z.enum(['draft','ready','done']),task:z.string().max(2000),audience:z.string().max(300),message:z.string().max(2000),stopWhen:z.string().max(300),execution:z.enum(['manual','planned_auto'])});
export const learningSchema=z.object({goal:z.string().max(500),target:num,budget:num});
export const eventSchema=z.object({completionRate:pct,capacity:num.int(),fixedCost:num,perPersonCost:num,location:z.string().max(200),schedule:z.string().max(200),startAt:localDateSchema.optional(),endAt:localDateSchema.optional()});
export const noticeSchema=z.object({enabled:z.boolean(),reachRate:pct,times:z.number().int().min(1).max(1000),unitCost:num,fixedCost:num,timing:z.enum(['immediate','after','before_event','after_event','after_start']),hours:z.number().min(0).max(8760),destination:z.string().max(200),eventId:id.optional()});
export const eventKinds:Kind[]=['seminar','webinar','evergreen'];
export const noticeKinds:Kind[]=['email','line','message','sms'];
export const isEvent=(kind:Kind)=>eventKinds.includes(kind);
export const isNotice=(kind:Kind)=>noticeKinds.includes(kind);
export const nodeSchema = z.object({id,kind:z.enum(kinds),name:z.string().min(1).max(70),x:z.number().min(0).max(5000),y:z.number().min(0).max(3000),rate:pct,visitors:num,cpc:num,cpm:num,ctr:pct,mode:z.enum(['cpc','cpm','free']),price:num,cost:num,notes:z.string().max(2000),event:eventSchema.optional(),notice:noticeSchema.optional(),task:taskSchema.optional(),badgeOffsets:z.record(z.enum(['email','line','message','sms']),z.object({x:z.number().min(-5000).max(5000),y:z.number().min(-3000).max(3000)})).optional()});
export const edgeSchema=z.object({id,from:id,to:id,port:z.enum(['yes','no']),share:pct.optional(),kind:z.enum(['flow','notification']).optional()});
export const scenarioSchema=z.object({id,name:z.string().min(1).max(70),nodes:z.array(nodeSchema).max(80),edges:z.array(edgeSchema).max(200),feeRate:pct,feeFixed:num,refundRate:pct,fixedCost:num,learning:learningSchema.optional()});
export const projectSchema=z.object({id,name:z.string().min(1).max(100),description:z.string().max(1000),archived:z.boolean(),scenarios:z.array(scenarioSchema).min(1).max(12),active:id,updated:z.string()});
export const workspaceSchema=z.object({projects:z.array(projectSchema).max(100),templates:z.array(z.object({id,name:z.string().min(1).max(100),description:z.string().max(1000),scenario:scenarioSchema})).max(50),active:id}).superRefine((w,ctx)=>{
 const unique=(a:string[])=>new Set(a).size===a.length;
 if(!unique(w.projects.map(p=>p.id))||!unique(w.templates.map(p=>p.id)))ctx.addIssue({code:'custom',message:'識別碼不能重複'});
 if(w.projects.length && !w.projects.some(p=>p.id===w.active))ctx.addIssue({code:'custom',message:'找不到目前專案'});
 for(const p of w.projects){
 if(!unique(p.scenarios.map(s=>s.id))||!p.scenarios.some(s=>s.id===p.active))ctx.addIssue({code:'custom',message:'情境識別碼有誤'});
 }
 for(const s of [...w.projects.flatMap(p=>p.scenarios),...w.templates.map(t=>t.scenario)]){
 if(!unique(s.nodes.map(n=>n.id))||!unique(s.edges.map(e=>e.id)))ctx.addIssue({code:'custom',message:'節點識別碼不能重複'});
 const ids=new Set(s.nodes.map(n=>n.id));
 if(s.edges.some(e=>!ids.has(e.from)||!ids.has(e.to)))ctx.addIssue({code:'custom',message:'連線端點不存在'});
 }
});
export type FlowNode=z.infer<typeof nodeSchema>;
export type Edge=z.infer<typeof edgeSchema>;
export type Scenario=z.infer<typeof scenarioSchema>;
export type Project=z.infer<typeof projectSchema>;
export type Workspace=z.infer<typeof workspaceSchema>;
export const uid=()=>crypto.randomUUID();
export function makeNode(kind:Kind,x=80,y=150):FlowNode{return {id:uid(),kind,name:labels[kind],x,y,rate:['lead','application'].includes(kind)?20:100,visitors:1000,cpc:10,cpm:100,ctr:1,mode:'cpc',price:1500,cost:300,notes:''};}
export function taskSettings(n:FlowNode):z.infer<typeof taskSchema>{return n.task??{tool:'',owner:'',status:'draft',task:'',audience:'',message:'',stopWhen:'',execution:'manual'};}
export function eventSettings(n:FlowNode):z.infer<typeof eventSchema>{return n.event??{completionRate:100,capacity:0,fixedCost:0,perPersonCost:0,location:'',schedule:''};}
export function noticeSettings(n:FlowNode):z.infer<typeof noticeSchema>{return n.notice??{enabled:true,reachRate:100,times:1,unitCost:0,fixedCost:0,timing:'immediate' as const,hours:0,destination:''};}
export function branchLabel(n:FlowNode,port:'yes'|'no'){return isEvent(n.kind)?(port==='yes'?'完成活動':'未完成活動'):n.kind==='thanks'?'流程完成':port==='yes'?'轉換':'未轉換';}
export function cloneScenario(s:Scenario,name:string):Scenario {return structuredClone({...s,id:uid(),name});}
export function makeTemplate(type:string):Scenario{
 if(['tw-seminar','tw-webinar','tw-evergreen'].includes(type))return makeTaiwanTemplate(type);
 let types:Kind[]=type==='leads'?['traffic','lead','thanks']:type==='consult'?['traffic','application','calendar','phone','thanks']:['traffic','lead','sales','checkout','thanks'];
 const nodes=types.map((k,i)=>makeNode(k,80+i*250,170));
 if(type==='consult'){nodes[0].cpc=5;nodes[1].rate=10;nodes[2].rate=50;nodes[3].rate=20;nodes[3].price=3000;nodes[3].cost=500;}
 else if(type!=='leads'){nodes[2].rate=10;}
 const names=type==='leads'?['廣告與自然流量','索取免費指南','資料領取完成']:type==='consult'?['內容推廣','填寫諮詢申請','預約諮詢時段','顧問電話成交','預約服務確認']:['商品推廣廣告','索取商品指南','商品介紹頁','完成付款','購買完成'];
 nodes.forEach((n,i)=>n.name=names[i]);
 return {id:uid(),name:'基準情境',nodes,edges:nodes.slice(1).map((n,i)=>({id:uid(),from:nodes[i].id,to:n.id,port:'yes'})),feeRate:type==='leads'?0:2,feeFixed:type==='leads'?0:5,refundRate:0,fixedCost:type==='leads'?0:type==='consult'?1000:2000};
}
export function makeProject(name:string,s:Scenario):Project{return {id:uid(),name,description:'',archived:false,scenarios:[s],active:s.id,updated:new Date().toISOString()};}
export function initialWorkspace():Workspace{const p=makeProject('我的商品銷售計畫',makeTemplate('sales'));return {projects:[p],templates:[],active:p.id};}

export function makeTaiwanTemplate(type:string):Scenario{
 const eventKind:Kind=type==='tw-seminar'?'seminar':type==='tw-webinar'?'webinar':'evergreen';
 const nodes:FlowNode[]=[makeNode('traffic',60,130),makeNode('lead',330,130),makeNode(eventKind,600,130),makeNode('sales',870,130),makeNode('checkout',1140,130),makeNode('thanks',1410,130)];
 nodes[0].name='活動推廣廣告';nodes[0].visitors=1000;nodes[0].cpc=5;
 nodes[1].name='活動報名頁';nodes[1].rate=20;
 nodes[2].name=labels[eventKind];nodes[2].rate=eventKind==='seminar'?60:eventKind==='webinar'?50:40;
 nodes[2].event={completionRate:eventKind==='seminar'?100:80,capacity:eventKind==='seminar'?100:0,fixedCost:eventKind==='seminar'?5000:1000,perPersonCost:eventKind==='seminar'?100:0,location:eventKind==='seminar'?'台北活動場地（待填）':'線上觀看頁（待填）',schedule:eventKind==='evergreen'?'每日 20:00，台北時間（規劃）':'日期待定，19:30，台北時間（規劃）'};
 nodes[3].name='活動後方案介紹';nodes[3].rate=25;nodes[4].name='方案付款';nodes[4].price=3000;nodes[4].cost=500;nodes[5].name='購買完成';
 const edges:Edge[]=nodes.slice(1).map((n,i)=>({id:uid(),from:nodes[i].id,to:n.id,port:'yes'}));
 const notices:[Kind,string,number,'yes'|'no',number,number,number,string][]=[
 ['email','報名確認信',1,'yes',100,1,0.1,'活動資訊頁'],['line','活動前提醒',1,'yes',70,2,0.2,'活動入口'],['sms','開場簡訊提醒',1,'yes',80,1,1,'活動入口'],['message','未完成活動電話跟進',2,'no',50,1,0,'重播或再次報名頁']];
 notices.forEach(([kind,name,source,port,reachRate,times,unitCost,destination],i)=>{const n=makeNode(kind,250+i*340,560);n.name=name;n.notice={enabled:true,reachRate,times,unitCost,fixedCost:0,timing:i===0?'immediate':i===3?'after_event':'before_event',hours:i===1?24:i===2?1:i===3?24:0,destination};nodes.push(n);edges.push({id:uid(),from:nodes[source].id,to:n.id,port,kind:'notification'});});
 return {id:uid(),name:'基準情境',nodes,edges,feeRate:2,feeFixed:5,refundRate:0,fixedCost:1000};
}
