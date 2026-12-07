import {workspaceSchema,uid,type Workspace} from './model.ts';
import {graphError} from './engine.ts';

/** Validate the entire backup before changing any current project. */
export function mergeBackup(current:Workspace, raw:unknown):Workspace {
 if(!raw||typeof raw!=='object'||!('format' in raw)||raw.format!=='funnel-tw-v1'||!('data' in raw))throw new Error('請選擇本工具匯出的備份');
 const data=workspaceSchema.parse(raw.data);
 for(const s of [...data.projects.flatMap(p=>p.scenarios),...data.templates.map(t=>t.scenario)]){
  const error=graphError(s.nodes,s.edges);if(error)throw new Error(error);
 }
 if(current.projects.length+data.projects.length>100||current.templates.length+data.templates.length>50)throw new Error('匯入後會超過專案或模板數量上限，未匯入');
 const merged=structuredClone(current);
 for(const original of data.projects){const p=structuredClone(original);p.id=uid();p.name=p.name.slice(0,96)+'（匯入）';merged.projects.push(p);merged.active=p.id;}
 for(const t of data.templates)merged.templates.push({...structuredClone(t),id:uid()});
 return workspaceSchema.parse(merged);
}
