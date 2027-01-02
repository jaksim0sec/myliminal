// 편집 모드: 더하기 버튼 + 소품 서랍(바텀시트)
//   톡 누르면 화면 가운데 빈자리에 놓임. 끌면 서랍이 내려가며 손끝을 따라오고, 아래 X에 놓으면 취소
//   새 소품은 DRAWER 목록에 id만 추가하면 칸이 생김 (칸 그림은 실제 모델을 그대로 그림)
const TABS = {
  obj: [
    'mailbox',
    'bulbs',
    'easel',
    'cairn',
    'pendant',
    'blossom',
    'greenhouse',
    'housewin',
    'mural',
    'table',
    'pool',
    'train',
    'camper',
    'lantern',
    'lamp',
    'pot',
    'wish-rail',
    'stone-gate',
    'park-bench',
    'park-lamp',
    'garden-pine',
    'plaza-paving',
    'locks',
    'snowman',
    'desk',
    'board',
    'classwin',
    'locker',
    'door',
    'door-fly',
    'radio',
    'crt',
    'crt-sphere',
    'crt-console',
    'torii',
    'column',
    'arch',
  ],
  build: ['hall', 'room', 'stair', 'wall', 'path'],
  ground: ['sp-meadow', 'sp-water', 'sp-cloud'],
  sky: [],
};
// 쓰임이 있는 물건: 칸 위 동그라미 아이콘
const ROLE = {
  mailbox: ['letter', '쪽지', '#e5534b'],
  cairn: ['stone', '흔적', '#8d8c88'],
  easel: ['pic', '그림', '#3aa076'],
  bulbs: ['pic', '사진', '#3aa076'],
  radio: ['note', '노래', '#7a6ff0'],
  crt: ['play', '영상', '#3f86f2'],
  'crt-sphere': ['play', '영상', '#3f86f2'],
  'crt-console': ['play', '영상', '#3f86f2'],
  'wish-rail': ['letter','소원','#be8d48'],
  locks: ['letter', '쪽지', '#e5534b'],
  mural: ['pic', '그림', '#3aa076'],
  board: ['text', '글', '#3aa076'],
};
// 구조물 카드: 실제로 세워 놓고 찍은 사진 + 한 줄 설명
const ST_CARD = {
    hall: '양옆이 트인 긴 복도',
    room: '큰 창이 난 빈 방',
    stair: '위로 이어지는 계단 길',
    wall: '그은 모양대로 서는 벽',
    path: '문지르면 나는 흙길',
  },
  ST_PIC = {
    hall: asset('structures/hall.jpg'),
    room: asset('structures/room.jpg'),
    stair: asset('structures/stair.jpg'),
    wall: asset('structures/wall.jpg'),
    path: asset('structures/path.jpg'),
  };
const DRAWER = [...TABS.obj, ...TABS.build, ...TABS.ground, 'sp-moon'];
const TRAY_H = 92,
  addBtn = document.getElementById('addBtn'),
  sheet = document.getElementById('sheet'),
  sheetBody = document.getElementById('sheetBody'),
  sheetGrip = document.getElementById('sheetGrip');
