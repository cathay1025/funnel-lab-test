import type {Workspace} from './model';
export type Member={userId:string;name:string;email:string;contact:string;role:string;status:string;planId:string;expiresAt:string|null;note:string;renewalRequested:number;createdAt:string;lastSeen:string;revision:number};
export type Plan={id:string;name:string;projectLimit:number;scenarioLimit:number;templateLimit:number;revision:number};
export const defaultPlans:Plan[]=[{id:'basic',name:'基本會員',projectLimit:3,scenarioLimit:3,templateLimit:3,revision:0},{id:'pro',name:'進階會員',projectLimit:20,scenarioLimit:12,templateLimit:20,revision:0}];
export const adminPlan:Plan={id:'admin',name:'管理者',projectLimit:100,scenarioLimit:12,templateLimit:50,revision:0};
export function memberState(m:Member,now=Date.now()){if(m.role==='admin')return 'active';if(m.status!=='active')return m.status;if(m.expiresAt&&Date.parse(m.expiresAt)<=now)return 'expired';return 'active';}
export const statusLabels:Record<string,string>={active:'使用中',pending:'待開通',suspended:'已停權',expired:'已到期'};
export function canReadWorkspace(m:Member,now=Date.now()){return ['active','expired'].includes(memberState(m,now));}
export function workspaceLimitError(next:Workspace,previous:Workspace|null,plan:Plan):string|null{
 if(next.projects.filter(p=>!p.archived).length>Math.max(plan.projectLimit,previous?.projects.filter(p=>!p.archived).length||0))return `此方案最多 ${plan.projectLimit} 個專案（不含已刪除）；請先刪除不需要的專案或申請升級。`;
 for(const p of next.projects){const old=previous?.projects.find(x=>x.id===p.id);if(p.scenarios.length>Math.max(plan.scenarioLimit,old?.scenarios.length||0))return `每個專案最多 ${plan.scenarioLimit} 個情境。`;}
 if(next.templates.length>Math.max(plan.templateLimit,previous?.templates.length||0))return `此方案最多 ${plan.templateLimit} 個個人模板。`;
 return null;
}
