export function boundedZoom(value:number){return Math.max(10,Math.min(160,Math.round(value)));}
export function movedGroup(positions:Record<string,{x:number,y:number}>,dx:number,dy:number){
 const points=Object.values(positions);if(!points.length)return {};
 const x=Math.max(20-Math.min(...points.map(p=>p.x)),Math.min(4800-Math.max(...points.map(p=>p.x)),dx));
 const y=Math.max(70-Math.min(...points.map(p=>p.y)),Math.min(2800-Math.max(...points.map(p=>p.y)),dy));
 return Object.fromEntries(Object.entries(positions).map(([id,p])=>[id,{x:p.x+x,y:p.y+y}]));
}
