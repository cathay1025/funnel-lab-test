import {isEvent,isNotice,eventSettings,noticeSettings,taskSettings,type Scenario,type FlowNode} from './model.ts';
export const taskStatus={draft:'待規劃',ready:'規劃完成',done:'已演練'};
export function noticeEvent(s:Scenario,n:FlowNode){const id=noticeSettings(n).eventId;const events=s.nodes.filter(x=>isEvent(x.kind));return id?events.find(x=>x.id===id):events.length===1?events[0]:undefined;}
export function scheduledTime(s:Scenario,n:FlowNode):number|null{
 const v=noticeSettings(n);if(v.timing==='immediate'||v.timing==='after')return null;
 const e=noticeEvent(s,n);if(!e)return null;const settings=eventSettings(e),date=v.timing==='after_event'?settings.endAt:settings.startAt;if(!date)return null;
 const ms=Date.parse(date+'+08:00');if(!Number.isFinite(ms))return null;return ms+(v.timing==='before_event'?-1:1)*v.hours*3600000;
}
export function planningIssues(s:Scenario){const issues:{nodeId?:string;text:string}[]=[];
 if(!s.learning?.goal.trim())issues.push({text:'先寫下這次漏斗要達成的目標'});
 if(!s.nodes.some(n=>n.kind==='traffic'))issues.push({text:'缺少流量入口'});
 if(!s.nodes.some(n=>['checkout','phone'].includes(n.kind)))issues.push({text:'尚未規劃成交節點；名單型漏斗可略過'});
 for(const n of s.nodes){const t=taskSettings(n);if(!t.owner.trim())issues.push({nodeId:n.id,text:n.name+'：尚未指定負責人'});
 if(isEvent(n.kind)){const e=eventSettings(n);if(!e.startAt||!e.endAt)issues.push({nodeId:n.id,text:n.name+'：請設定開始與結束時間'});else if(e.endAt<=e.startAt)issues.push({nodeId:n.id,text:n.name+'：結束時間須晚於開始'});}
 if(isNotice(n.kind)&&noticeSettings(n).enabled){if(!s.edges.some(e=>e.to===n.id&&e.kind==='notification'))issues.push({nodeId:n.id,text:n.name+'：缺少通知來源'});if(!t.message.trim())issues.push({nodeId:n.id,text:n.name+'：通知文案待填'});if(!t.stopWhen.trim())issues.push({nodeId:n.id,text:n.name+'：請寫下停止通知條件'});if(['before_event','after_event','after_start'].includes(noticeSettings(n).timing)&&scheduledTime(s,n)===null)issues.push({nodeId:n.id,text:n.name+'：尚未綁定有效活動時間'});}}
 return issues;
}
export function visibleNodeIds(s:Scenario,expanded:string[],all=false){return new Set(s.nodes.filter(n=>!isNotice(n.kind)||all||!s.edges.some(e=>e.to===n.id)||s.edges.some(e=>e.to===n.id&&expanded.includes(e.from))).map(n=>n.id));}
