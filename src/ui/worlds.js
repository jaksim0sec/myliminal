// Theme selection uses the real scene behind the sheet, not static background swaps.
const wu=id=>document.getElementById(id);
const ThemeUI={selected:'meadow',on:false};
function themePreview(id) {
  ThemeUI.selected=id;
  const t=THEMES.find(q=>q.id===id)||THEMES[0];
  Props.load(themeLayout(t.id));
  flow.value='0';flow.onchange();hour=t.hour;todTarget=null;timeRange.value=hour;WORLD.timeSet=true;
  Fx.on=t.id==='winter'?'snow':'';Fx.first=true;
  X=-.54;Z=3;HY=floorAt(X,Z);cx=X;cz=Z;vx=vz=0;
  targetYaw=yaw=0;targetTilt=tilt=.3;zoom=.83;rangeF=range=17.9;
  stream(true);fxUI();Hist.reset();timeUI();
  wu('themeDescription').textContent=t.note;
  for(const b of wu('themeChoices').children){const on=b.dataset.id===t.id;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));}
}
function themeOpen(){
  if(!WORLD.themePending||WORLD.guest||ThemeUI.on)return;
  ThemeUI.on=true;document.body.classList.add('themeChoosing');
  wu('themePicker').hidden=false;
  const list=wu('themeChoices');list.replaceChildren();
  for(const t of THEMES){
    const b=document.createElement('button');b.type='button';b.dataset.id=t.id;b.setAttribute('role','option');
    b.textContent=t.name;b.onclick=()=>themePreview(t.id);list.appendChild(b);
  }
  themePreview(ThemeUI.selected);
}
wu('themeConfirm').onclick=()=>{
  if(!ThemeUI.on)return;
  ThemeUI.on=false;WORLD.themePending=false;wu('themePicker').hidden=true;document.body.classList.remove('themeChoosing');
  Props.save();Hist.reset();coachStart();worldAssetPending();
};
function worldUiBoot(){
  document.body.classList.toggle('official',WORLD.official);
  if(WORLD.official){document.title='새해의 언덕 · MyLiminal';wu('worldPortal').querySelector('span').textContent='2027 소원 자물쇠';}
  if(WORLD.themePending&&!First.on)themeOpen();
  if(!WORLD.themePending)worldAssetPending();
}
function worldUiFrame(ms) {
  if(WORLD.official){
    const n=WishState.total;
    const remaining=Math.max(0,Math.ceil((Date.UTC(2026,11,31,15)-Date.now())/1000));
    const clock=wu('worldCountdown');
    if(remaining){const h=Math.floor(remaining/3600),m=Math.floor(remaining%3600/60),s=remaining%60;clock.textContent='새해까지 '+[h,m,s].map(x=>String(x).padStart(2,'0')).join(':');}
    else clock.textContent='Happy New Year · 2027';
    const text='2027 소원 자물쇠 · '+n.toLocaleString()+'개';
    if(wu('worldPortal').querySelector('span').textContent!==text)wu('worldPortal').querySelector('span').textContent=text;
    const title=wu('worldWishCount');
    const label=!WishState.ready?'소원을 불러오는 중…':n?'지금까지 '+n.toLocaleString()+'개의 소원':'올해의 첫 소원을 기다려요';
    if(title.textContent!==label)title.textContent=label;
  }
}
function worldMenuOpen(){
  if(!Net.on)return toast('온라인에서 공식 월드를 열 수 있어요');
  visitSettle();openSheet('worldMenu');
  wu('worldEnter').textContent=WORLD.official?'소원 난간으로':'찾아가기';
  wu('worldCountdown').hidden=!WORLD.official;
  wu('worldHome').textContent=homeMine()?'내 공간으로':'내 공간 만들기';
}
wu('worldPortal').onclick=worldMenuOpen;
wu('pfWorld').onclick=worldMenuOpen;
wu('worldMenuX').onclick=closeSheet;
wu('worldHome').onclick=()=>{location.href=homeMine()?'/'+encodeURIComponent(Home.name):'/';};
wu('worldEnter').onclick=()=>{
  if(!WORLD.official){location.href='/world/main';return;}
  const p=Props.list.filter(p=>p.type==='wish-rail').sort((a,b)=>((WishState.counts.get(a.meta.fid)||0)>=WISH_CAP?1:0)-((WishState.counts.get(b.meta.fid)||0)>=WISH_CAP?1:0)||hypot(a.x-X,a.z-Z)-hypot(b.x-X,b.z-Z))[0];
  if(!p)return;
  closeSheet();X=p.x+sin(p.yaw)*1.6;Z=p.z+cos(p.yaw)*1.6;cx=X;cz=Z;HY=floorAt(X,Z);
  vx=vz=0;targetYaw=yaw=p.yaw;targetTilt=tilt=.22;zoom=2;lastCam=performance.now();stream(true);wishOpen(p);
};
wu('worldShare').onclick=async()=>{
  const url=location.origin+'/world/main',title='2027 · 새해의 언덕';
  if(navigator.share){try{await navigator.share({title,text:'같이 새해 소원을 걸자',url});return;}catch(e){if(e.name==='AbortError')return;}}
  await copyText(url,'초대 링크를 복사했어요');
};
wu('worldExplore').onclick=async()=>{
  const box=wu('worldDiscovery'),status=wu('worldDiscoveryStatus'),cards=wu('worldDiscoveryCards');
  box.hidden=false;status.textContent='공개된 공간을 찾는 중…';cards.replaceChildren();
  try{
    const r=await api('GET','discover');if(!r.ok)throw Error();
    status.textContent=r.j.spaces.length?'공개에 동의한 공간만 보여요.':'아직 공개된 공간이 없어요.';
    for(const w of r.j.spaces){
      const a=document.createElement('a');a.className='worldTile';a.href='/'+encodeURIComponent(w.name);
      const im=document.createElement('img');im.loading='lazy';im.alt='';im.src=w.cover?'/og/'+encodeURIComponent(w.name)+'.jpg?v='+encodeURIComponent(w.cover):'/field.jpg';
      const b=document.createElement('b');b.textContent=w.title;const p=document.createElement('small');p.textContent=w.desc||'/'+w.name;
      a.append(im,b,p);cards.append(a);
    }
  }catch(_){status.textContent='목록을 가져오지 못했어요. 다시 눌러 주세요.';}
};
function worldAssetOpen(p){
  wu('worldAssetName').textContent=PropTypes.get(p.type).name;
  wu('worldAssetAdd').onclick=()=>worldAssetCopy(p);
  openSheet('worldAsset');
}
wu('worldAssetClose').onclick=closeSheet;
function worldAssetCopy(p){
  const m={...p.meta};delete m.fid;
  jset('meadow-pending-prop',{type:p.type,meta:m,s:p.s});
  location.href=homeMine()?'/'+encodeURIComponent(Home.name):'/';
}
function worldAssetPending(){
  if(WORLD.guest||WORLD.themePending)return;
  const d=jget('meadow-pending-prop',null);if(!d||!PropTypes.has(d.type))return;
  try{
    const def=PropTypes.get(d.type);
    let spot=null;
    for(let k=0;k<36;k++){
      const r=3+Math.floor(k/12)*2,ang=(k%12)*T/12;
      const x=X+sin(ang)*r,z=Z+cos(ang)*r;
      if(groundFree({type:d.type,s:d.s||1},x,z)){spot=[x,z];break;}
    }
    if(!spot){toast('꾸미기에서 소품을 골라 놓아 주세요');return;}
    Hist.commit();Props.add(d.type,...spot,{meta:d.meta,s:d.s});Hist.commit();Props.save();toast(def.name+'을 내 공간에 가져왔어요');
  }finally{try{localStorage.removeItem('meadow-pending-prop');}catch(_){}}
}
// Personal discovery consent: independent of search indexing, always off for old/new worlds until explicitly enabled.
const disc=wu('hDiscover');
disc.onclick=()=>{
  if(WORLD.guest)return;
  Home.discover=!Home.discover;homeSave();netDirty();
  disc.classList.toggle('on',!!Home.discover);disc.setAttribute('aria-checked',String(!!Home.discover));
};
const WishUI={p:null,slot:-1,shape:'heart',color:0,request:'',busy:false,device:'',read:null,saveCam:null};
function wishDevice(){
  if(WishUI.device)return WishUI.device;
  const old=jget('meadow-wish-device','');
  WishUI.device=/^[a-f0-9]{32}$/.test(old)?old:wishHex(16);jset('meadow-wish-device',WishUI.device);
  return WishUI.device;
}
function wishClearPreview(){
  if(WishState.preview?.mesh)g.deleteBuffer(WishState.preview.mesh[0]);
  WishState.preview=null;
}
function wishPreview(){
  wishClearPreview();
  if(!WishUI.p||WishUI.slot<0||WishUI.read)return;
  WishState.preview={fid:WishUI.p.meta.fid,shape:WishUI.shape,color:WishUI.color,slot:WishUI.slot};
}
function wishError(s){wu('wishStatus').textContent=s;}
function wishGrid(){
  const p=WishUI.p;if(!p)return;
  const d=wishData(p.meta.fid),items=new Map((d?.locks||[]).map(q=>[q.slot,q])),grid=wu('wishSlots');
  grid.replaceChildren();
  wu('wishCount').textContent=(d?items.size:'…')+' / '+WISH_CAP+'개 · 난간';
  for(let i=0;i<WISH_CAP;i++){
    const b=document.createElement('button'),q=items.get(i);b.type='button';b.className='wishSlot'+(q?' filled':'')+(i===WishUI.slot?' selected':'');
    b.setAttribute('aria-label',q?(q.visible?('소원 '+(q.engraving||i+1)):'비공개 자물쇠 '+(i+1)):'빈 위치 '+(i+1));b.setAttribute('aria-pressed',String(i===WishUI.slot));
    if(q){b.style.setProperty('--lock-color','#'+WISH_COLORS[q.color].toString(16).padStart(6,'0'));b.dataset.shape=q.shape;}
    b.onclick=()=>q?wishRead(q):wishSelect(i);
    b.disabled=!d;grid.append(b);
  }
  wu('wishHang').disabled=WishUI.busy||!d||WishUI.slot<0||items.has(WishUI.slot);
}
function wishUIRefresh(fid){
  if(WishUI.p?.meta.fid===fid&&Sheets.id==='wishSheet'){
    const d=wishData(fid);if(!WishUI.read&&!d?.locks.some(q=>q.slot===WishUI.slot)&&WishUI.slot<0){const taken=new Set(d?.locks.map(q=>q.slot));WishUI.slot=Array.from({length:WISH_CAP},(_,i)=>i).find(i=>!taken.has(i))??-1;wishPreview();}
    wishGrid();
  }
}
function wishSelect(slot){
  WishUI.slot=slot;WishUI.read=null;WishUI.request=wishHex(16);
  wu('wishInfo').hidden=true;wu('wishForm').hidden=false;
  wishError('');wishGrid();wishPreview();
}
function wishOpen(p){
  if(WORLD.preview)return toast('실제 공간에서 소원을 걸 수 있어요');
  if(!wishWorld()||!Net.on){toast('먼저 내 공간 주소를 만들어 주세요');return;}
  WishUI.p=p;WishUI.slot=-1;WishUI.read=null;WishUI.request=wishHex(16);WishUI.busy=false;
  WishUI.shape='heart';WishUI.color=0;wu('wishEngrave').value='';wu('wishMessage').value='';wu('wishVisible').checked=false;
  wu('wishInfo').hidden=true;wu('wishForm').hidden=false;
  wu('wishCopy').hidden=!WORLD.official;
  wishError('위치를 고르고 소원을 남겨요.');
  WishUI.saveCam={yaw:targetYaw,tilt:targetTilt,zoom};
  // Face the actual rail, as close as the existing follow-camera allows without teleporting from a visit.
  targetYaw=yaw+wrapA(p.yaw-yaw);targetTilt=.24;zoom=1.4;lastCam=performance.now();
  wishDevice();wishGrid();wishSwatches();visitSettle();
  openSheet('wishSheet',()=>{
    wishClearPreview();
    const c0=WishUI.saveCam;if(c0){targetYaw=c0.yaw;targetTilt=c0.tilt;zoom=c0.zoom;}
    WishUI.p=null;WishUI.read=null;
  });
  wishUIRefresh(p.meta.fid);wishFetch(p.meta.fid);
}
function wishSwatches(){
  const types=wu('wishTypes'),colors=wu('wishColors');types.replaceChildren();colors.replaceChildren();
  ['하트','사각','원형','빈티지','리본'].forEach((name,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.className=WishUI.shape===WISH_SHAPES[i]?'on':'';
    b.onclick=()=>{WishUI.shape=WISH_SHAPES[i];wishSwatches();wishPreview();};types.append(b);
  });
  WISH_COLORS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.style.background='#'+c.toString(16).padStart(6,'0');b.className=WishUI.color===i?'on':'';b.setAttribute('aria-label','색 '+(i+1));b.onclick=()=>{WishUI.color=i;wishSwatches();wishPreview();};colors.append(b);});
}
async function wishRead(q){
  const p=WishUI.p;WishUI.slot=q.slot;WishUI.read=q;wishClearPreview();wishGrid();wu('wishForm').hidden=true;wu('wishInfo').hidden=false;
  wu('wishEngraving').textContent='자물쇠';wu('wishText').textContent='불러오는 중…';wu('wishReport').hidden=true;wu('wishRemove').hidden=true;
  const r=await api('POST',wishPath(p.meta.fid,'read/'+q.id),{device:wishDevice()}).catch(()=>null);
  if(WishUI.p!==p||WishUI.read!==q)return;
  if(!r?.ok){wu('wishText').textContent='소원을 읽지 못했어요.';return;}
  wu('wishEngraving').textContent=r.j.engraving||'2027년의 소원';
  wu('wishText').textContent=r.j.visible||r.j.mine?(r.j.wish||'각인만 남긴 자물쇠예요.'):'비공개 소원이에요.';
  wu('wishReport').hidden=!r.j.visible||r.j.mine;
  wu('wishRemove').hidden=!(r.j.mine||mineOnline());
}
wu('wishHang').onclick=async()=>{
  const p=WishUI.p;if(!p||WishUI.busy||WishUI.slot<0||!wishData(p.meta.fid))return;
  const b={device:wishDevice(),request:WishUI.request,slot:WishUI.slot,shape:WishUI.shape,color:WishUI.color,engraving:wu('wishEngrave').value,wish:wu('wishMessage').value,visible:wu('wishVisible').checked};
  if(!b.wish.trim()&&!b.engraving.trim())return wishError('소원이나 각인을 적어 주세요.');
  WishUI.busy=true;wishError('난간에 자물쇠를 거는 중…');wishGrid();
  const r=await api('POST',wishPath(p.meta.fid),b).catch(()=>null);
  WishUI.busy=false;
  if(!r?.ok){
    if(WishUI.p===p){wishError(r?.code===409?'누군가 먼저 이 위치에 걸었어요. 다른 자리를 골라 주세요.':r?.code===429?'오늘은 소원을 충분히 남겼어요.':'저장하지 못했어요. 다시 시도해 주세요.');wishGrid();wishFetch(p.meta.fid);}
    return;
  }
  wishClearPreview();WishState.anim={...r.j.lock,fid:p.meta.fid,start:performance.now()};
  if(WishUI.p===p){closeSheet();wishError('');}
  setTimeout(()=>{
    const q=wishData(p.meta.fid)?.locks||[];wishSet(p.meta.fid,[...q.filter(x=>x.id!==r.j.lock.id&&x.slot!==r.j.lock.slot),r.j.lock]);wishFetch(p.meta.fid);
    okay('소원을 걸었어요');
  },750);
};
wu('wishReport').onclick=async()=>{
  const p=WishUI.p,q=WishUI.read;if(!p||!q)return;
  if(!confirm('이 공개 소원을 신고할까요?'))return;
  const r=await api('POST',wishPath(p.meta.fid,'report/'+q.id),{}).catch(()=>null);wishError(r?.ok?'신고했어요.':'신고하지 못했어요.');
};
wu('wishRemove').onclick=async()=>{
  const p=WishUI.p,q=WishUI.read;if(!p||!q||!confirm('이 자물쇠를 빼면 소원 기록도 삭제돼요. 계속할까요?'))return;
  const r=await api('POST',wishPath(p.meta.fid,'remove/'+q.id),{device:wishDevice()},mineOnline()).catch(()=>null);
  if(r?.ok){wishSet(p.meta.fid,(wishData(p.meta.fid)?.locks||[]).filter(x=>x.id!==q.id));wishSelect(q.slot);wishError('자물쇠를 뺐어요.');}
  else wishError('삭제할 수 없어요.');
};
wu('wishCopy').onclick=()=>{if(WishUI.p)worldAssetCopy(WishUI.p);};
wu('wishClose').onclick=closeSheet;
for(const id of ['wishSheet','worldMenu','worldAsset'])gripClose(wu(id).querySelector('.grip'),wu(id),closeSheet);
