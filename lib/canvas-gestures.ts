export type CanvasView={zoom:number;pan:{x:number;y:number}};
type Point={x:number;y:number};
/** Keep the world point under the pointer fixed, folding scroll into the pan. */
export function zoomAt(view:CanvasView,factor:number,anchor:Point,scroll:Point):CanvasView{
 if(!Number.isFinite(factor)||factor<=0)return view;
 const zoom=Math.max(10,Math.min(160,view.zoom*factor)),ratio=zoom/view.zoom;
 return {zoom,pan:{x:anchor.x-(anchor.x+scroll.x-view.pan.x)*ratio,y:anchor.y-(anchor.y+scroll.y-view.pan.y)*ratio}};
}
type GestureEvent=Event&{scale:number;clientX?:number;clientY?:number};
export function bindCanvasPinch(board:HTMLElement,getView:()=>CanvasView,apply:(view:CanvasView)=>void){
 let gestureScale:number|null=null;
 const anchor=(x?:number,y?:number)=>{const r=board.getBoundingClientRect();return {x:typeof x==='number'?Math.max(0,Math.min(r.width,x-r.left)):r.width/2,y:typeof y==='number'?Math.max(0,Math.min(r.height,y-r.top)):r.height/2};};
 const update=(factor:number,x?:number,y?:number)=>{if(!Number.isFinite(factor)||factor<=0)return;const next=zoomAt(getView(),factor,anchor(x,y),{x:board.scrollLeft,y:board.scrollTop});board.scrollLeft=0;board.scrollTop=0;apply(next);};
 // Chromium emits ctrl+wheel for trackpad pinching. Leave ordinary scrolling alone.
 const wheel=(event:WheelEvent)=>{if(!event.ctrlKey)return;event.preventDefault();if(gestureScale!==null)return;const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?board.clientHeight:1);update(Math.exp(-Math.max(-100,Math.min(100,pixels))*.01),event.clientX,event.clientY);};
 // Safari exposes gesture events instead; scale is cumulative within a gesture.
 const start=(raw:Event)=>{const e=raw as GestureEvent;e.preventDefault();gestureScale=Number.isFinite(e.scale)&&e.scale>0?e.scale:1;};
 const change=(raw:Event)=>{if(gestureScale===null)return;const e=raw as GestureEvent;e.preventDefault();if(!Number.isFinite(e.scale)||e.scale<=0)return;update(e.scale/gestureScale,e.clientX,e.clientY);gestureScale=e.scale;};
 const end=(e:Event)=>{if(gestureScale!==null)e.preventDefault();gestureScale=null;};
 board.addEventListener('wheel',wheel,{passive:false});
 board.addEventListener('gesturestart',start,{passive:false});board.addEventListener('gesturechange',change,{passive:false});board.addEventListener('gestureend',end,{passive:false});
 return ()=>{board.removeEventListener('wheel',wheel);board.removeEventListener('gesturestart',start);board.removeEventListener('gesturechange',change);board.removeEventListener('gestureend',end);};
}
