import {isNotice,uid} from './model.ts';
import type {Scenario,Edge} from './model.ts';
import {graphError} from './engine.ts';
/** Replace only the selected notifications' incoming links, atomically. */
export function bindNotices(s:Scenario,ids:string[],source:string,port:Edge['port']){
 const from=s.nodes.find(n=>n.id===source);
 if(!from||isNotice(from.kind)||!ids.length||ids.some(id=>!s.nodes.some(n=>n.id===id&&isNotice(n.kind))))throw new Error('請選擇流程步驟與通知');
 if(port==='no'&&['traffic','thanks'].includes(from.kind))throw new Error('這個步驟只有 Y 分支');
 const targets=new Set(ids);
 const edges:Edge[]=[...s.edges.filter(e=>!targets.has(e.to)),...Array.from(targets,id=>({id:uid(),from:source,to:id,port,kind:'notification' as const}))];
 const issue=graphError(s.nodes,edges);if(issue)throw new Error(issue);
 return edges;
}
