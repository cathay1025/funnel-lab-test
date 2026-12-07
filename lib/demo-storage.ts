import {workspaceSchema} from './model.ts';
export const STORAGE_KEY='personal-brand-funnel-public-test-v1';
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
type Lock=<T>(operation:()=>T)=>Promise<T>;
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
export function createDemoRequest(storage:StorageLike,lock:Lock=async operation=>operation()){
 return async function request(path:string,init?:RequestInit):Promise<Response>{
  if(path==='/api/templates')return json({templates:[]});
  if(path!=='/api/workspace')return json({error:'公開測試版不提供此會員功能。'},404);
  try{
   const operation=()=>{
    const raw=storage.getItem(STORAGE_KEY);
    const current=raw?JSON.parse(raw):{version:0,data:null};
    if(!Number.isInteger(current.version)||current.version<0)throw Error('本機備份格式不正確，請保留資料並回報問題。');
    if(current.data)workspaceSchema.parse(current.data);
    if(!init?.method||init.method==='GET')return json(current);
    if(init.method!=='PUT')return json({error:'不支援此操作'},405);
    const incoming=JSON.parse(String(init.body));
    if(incoming.version!==current.version)return json({error:'另一個分頁已更新資料。請先匯出本機備份，再載入瀏覽器版本。'},409);
    const data=workspaceSchema.parse(incoming.data);
    const next={data,version:current.version+1};
    storage.setItem(STORAGE_KEY,JSON.stringify(next));
    return json({version:next.version});
   };
   return init?.method==='PUT'?await lock(operation):operation();
  }catch(error){
   return json({error:error instanceof Error&&error.message.includes('本機備份')?error.message:'瀏覽器資料讀寫失敗；請勿清除資料，先下載備份。可能是儲存空間不足、資料格式錯誤，或瀏覽器禁止儲存。'},503);
  }
 };
}
export async function demoRequest(path:string,init?:RequestInit){
 try{
  const lock:Lock=operation=>navigator.locks?navigator.locks.request(STORAGE_KEY,operation):Promise.resolve(operation());
  return createDemoRequest(window.localStorage,lock)(path,init);
 }catch{return json({error:'此瀏覽器禁止本機儲存，請使用一般瀏覽模式。'},503);}
}
