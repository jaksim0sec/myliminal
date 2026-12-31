// Actual hangable objects. Static rail and lock mesh are separate, so count is never baked into a model.
const WISH_CAP=96, WISH_COLORS=[0xbb914f,0xbbc4c6,0xb47652,0xb75659,0xdea2af,0x87aeb8,0x789a7a,0xb2a4c8,0xe4c078,0x344c55];
const WISH_SHAPES=['heart','square','round','vintage','ribbon'];
const wishHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
// 12 columns × 8 rows on real horizontal wires. Slight depth stagger avoids coincident surfaces.
// These same coordinates drive scene selection, preview, and server-persisted slot positions.
function wishSlot(slot){
  const row=Math.floor(slot/12),col=slot%12;
  return [-.88+col*.16,1.082-row*.108,.044+((col+row)%2)*.018];
}
function wishModel(q,light=false,opening=0){
  const [x,y,z]=wishSlot(q.slot),c=WISH_COLORS[q.color]??WISH_COLORS[0],
    r=.08*(hashI(q.slot+1,83)-.5),cs=cos(r),sn=sin(r),sz=.061;
  const P0=(a,b,d=0)=>[x+(a*cs-b*sn)*sz,y+(a*sn+b*cs)*sz,z+d];
  const rim=t=>{
    const s=sin(t),v=cos(t);
    if(q.shape==='heart'||q.shape==='ribbon')return [s**3,.73*v-.29*cos(2*t)-.12*cos(3*t)-.04*cos(4*t)];
    if(q.shape==='round')return [.94*s,.91*v];
    if(q.shape==='vintage')return [.86*Math.sign(s)*abs(s)**.51,.86*Math.sign(v)*abs(v)**.64];
    return [.88*Math.sign(s)*abs(s)**.25,.79*Math.sign(v)*abs(v)**.32];
  };
  MATR=q.color<3?1:4;
  const sec=light?[[.02,-.015],[1,-.012],[1,.013],[.02,.016]]:[[.01,-.018],[.78,-.018],[1,-.012],[1,.006],[.91,.014],[.65,.018],[.01,.018]];
  surface((t,b)=>{
    const f=b*(sec.length-1),k=Math.min(sec.length-2,Math.floor(f)),w=lerp(sec[k][0],sec[k+1][0],f-k),p=rim(-t);
    return P0(p[0]*w,p[1]*w-.1,lerp(sec[k][1],sec[k+1][1],f-k));
  },light?12:24,sec.length-1,c);
  MATR=1;
  const hoop=[];
  for(let i=0;i<= (light?6:12);i++){
    const a=i/(light?6:12)*PI;
    // opening splits right end outward before the lock clicks onto its wire.
    hoop.push(P0(cos(a)*.43 + opening*.45*(1-i/(light?6:12)),.31+sin(a)*.86+opening*.2*(1-i/(light?6:12)),-.013));
  }
  sweep(hoop,.0062,0xc1c8c9,light?5:8);
  MATR=3;
  if(!light){
    lathe2(P0(0,-.25,.0184),[0,0,1],[[.012,0],[.008,.0015],[.003,.0015]],0xe5cf9c,12);
    ball(...P0(0,-.26,.019),.004,.006,.001,0x2d2e2c,8);
    quad(P0(0,-.37,.019),[.0027,0,0],[0,.005,0],0x2d2e2c);
    if(q.shape==='ribbon') {
      MATR=4;ball(...P0(-.32,.32,.022),.017,.008,.004,0xf7ddd2,10);ball(...P0(.09,.32,.022),.017,.008,.004,0xf7ddd2,10);
    }
  }
}
function buildWishRail(){
  buildLocks({empty:true});
  withKit(()=>{MATR=1; for(let row=0;row<8;row++){
    const y=wishSlot(row*12)[1]+.066;
    tube([-1.045,y,0],[1.045,y,0],.006,.006,0x9ba5a0,8);
  }});
}
const WishState={by:new Map(),counts:new Map(),total:0,last:0,queue:[],loading:new Set(),summary:false,ready:false,preview:null,anim:null};
function wishWorld(){return WORLD.official?'@main':Net.name||Home.name;}
const wishPath=(fid='',tail='')=>'wishes/'+encodeURIComponent(wishWorld())+(fid?'/'+fid:'')+(tail?'/'+tail:'');
function wishInit(p){
  const fid=p.meta.fid;
  if(WORLD.official ? !/^plaza-(0[1-9]|1[0-8])$/.test(fid) : !/^[a-f0-9]{24}$/.test(fid)||Props.list.some(q=>q.type==='wish-rail'&&q.meta.fid===fid)) p.meta.fid=wishHex(12);
}
function wishData(fid){return WishState.by.get(fid);}
function wishSet(fid,locks){
  let d=WishState.by.get(fid);
  const key=JSON.stringify(locks);
  if(d?.key===key)return;
  if(d?.mesh)g.deleteBuffer(d.mesh[0]);
  if(d?.low)g.deleteBuffer(d.low[0]);
  d={key,locks:locks.slice().sort((a,b)=>a.slot-b.slot),mesh:null,low:null};
  WishState.by.set(fid,d);
  WishState.counts.set(fid,locks.length);
  WishState.total=[...WishState.counts.values()].reduce((a,b)=>a+b,0);
  WishState.queue=WishState.queue.filter(x=>x!==fid);
  WishState.queue.push(fid);
  if (typeof wishUIRefresh==='function')wishUIRefresh(fid);
}
async function wishFetch(fid){
  if(!Net.on||!wishWorld()||WORLD.preview||WishState.loading.has(fid))return;
  WishState.loading.add(fid);
  try{
    const r=await api('GET',wishPath(fid));
    if(r.ok)wishSet(fid,r.j.locks||[]);
  }catch(_){}
  finally{WishState.loading.delete(fid);}
}
async function wishSummary(){
  if(!Net.on||!wishWorld()||WORLD.preview||WishState.summary)return;
  WishState.summary=true;
  try{
    const r=await api('GET',wishPath());
    if(r.ok){
      const prev=new Map(WishState.counts);
      WishState.counts=new Map(r.j.fixtures.map(x=>[x.fixture,x.n]));
      WishState.total=r.j.total;WishState.ready=true;
      for(const p of Props.list) if(p.type==='wish-rail'&&hypot(p.x-X,p.z-Z)<28){
        const fid=p.meta.fid;
        const n=WishState.counts.get(fid)||0;
        if(!n){wishSet(fid,[]);continue;}
        if(!wishData(fid)||prev.get(fid)!==n) wishFetch(fid);
      }
    }
  }catch(_){}
  finally{WishState.summary=false;}
}
function wishMesh(locks,low){
  const old=A;A=[];
  try{withKit(()=>{for(const q of locks)wishModel(q,low);});return mesh(A);}
  finally{A=old;}
}
function wishFrame(ms){
  if(!Net.on||!wishWorld()||WORLD.preview||document.hidden)return;
  if(ms-WishState.last>15000||!WishState.last){
    WishState.last=ms;wishSummary();
    // Details that changed without changing the count (moderation etc.) also refresh near the player.
    for(const p of Props.list)if(p.type==='wish-rail'&&hypot(p.x-X,p.z-Z)<12)wishFetch(p.meta.fid);
  }
  const p=Props.list.find(p=>p.type==='wish-rail'&&hypot(p.x-X,p.z-Z)<28&&WishState.ready&&(WishState.counts.get(p.meta.fid)||0)>0&&!wishData(p.meta.fid)&&!WishState.loading.has(p.meta.fid)&&!p._wishT);
  if(p){p._wishT=ms;wishFetch(p.meta.fid);}
  const fid=WishState.queue.shift(),d=wishData(fid);
  if(d&&d.locks.length) {
    // Build one packed batch per frame, independent of the static mesh cache.
    d.low=wishMesh(d.locks,true);
    if(d.locks.length<=36)d.mesh=wishMesh(d.locks,false);
    else WishState.queue.push('detail:'+fid);
  } else if(fid?.startsWith('detail:')){
    const q=wishData(fid.slice(7));if(q?.locks.length&&!q.mesh)q.mesh=wishMesh(q.locks,false);
  }
}
function wishDraw(p,flat){
  plainDraw(p);
  const d=wishData(p.meta.fid),dist=hypot(p.x-X,p.z-Z);
  if(d?.low)draw(!flat&&dist<7&&d.mesh?d.mesh:d.low);
  if(flat)return;
  const q=WishState.anim?.fid===p.meta.fid?WishState.anim:WishState.preview?.fid===p.meta.fid?WishState.preview:null;
  if(q){
    const a=WishState.anim===q?clamp((performance.now()-q.start)/720):0;
    if(a>=1){if(q===WishState.anim){if(q.mesh)g.deleteBuffer(q.mesh[0]);WishState.anim=null;}return;}
    const k=[q.slot,q.shape,q.color,Math.round((1-a)*8)].join();
    if(q.key!==k){
      if(q.mesh)g.deleteBuffer(q.mesh[0]);const old=A;A=[];
      try{withKit(()=>wishModel(q,false,1-a));q.mesh=mesh(A);q.key=k;}finally{A=old;}
    }
    if(q.mesh)draw(q.mesh);
  }
}
registerProp({id:'wish-rail',name:'소원 자물쇠 난간',cat:'func',radius:.6,span:1.05,height:1.4,wide:true,scale:[.7,1.8],meta:{fid:''},init:wishInit,variant:()=>'',build:buildWishRail,paint:wishDraw,solid:lineSolid(-1,1,0,.1)});
