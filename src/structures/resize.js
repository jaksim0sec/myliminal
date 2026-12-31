// Intersect the frozen camera ray with the horizontal plane of the touched handle.
// This intentionally differs from rayGround: slopes and elevated stair handles
// must not participate in changing the length of a structural footprint.
function resizePlaneHit(ray, y) {
  const {o,d}=ray;
  if(![...o,...d,y].every(Number.isFinite)||Math.abs(d[1])<.00001)return null;
  const t=(y-o[1])/d[1];
  if(t<0||t>300)return null;
  return [o[0]+d[0]*t,o[2]+d[2]*t];
}
// Gesture-relative resizing: the opposite edge stays anchored in world space.
// Snap only the delta, never the original dimension (which may be freely scaled).
function resizeStructurePatch(a,hit,type){
  if(!hit?.every(Number.isFinite))return null;
  const dx=hit[0]-a.hit[0],dz=hit[1]-a.hit[1],
    cs=Math.cos(a.o.yaw),sn=Math.sin(a.o.yaw),
    u=cs*dx-sn*dz,v=sn*dx+cs*dz;
  let x=0,z=0,meta;
  if(a.sx){
    const lim={hall:[1.1,4.5],room:[1.3,5.5],stair:[1.1,4.5]}[type];
    if(!lim)return null;
    const w=Math.max(lim[0],Math.min(lim[1],a.W+Math.round(u*a.sx*2)/4));
    x=(w-a.W)*a.sx;meta={w};
  }else if(type==='room'){
    const L=Math.max(4,Math.min(18,a.L*2+Math.round(v*a.sz)));
    z=(L/2-a.L)*a.sz;meta={l:L};
  }else{
    if(!Number.isFinite(a.per)||a.per<=0)return null;
    const n=Math.max(1,Math.min(type==='stair'?5:8,a.n+Math.round(v*a.sz/a.per)));
    z=(n*a.per/2-a.L)*a.sz;meta={n};
  }
  const patch={x:a.o.x+cs*x+sn*z,z:a.o.z-sn*x+cs*z,meta};
  return [patch.x,patch.z,...Object.values(meta)].every(Number.isFinite)?patch:null;
}