function setTab(k) {
  Drawer.tab = k;
  for (const q of Drawer.cells) q.el.style.display = TABS[k].includes(q.id) ? '' : 'none';
  sheetBody.style.display = TABS[k].length ? '' : 'none';
  document.getElementById('skyRow').style.display = k === 'sky' ? 'flex' : 'none';
  sheetBody.scrollLeft = 0;
  sheet.classList.toggle('objs', k === 'obj');
  if (typeof tagApply === 'function') tagApply();
  if (UI.editMode) deckUI();
}
const sheetTabs = document.getElementById('sheetTabs');
const Drawer = { tab: 'obj', open: false, cells: [], press: null, full: true, held: false };
sheetBody.addEventListener('touchmove', e => Drawer.held && e.preventDefault(), { passive: false });
// 물건 서랍: 크게 펴면 한눈에 다 보이는 칸, 접으면 옆으로 넘기는 한 줄
function setFull(o) {
  Drawer.full = o;
  sheet.classList.toggle('full', o);
  if (UI.editMode) deckUI();
}
sheet.classList.add('full');
function setSheet(o) {
  if (o === Drawer.open) return;
  Drawer.open = o;
  if (o) {
    cellStep(true);
    editSelect(null);
  }
  deckUI();
}
function groundFree(p, x, z) {
  if (!inZone(x, z) || H(x, z) < -0.32) return false;
  if (PropTypes.get(p.type).hollow) return true;
  const r = (PropTypes.get(p.type).span || PropTypes.get(p.type).radius) * p.s;
  if (hypot(x - X, z - Z) < r + 0.35) return false;
  if (structHit(x, z, H(x, z))) return false;
  let ok = true;
  for (const o of Props.list)
    if (o.type === 'wall')
      wallNear(o, x, z, r + WALL_T, () => {
        ok = false;
      });
  if (!ok) return false;
  for (const o of Props.list)
    if (
      o !== p &&
      o.type !== 'wall' &&
      !isStruct(o) &&
      !PropTypes.get(o.type).hollow &&
      o.h <= 0.05 &&
      hypot(x - o.x, z - o.z) < (r + (PropTypes.get(o.type).span || PropTypes.get(o.type).radius) * o.s) * 0.92
    )
      return false;
  return true;
}
// (x,z)에서 바깥으로 나선형으로 찾은 첫 빈자리
function freeSpot(p, x, z) {
  for (let i = 0; i < 260; i++) {
    const r = 0.16 * Math.sqrt(i) * 1.6,
      a = i * 2.39996,
      q = [x + r * sin(a), z + r * cos(a)];
    if (groundFree(p, ...q)) return q;
  }
  return null;
}
// 새 물건이 놓일 자리: 보고 있는 곳 바로 앞. 큰 것일수록 조금 더 물러남 (시점이 낮아도 멀리 날아가지 않음)
function placeSpot(def) {
  const [fx0, fz0] = Edit.focus || [X, Z],
    d = clamp((def.hollow ? def.radius + 0.9 : def.span || def.radius) + 0.7, 1.1, 5);
  return [fx0 - sin(yaw) * d, fz0 - cos(yaw) * d];
}
// 하나만 놓는 물건이 이미 있는지, 다 녹은 것처럼 끝난 것 치우기
const oneHeld = type => {
  const d = PropTypes.get(type);
  return !!d.one && Props.list.some(q => q.type === type && !(d.gone && d.gone(q)));
};
function oneClear(p) {
  const d = PropTypes.get(p.type);
  if (d.gone) for (const q of Props.list.filter(q => q !== p && q.type === p.type && d.gone(q))) Props.remove(q);
}
function placeNew(type) {
  const def = PropTypes.get(type);
  if (oneHeld(type)) return def.one;
  Hist.commit();
  const p = Props.add(type, ...placeSpot(def), { yaw: type === 'train' ? yaw + PI / 2 : yaw });
  const q = freeSpot(p, p.x, p.z);
  if (!q) {
    Props.remove(p);
    return '놓을 자리가 없어요. 화면을 조금 옮겨 봐요';
  }
  Props.update(p, { x: q[0], z: q[1] });
  oneClear(p);
  Hist.commit();
  editSelect(p);
  if (def.radius > 1.5) zoom = Math.min(zoom, 0.8); // 큰 것은 다 보이게 살짝 물러남
  return p;
}
// 끄는 손끝이 지평선 가까이 가도 보던 곳에서 너무 멀어지지 않게
function reach(hit, r = 13) {
  if (!hit) return hit;
  const [a, b] = Edit.focus || [X, Z],
    d = hypot(hit.x - a, hit.z - b);
  if (d <= r) return hit;
  const x = a + ((hit.x - a) * r) / d,
    z = b + ((hit.z - b) * r) / d;
  return { x, z, ok: H(x, z) > -0.32 };
}
// 칸에서 손을 떼는 순간 판이 바뀌므로, 같은 터치의 click이 새로 나타난 단추(하나 더·치우기)를 누르지 않게 함
let placedAt = -1e9;
addEventListener(
  'click',
  e => {
    if (performance.now() - placedAt < 450 && e.target.closest('#dock')) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  { capture: true },
);
for (const id of DRAWER) {
  const def = PropTypes.get(id),
    b = document.createElement('div');
  b.className = 'cell';
  b.setAttribute('role', 'button');
  b.setAttribute('aria-label', def.name + ' 놓기');
  b.innerHTML = `<span>${def.name}</span>`;
  sheetBody.appendChild(b);
  const cell = { id, el: b, grow: 1, down: false };
  Drawer.cells.push(cell);
  let d = null;
  if (ROLE[id]) b.insertAdjacentHTML('beforeend', `<div class=tag aria-label="${ROLE[id][1]}">${svgI(ROLE[id][0])}</div>`);
  if (def.wide) {
    cell.still = id === 'column' ? 0 : 0.35;
    cell.tilt = 0.16;
  }
  if (SPACE_CELL[id]) {
    const q = SPACE_CELL[id];
    cell.space = q;
    cell.img = true;
    b.classList.add('pic');
    b.style.backgroundImage = `url(${SPACE_PIC[id]})`;
    b.setAttribute('aria-label', def.name);
    b.onclick = () => {
      Hist.commit();
      setSpace(q.g ? { g: q.g } : { [q.o]: !Space[q.k] });
    };
    continue;
  }
  if (ST_CARD[id]) {
    b.classList.add('st');
    cell.img = true;
    b.style.backgroundImage = ST_PIC[id] ? `url(${ST_PIC[id]})` : '';
    b.innerHTML = `<div><b>${def.name}</b><small>${ST_CARD[id]}</small></div>`;
    b.setAttribute('aria-label', def.name + ' 놓기');
    b.onclick = () => {
      STRUCT[id] ? placeStruct(id) : def.tool();
      deckUI();
    };
    continue;
  }
  if (def.tool) {
    b.onclick = () => {
      def.tool();
      deckUI();
    };
    b.setAttribute('aria-label', def.name + ' 그리기');
    cell.obj = {
      type: id,
      x: 0,
      z: 0,
      y: 0,
      yaw: 0,
      thumb: true,
      meta: def.thumbMeta || (id === 'wall' ? { pts: WALL_L, h: 1.9 } : {}),
    };
    if (STRUCT[id]) {
      cell.tilt = 0.5;
      cell.still = id === 'hall' ? 0.75 : 0.6;
    }
    if (id === 'path') cell.tilt = 0.62;
    continue;
  }
  const pick = (x, y) => {
    if (oneHeld(id)) {
      d = null;
      toast(def.one);
      return;
    }
    const hit = reach(rayGround(x, y - 24));
    Hist.commit();
    document.body.classList.add('carrying');
    d.p = Props.add(id, ...(hit ? [hit.x, hit.z] : placeSpot(def)), { yaw: id === 'train' ? yaw + PI / 2 : yaw });
    d.p._drag = true;
    editSelect(d.p);
  };
  b.addEventListener('pointerdown', e => {
    if (e.button || !Drawer.open) return;
    d = { x: e.clientX, y: e.clientY, p: null, out: false, touch: e.pointerType === 'touch' };
    // 크게 편 서랍에서는 위아래가 넘기기라서, 꾹 눌러서 꺼냄
    if (d.touch && Drawer.full)
      d.tm = setTimeout(() => {
        if (d && !d.p) {
          Drawer.held = d.held = true;
          b.classList.add('held');
        }
      }, 260);
    cell.down = true;
    try {
      b.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  b.addEventListener('pointermove', e => {
    if (!d) return;
    if (!d.p) {
      const up = d.y - e.clientY;
      if (Drawer.full && d.touch) {
        if (!d.held || hypot(e.clientX - d.x, up) < 10) return;
      } else if (up < 12 || up < abs(e.clientX - d.x) * 0.7) return;
      pick(e.clientX, e.clientY);
    } // 옆으로는 넘기기, 위로 끌면 꺼내기
    const r = addBtn.getBoundingClientRect();
    d.out = hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < 48;
    addBtn.classList.toggle('hot', d.out);
    const hit = reach(rayGround(e.clientX, e.clientY - 24));
    if (hit && hit.ok) {
      moveProp(d.p, hit.x, hit.z);
    }
  });
  const end = e => {
    if (!d) return;
    const q = d;
    d = null;
    placedAt = performance.now();
    cell.down = false;
    clearTimeout(q.tm);
    Drawer.held = false;
    b.classList.remove('held');
    document.body.classList.remove('carrying');
    addBtn.classList.remove('hot');
    if (!q.p) {
      if (e.type === 'pointerup' && hypot(e.clientX - q.x, e.clientY - q.y) < 10) {
        const r = placeNew(id);
        if (typeof r === 'string') toast(r);
      }
      return;
    }
    q.p._drag = false;
    if (q.out || e.type !== 'pointerup') {
      Props.remove(q.p);
      editSelect(null);
    } else {
      propTouchShadow(q.p);
      oneClear(q.p);
    }
    Hist.commit();
  };
  b.addEventListener('pointerup', end);
  b.addEventListener('pointercancel', end);
}
{
  const cr = document.getElementById('cloudRange');
  cr.oninput = () => {
    Space.cov = +cr.value;
  };
  cr.onchange = () => {
    Hist.commit();
    setSpace({ c: +cr.value });
    cr.blur();
  };
}
for (const b of sheetTabs.children) b.onclick = () => deckTab(b.dataset.t);
spaceCells();
setTimeout(() => setTab('obj'));
// ---------- 꾸미기 판: 탭(물건·구조·바닥·하늘)은 늘 보이고, 가운데 내용만 바뀜 ----------
//   tray 고르는 줄 / dock 고른 물건 설정 / tool 긋는 중. 물건을 놓거나 고르면 dock, 닫으면 보던 줄로 돌아감
const deckC = document.getElementById('deckC'),
  deckP = { tray: document.getElementById('trayP'), dock, tool: document.getElementById('toolP') };
const toolOn = () => Wall.on || Build.on || Trail.on,
  toolOff = () => {
    setWall(false);
    setBuild(null);
    setTrail(false);
  };
const deckMode = () => (toolOn() ? 'tool' : Edit.sel ? 'dock' : Drawer.open ? 'tray' : '');
let deckH = 0;
// 접히면 단추 다섯 개 폭, 펼치면 넓어지면서 위로 자람
function deckUI() {
  const m = deckMode(),
    full = Math.min(innerWidth - 20, m === 'tray' && Drawer.tab === 'build' ? 790 : 520);
  sheet.style.setProperty('--dw', full - 14 + 'px');
  document.body.classList.toggle('isst', !!Edit.sel && isStruct(Edit.sel));
  for (const k in deckP) deckP[k].classList.toggle('on', k === m);
  document.body.classList.toggle('sheeting', m === 'tray');
  const t = m === 'tray' ? Drawer.tab : m === 'tool' ? 'build' : '';
  for (const b of sheetTabs.children) b.classList.toggle('on', b.dataset.t === t);
  deckH = m ? deckP[m].offsetHeight : 0;
  deckC.style.height = deckH + 'px';
  sheet.style.width = (m ? full : Math.min(full, 5 * 62 + 14)) + 'px';
}
function deckTab(k) {
  if (k === 'me') {
    meOpen();
    return;
  }
  if (k === 'sky') fxUI();
  const same = deckMode() === 'tray' && Drawer.tab === k;
  toolOff();
  editSelect(null);
  if (same) {
    setSheet(false);
    return;
  }
  setTab(k);
  if (!Drawer.open) setSheet(true);
  deckUI();
  if (B3.on && k === 'build') planAll();
}
document.getElementById('toolX').onclick = () => {
  toolOff();
  deckUI();
};
addEventListener('resize', () => {
  if (UI.editMode) deckUI();
});
sheetBody.addEventListener(
  'wheel',
  e => {
    if (abs(e.deltaY) > abs(e.deltaX)) {
      sheetBody.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  },
  { passive: false },
);
// 손잡이를 내리면 닫힘
{
  let y0 = null;
  sheetGrip.addEventListener('pointerdown', e => {
    y0 = e.clientY;
    try {
      sheetGrip.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  sheetGrip.addEventListener('pointermove', e => {
    if (y0 !== null) sheet.style.translate = `0 ${Math.max(0, e.clientY - y0)}px`;
  });
  const up = e => {
    if (y0 === null) return;
    const dy = e.clientY - y0;
    y0 = null;
    sheet.style.translate = '';
    if (Drawer.tab !== 'obj') {
      if (dy > 44 || abs(dy) < 5) setSheet(false);
    } else if (dy < -24) setFull(true);
    else if (dy > 44) Drawer.full ? setFull(false) : setSheet(false);
    else if (abs(dy) < 5) setFull(!Drawer.full);
  };
  sheetGrip.addEventListener('pointerup', up);
  sheetGrip.addEventListener('pointercancel', up);
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') setSheet(false);
});

// ---------- 서랍 칸의 3D 미리보기: 실제 소품 메시를 스튜디오 조명으로 그려 유리 위에 얹음 ----------
const SP = g.createProgram();
compile(
  SP,
  g.VERTEX_SHADER,
  `
layout(location=0)in vec3 pos;layout(location=1)in vec3 col;layout(location=2)in vec3 attr;
uniform float yw,tl,fit,asp,cy;uniform int mode;out vec3 C,N,V;out vec2 U;flat out float k,kr;
void main(){
 if(mode==1){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);U=q;gl_Position=vec4(q,.999,1.);C=N=V=vec3(0);k=kr=0.;return;}
 vec3 n=vec3(0,1,0);if(attr.z<-.5){float q=-attr.z-1.;float ox=floor(q/4096.);vec2 o=vec2(ox,q-ox*4096.)/4095.*2.-1.;n=vec3(o,1.-abs(o.x)-abs(o.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*(step(0.,n.xy)*2.-1.);n=normalize(n);}
 float a=cos(yw),b=sin(yw),e=cos(tl),f=sin(tl);
 mat3 R=mat3(vec3(1,0,0),vec3(0,e,f),vec3(0,-f,e))*mat3(vec3(a,0,-b),vec3(0,1,0),vec3(b,0,a));
 vec3 p=R*vec3(pos.x,pos.y-cy,pos.z);N=R*n;C=col;k=attr.x;kr=attr.y;U=vec2(0);p*=fit;V=vec3(p.xy,p.z-4.);
 gl_Position=vec4(p.x/asp,p.y,-p.z*.2*(1.-p.z*.25),1.-p.z*.25);}`,
);
compile(
  SP,
  g.FRAGMENT_SHADER,
  `
in vec3 C,N,V;in vec2 U;flat in float k,kr;uniform int mode;uniform float asp,press,floorY,time;uniform vec2 px;out vec4 frag;
vec3 bars(vec2 p){int i=int(clamp(floor(p.x*7.),0.,6.));vec3 c[7]=vec3[7](vec3(.75),vec3(.75,.75,0),vec3(0,.75,.75),vec3(0,.75,0),vec3(.75,0,.75),vec3(.75,0,0),vec3(0,0,.75));
 if(p.y>.33)return c[i];if(p.y>.25)return i%2==0?c[6-i]:vec3(.03);return p.x<.18?vec3(0,.13,.3):p.x<.36?vec3(1):p.x<.54?vec3(.2,0,.42):vec3(.04);}
void main(){
 if(mode==1){vec2 h=px*.5,q=abs(U*h)-h+20.*px.x/118.;float r=20.*px.x/118.,d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
  float m=clamp(.5-d,0.,1.),edge=smoothstep(2.6,.4,abs(d+1.2))*(.10+.22*smoothstep(-.6,1.,U.y));
  vec2 s=vec2(U.x*asp,(U.y-floorY)*3.4);float sh=.34*exp(-dot(s,s)*3.2);
  float w=(.13+.09*press)*(.75+.25*U.y)+edge;float al=1.-(1.-w)*(1.-sh);frag=vec4(vec3(w)*(1.-sh),al)*m;return;}
 vec3 n=normalize(N),v=-normalize(V);if(dot(n,v)<0.)n=-n;
 if(k==16.){vec2 q=C.xy*2.-1.;float ds=floor(C.z/10.+.001);vec2 cq=q*(1.+.07*dot(q,q));
  float m=ds>.5&&ds<1.5?1.-smoothstep(.93,.99,max(abs(q.x),abs(q.y))):1.-smoothstep(-.015,.015,length(max(abs(cq)-vec2(.76,.72)+(ds>1.5?.1:0.),0.))-(ds>1.5?.23:.13));
  vec3 im=bars(clamp(cq/vec2(.9,.86)*.5+.5,0.,1.));frag=vec4(im*1.25*(1.-.16*dot(q,q))*m+vec3(.03)+.5*pow(max(dot(reflect(-v,n),normalize(vec3(-.4,.8,.5))),0.),60.),1.);return;}
 float metal=kr<1.5&&k==13.?1.:0.,rough=kr<1.5?.3:kr<3.5?.9:kr<4.5?.42:.7;
 vec3 L=normalize(vec3(-.5,.85,.75));float nl=max(dot(n,L),0.),nv=max(dot(n,v),0.);vec3 h=normalize(L+v);
 vec3 env=mix(vec3(.42,.42,.4),vec3(.78,.86,.95),n.y*.5+.5);float sp=pow(max(dot(n,h),0.),mix(140.,10.,rough))*(1.2-rough);
 vec3 F=mix(vec3(.04),C,metal);
 vec3 c=C*(1.-metal)*(env*.62+vec3(1.,.96,.9)*nl*.72)+(F+(1.-F)*pow(1.-nv,5.))*(env*(.35+.6*(1.-rough))+sp*1.3)+C*metal*.22;
 if(kr>5.5&&kr<6.5)c=C*1.35;if(kr>10.5&&kr<11.5)c=mix(C,mix(C,vec3(1.),.75)*1.3,pow(nv,1.7));if(kr>11.5&&kr<12.5)c=mix(vec3(.03,.04,.05),vec3(.62,.74,.84),pow(1.-nv,1.6));
 frag=vec4(c/(1.+max(max(c.r,max(c.g,c.b))-1.,0.)),1.);}`,
);
link(SP);
const SU = Object.fromEntries(
  ['yw', 'tl', 'fit', 'asp', 'cy', 'mode', 'press', 'floorY', 'time', 'px'].map(k => [k, g.getUniformLocation(SP, k)]),
);
// 칸 그림은 한 번만 구워서 보통 그림으로 둠. 옆으로 넘길 때 3D를 다시 그리지 않으므로 넘김이 화면 렌더와 상관없이 매끈함
//   켠 뒤 한가할 때 하나씩 굽고, 그 전에 꾸미기를 열면 열 때 남은 것을 마저 구움
const BAKE_N = 256;
let dkMS, dkC, dkD, dkR, dkT;
function cellBake(q) {
  const n = BAKE_N,
    TL = q.tilt || 0.3,
    def = PropTypes.get(q.id),
    m = q.obj
      ? propMesh(q.obj)
      : propMesh({ type: q.id, meta: def.meta.cable ? Object.assign({}, def.meta, { cable: false }) : def.meta });
  q.img = true;
  if (!dkMS) {
    dkMS = g.createFramebuffer();
    dkR = g.createFramebuffer();
    dkC = g.createRenderbuffer();
    dkD = g.createRenderbuffer();
    dkT = g.createRenderbuffer();
    const s = Math.min(4, g.getParameter(g.MAX_SAMPLES));
    g.bindRenderbuffer(g.RENDERBUFFER, dkC);
    g.renderbufferStorageMultisample(g.RENDERBUFFER, s, g.RGBA8, n, n);
    g.bindRenderbuffer(g.RENDERBUFFER, dkD);
    g.renderbufferStorageMultisample(g.RENDERBUFFER, s, g.DEPTH_COMPONENT16, n, n);
    g.bindRenderbuffer(g.RENDERBUFFER, dkT);
    g.renderbufferStorage(g.RENDERBUFFER, g.RGBA8, n, n);
    g.bindFramebuffer(g.FRAMEBUFFER, dkMS);
    g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, dkC);
    g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, dkD);
    g.bindFramebuffer(g.FRAMEBUFFER, dkR);
    g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, dkT);
  }
  // 가는 안테나는 칸 밖으로 살짝 나가도 되게, 몸통 기준 크기에 조금만 반영
  let y1 = 0,
    rr = 0;
  for (let j = 0; j < m.pos.length; j += 3) {
    y1 = Math.max(y1, m.pos[j + 1]);
    rr = Math.max(rr, hypot(m.pos[j], m.pos[j + 2]));
  }
  if (def.antennaH) y1 = lerp(def.height, y1, 0.45);
  rr = def.wide ? rr * 0.94 : Math.min(rr, def.radius * 1.08);
  // 위로 길게 뻗은 줄 같은 것은 볼 만한 구간(def.frame)만 담음
  const [f0, f1] = def.frame || [0, y1];
  const hh = ((f1 - f0) / 2) * cos(TL) + rr * sin(TL),
    fit = Math.min(0.9 / hh, 0.9 / rr) * (def.wide ? 0.94 : 1);
  g.bindFramebuffer(g.FRAMEBUFFER, dkMS);
  g.viewport(0, 0, n, n);
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
  g.disable(g.BLEND);
  g.enable(g.DEPTH_TEST);
  g.useProgram(SP);
  g.uniform1f(SU.time, 2);
  g.uniform1f(SU.tl, TL);
  g.uniform1f(SU.asp, 1);
  g.uniform1i(SU.mode, 0);
  g.uniform1f(SU.yw, q.still === undefined ? -0.42 : q.still || 0.3);
  g.uniform1f(SU.fit, fit);
  g.uniform1f(SU.cy, (f0 + f1) / 2);
  draw(m);
  if (m.raw && m.raw.make && !m.raw.on) m.raw.A = null; // 놓기 전까지는 재료를 들고 있지 않음
  g.bindFramebuffer(g.READ_FRAMEBUFFER, dkMS);
  g.bindFramebuffer(g.DRAW_FRAMEBUFFER, dkR);
  g.blitFramebuffer(0, 0, n, n, 0, 0, n, n, g.COLOR_BUFFER_BIT, g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER, dkR);
  const a = new Uint8Array(n * n * 4);
  g.readPixels(0, 0, n, n, g.RGBA, g.UNSIGNED_BYTE, a);
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  const im = new ImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = ((n - 1 - y) * n + x) * 4,
        j = (y * n + x) * 4,
        al = a[i + 3];
      if (!al) continue;
      for (let k = 0; k < 3; k++) im.data[j + k] = Math.min(255, (a[i + k] * 255) / al);
      im.data[j + 3] = al;
    }
  const k = document.createElement('canvas');
  k.width = k.height = n;
  k.getContext('2d').putImageData(im, 0, 0);
  k.className = 'pv';
  q.el.insertBefore(k, q.el.firstChild);
}
let bakeT = 0;
function cellStep(all) {
  if (!all && (++bakeT % 5 || bakeT < 90 || motion > 0.05)) return;
  for (const q of Drawer.cells)
    if (!q.img) {
      cellBake(q);
      if (!all) break;
    }
}
// 판을 옆으로 넘기는 동안에는 뒤의 3D를 천천히 그려서 손가락에 양보함
let flickT = -1e9;
for (const id of ['sheetBody', 'selChips', 'mePal'])
  document.getElementById(id).addEventListener(
    'scroll',
    () => {
      flickT = performance.now();
    },
    { passive: true },
  );
