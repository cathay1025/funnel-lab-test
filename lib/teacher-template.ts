import {makeNode,uid,isNotice,labels,type FlowNode,type Edge,type Kind,type Scenario} from './model.ts';
export function makeTeacherTemplate():Scenario{
const nodes:FlowNode[]=[],edges:Edge[]=[];
function n(kind:Kind,name:string,x:number,y:number,notes:string,rate=100){const a=makeNode(kind,x,y);Object.assign(a,{name,notes,rate});nodes.push(a);return a;}
function link(a:FlowNode,b:FlowNode,port:Edge['port']='yes',kind:Edge['kind']='flow'){edges.push({id:uid(),from:a.id,to:b.id,port,kind});}
const a=n('traffic','01 看見教師講座招生內容',60,100,'Facebook／IG／LINE／Email 導流；不同來源加 UTM，人工觀察來源名單。');a.visitors=2000;a.cpc=5;
const b=n('content','02 瀏覽講座介紹與報名頁',450,100,'WordPress 銷售頁；追蹤瀏覽及報名按鈕點擊。範例假設 50% 進入填表。',50);
const c=n('lead','03 填寫報名資料',840,100,'Jotform：姓名、電話、Email、教師身分、主要需求與場次。標籤：新報名／場次日期／主要需求。',40);
const d=n('content','04 報名完成與領取禮物',1230,100,'顯示報名成功、LINE 加好友及行事曆按鈕。用內容頁承接主流程，避免終點型感謝頁中斷後續。');
const e=n('content','05 加入 LINE（選擇性）',1620,100,'加入官方帳號、領取教師工具包並詢問需求。此節點不扣除未加 LINE 的報名者；LINE 通知可聯繫率另設 70%。標籤：已加LINE／已領禮物。');
const f=n('webinar','12 Zoom 教師講座',2010,100,'投票、回答問題與方案介紹；紀錄出席、停留與提問。Y=完成講座，N=未完成，包含未出席及中途離開，不能當作精準未出席名單。',50);f.event={completionRate:80,capacity:0,fixedCost:1000,perPersonCost:0,location:'Zoom 連結（待填）',schedule:'講座日期待定，19:30，台北時間'};
const g=n('content','13 填寫下一步意向',2400,100,'為避免重複計入新名單，使用內容頁表示既有名單意向分流。Jotform 意向表：想參加／想諮詢／考慮中／目前不適合。範例將 Y 定為高意向，N 合併考慮中與低意向。',30);
const h=n('sales','15 課後諮詢與方案追蹤',2790,100,'課後 1～7 天依需求安排電話與個別答疑，寄送 FAQ、案例與期限提醒；人工標籤：追蹤中／已預約／待付款。',50);
const i=n('checkout','17 完成付款',3180,100,'範例課程 NT$12,000，交付成本每人 NT$2,000；付款後停止招生追蹤。僅試算，不實際收款。');i.price=12000;i.cost=2000;
const j=n('thanks','17 成交與入班',3570,100,'確認付款與入班資訊；標籤：已成交／已付款。');
[a,b,c,d,e,f,g,h,i,j].slice(1).forEach((v,k)=>link(nodes[k],v));
let count=0;
function notice(kind:Kind,name:string,source:FlowNode,port:Edge['port'],timing:NonNullable<FlowNode['notice']>['timing'],hours:number,dest:string,notes:string,times=1,reach=100){const k=count++;const z=n(kind,name,60+(k%10)*390,650+Math.floor(k/10)*450,notes);z.notice={enabled:true,reachRate:reach,times,unitCost:kind==='sms'?1:kind==='line'?.2:kind==='email'?.1:10,fixedCost:0,timing,hours,destination:dest};link(source,z,port,'notification');}
for(const [step,title,timing,hours,kinds] of [
['06','報名確認與完整資訊','immediate',0,['email','sms']],
['07','課前案例與暖身問題','before_event',96,['line','email']],
['08','確認是否出席','before_event',24,['line','email']],
['09','今晚三項收穫提醒','before_event',3,['line','email']],
['10','Zoom 進場連結','before_event',.5,['line','email','sms']]] as const)for(const kind of kinds)notice(kind,step+' '+title,c,'yes',timing,hours,'講座資訊／Zoom 入口（待填）','依原圖規劃；出席回覆、退訂與已成交排除需實際執行時另做分群。目前通知僅估算次數與費用。',1,kind==='line'?70:100);
for(const kind of ['line','sms'] as const)notice(kind,'11 開始後 10 分鐘催入場',f,'no','after_start',1/6,'Zoom 入口（待填）','原圖只通知尚未進場者。目前以未完成活動人數作估算代理，可能包含早退者；時間為相對活動開始 10 分鐘，需人工安排。',1,kind==='line'?70:100);
for(const kind of ['line','email'] as const)notice(kind,'14 課後 30 分鐘高意向跟進',g,'yes','after_event',.5,'諮詢預約／方案頁（待填）','原圖為結束後 30～60 分鐘依出席狀況分流；此為高意向示例。',1,kind==='line'?70:100);
for(const kind of ['line','email','message'] as const)notice(kind,'15 課後 1～7 天追蹤',g,'yes','after_event',24,'預約與 FAQ（待填）','Email、LINE 各估 3 次；電話估 1 通。實務須排除已付款／退訂者；此處為固定量試算。',kind==='message'?1:3,kind==='line'?70:100);
for(const kind of ['line','email','sms'] as const)notice(kind,'16 未出席關懷與下一場',f,'no','after_event',24,'講座重播／下場報名（待填）','原圖為未出席挽回；目前未完成分支也含早退者，為成本估算代理。回流不加入本場營收，避免重複計算。',1,kind==='line'?70:100);
for(const kind of ['email','line'] as const)notice(kind,'17 付款確認與入班資訊',j,'yes','immediate',0,'課程入口（待填）','實際上需由付款成功事件觸發；本範例不串接金流或發送。',1,kind==='line'?70:100);
for(const [src,title] of [[g,'18 考慮中／低意向培育'],[h,'18 未成交長期培育']] as const)for(const kind of ['email','line'] as const)notice(kind,title,src,'no','after_event',168,'教師資源與下次聯絡（待填）','依價格、時間等未成交原因提供適量內容，不再密集推銷。僅估算一次培育通知，不模擬未來成交。',1,kind==='line'?70:100);
const s:Scenario={id:uid(),name:'教師講座招生示範（假設值）',nodes,edges,feeRate:2,feeFixed:5,refundRate:0,fixedCost:2000};

 s.learning={goal:'規劃教師講座招生，從報名到課程成交與後續培育',target:400,budget:10000};
 for(const node of nodes){node.task={tool:isNotice(node.kind)?labels[node.kind]:node.kind==='webinar'?'Zoom':node.kind==='lead'?'Jotform':node.kind==='content'?'WordPress／Jotform':'待選擇',owner:'',status:'draft',task:node.notes,audience:isNotice(node.kind)?(node.name.startsWith('11')?'尚未進場者（試算暫以未完成活動估算）':node.name.startsWith('16')?'未出席者（試算含提早離場，需另分群）':'依來源分支名單'):'',message:isNotice(node.kind)?'':'',stopWhen:isNotice(node.kind)?'已取消或退訂；招生提醒另排除已付款者':'',execution:'manual'};if(node.notice&&['before_event','after_event','after_start'].includes(node.notice.timing))node.notice.eventId=f.id;}
 const main=nodes.filter(n=>!isNotice(n.kind));main.forEach((n,k)=>{const row=Math.floor(k/3),column=k%3;n.x=60+(row%2?2-column:column)*390;n.y=100+row*400;});
 nodes.filter(n=>isNotice(n.kind)).forEach((n,k)=>{n.y=1750+Math.floor(k/10)*400;});
 return s;
}
