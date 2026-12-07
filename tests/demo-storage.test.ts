import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDemoRequest,STORAGE_KEY} from '../lib/demo-storage.ts';
import {initialWorkspace} from '../lib/model.ts';
const memory=()=>{const data=new Map<string,string>();return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)}}};
const put=(data:unknown,version:number)=>({method:'PUT',body:JSON.stringify({data,version})});
test('separate browser stores never expose each other, and reload preserves data',async()=>{
 const a=memory(),b=memory(),api=createDemoRequest(a),work=initialWorkspace();
 assert.equal((await api('/api/workspace',put(work,0))).status,200);
 assert.deepEqual((await (await createDemoRequest(a)('/api/workspace')).json()).data,work);
 assert.equal((await (await createDemoRequest(b)('/api/workspace')).json()).data,null);
});
test('stale tab and invalid imports cannot overwrite saved projects',async()=>{
 const store=memory(),api=createDemoRequest(store),work=initialWorkspace();
 await api('/api/workspace',put(work,0));const original=store.getItem(STORAGE_KEY);
 assert.equal((await api('/api/workspace',put(work,0))).status,409);
 assert.equal((await api('/api/workspace',put({projects:[]},1))).status,503);
 assert.equal(store.getItem(STORAGE_KEY),original);
});
test('storage failures do not claim successful saving; member APIs unavailable',async()=>{
 const api=createDemoRequest({getItem:()=>null,setItem:()=>{throw Error('quota')}});
 assert.equal((await api('/api/workspace',put(initialWorkspace(),0))).status,503);
 assert.equal((await api('/api/admin/workspace')).status,404);
 assert.deepEqual(await (await api('/api/templates')).json(),{templates:[]});
});
