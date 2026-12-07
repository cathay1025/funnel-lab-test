import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zoomAt,bindCanvasPinch,type CanvasView} from '../lib/canvas-gestures.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('pinch preserves pointer anchor after panning and scrolling, including zoom limits',()=>{
 const view={zoom:65,pan:{x:120,y:-50}},anchor={x:321,y:175},scroll={x:400,y:90};
 for(const factor of [.01,.5,1,2,100]){const next=zoomAt(view,factor,anchor,scroll);const world={x:(anchor.x+scroll.x-view.pan.x)/.65,y:(anchor.y+scroll.y-view.pan.y)/.65};near(world.x*next.zoom/100+next.pan.x,anchor.x);near(world.y*next.zoom/100+next.pan.y,anchor.y);assert.ok(next.zoom>=10&&next.zoom<=160);}
 assert.equal(zoomAt(view,NaN,anchor,scroll),view);
});
class Board extends EventTarget {scrollLeft=120;scrollTop=70;clientHeight=500;getBoundingClientRect(){return {left:20,top:30,width:800,height:500};}}
function event(type:string,props:object){return Object.assign(new Event(type,{cancelable:true}),props);}
test('native pinch listener cancels browser zoom, accumulates tiny deltas and leaves scrolling untouched',()=>{
 const board=new Board();let view:CanvasView={zoom:65,pan:{x:0,y:0}},updates=0;
 const off=bindCanvasPinch(board as unknown as HTMLElement,()=>view,next=>{view=next;updates++;});
 const normal=event('wheel',{ctrlKey:false,deltaY:100});board.dispatchEvent(normal);assert.equal(normal.defaultPrevented,false);assert.equal(updates,0);
 const pinch=event('wheel',{ctrlKey:true,deltaY:-.1,deltaMode:0,clientX:320,clientY:230});board.dispatchEvent(pinch);assert.equal(pinch.defaultPrevented,true);assert.ok(view.zoom>65&&view.zoom<66);assert.equal(board.scrollLeft,0);assert.equal(board.scrollTop,0);
 for(let i=0;i<30;i++)board.dispatchEvent(event('wheel',{ctrlKey:true,deltaY:-.1,deltaMode:0,clientX:320,clientY:230}));assert.ok(view.zoom>67);
 board.dispatchEvent(event('wheel',{ctrlKey:true,deltaY:1,deltaMode:1,clientX:320,clientY:230}));assert.ok(view.zoom<65);
 off();const after=view.zoom;board.dispatchEvent(event('wheel',{ctrlKey:true,deltaY:-30,deltaMode:0,clientX:320,clientY:230}));assert.equal(view.zoom,after);
});
test('Safari cumulative scales do not double-apply and coexist with wheel without duplication',()=>{
 const board=new Board();let view:CanvasView={zoom:50,pan:{x:0,y:0}};const off=bindCanvasPinch(board as unknown as HTMLElement,()=>view,v=>view=v);
 board.dispatchEvent(event('gesturestart',{scale:1}));board.dispatchEvent(event('gesturechange',{scale:1.2,clientX:320,clientY:230}));near(view.zoom,60);
 board.dispatchEvent(event('wheel',{ctrlKey:true,deltaY:-30,deltaMode:0,clientX:320,clientY:230}));near(view.zoom,60);
 board.dispatchEvent(event('gesturechange',{scale:1.4,clientX:320,clientY:230}));near(view.zoom,70);
 board.dispatchEvent(event('gestureend',{}));board.dispatchEvent(event('gesturestart',{scale:1}));board.dispatchEvent(event('gesturechange',{scale:.5,clientX:320,clientY:230}));near(view.zoom,35);off();
});
