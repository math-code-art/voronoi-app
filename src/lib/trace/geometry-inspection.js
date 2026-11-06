// Connections already used by Lens; no triangulation is performed here.
export function recordedTriangleOffsets(t) {
  const tri=t.geometry.triangles,points=t.geometry.trianglePoints,offsets=[];
  if(!tri||!points)return offsets;
  for(let i=0;i+2<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    if(a<0||b<0||c<0||a===b||a===c||b===c||Math.max(a,b,c)*2+1>=points.length)continue;
    const area=(points[b*2]-points[a*2])*(points[c*2+1]-points[a*2+1])-(points[b*2+1]-points[a*2+1])*(points[c*2]-points[a*2]);
    if(Number.isFinite(area)&&area!==0)offsets.push(i);
  }
  return offsets;
}
export const recordedTriangleCount=t=>recordedTriangleOffsets(t).length;
