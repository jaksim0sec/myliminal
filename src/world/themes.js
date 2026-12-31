// Versioned authored layouts. The same placement records are used by the official world and the editor.
// A theme is not a background: it selects the terrain profile, vegetation, objects and atmospheric defaults.
const THEMES = [
  {id:'meadow',name:'바람의 들판',note:'풀잎과 들꽃 사이에 놓인 작은 공간',hour:10.2,cov:.47,seed:77},
  {id:'lake',name:'새벽의 호숫가',note:'잔잔한 물과 부두 옆의 푸른 새벽',hour:5.8,cov:.22,seed:191},
  {id:'garden',name:'노을빛 정원',note:'꽃나무, 돌길과 아늑한 정원',hour:17.7,cov:.31,seed:405},
  {id:'cloud',name:'구름 위의 섬',note:'하늘 한가운데 떠 있는 조용한 쉼터',hour:14.7,cov:.76,seed:829},
  {id:'winter',name:'겨울의 숲',note:'침엽수와 눈, 온기 있는 불빛',hour:18.2,cov:.32,seed:2027},
];
const themeProp = (id,x,y,s=1,r=0,m={},z=0) => ({id,x,y,s,r,m,...(z?{z}:{})});
const themeSpace = (id,g='meadow',c=.4,n=0) => themeProp('space',0,0,1,0,{v:2,g,c,n,th:id,tv:1});
const themePath = (pts,w=.9) => themeProp('path',0,0,w,0,{pts});
function themeLayout(id) {
  const def=THEMES.find(t=>t.id===id)||THEMES[0];
  const common=[themeProp('mailbox',1.9,-2.7),themeProp('easel',-2.5,-3.4),themeProp('radio',-2.5,-1.8)];
  if(id==='lake') return [themeSpace(id,'meadow',def.cov,1), ...common,
    themePath([[0,3],[0,-2],[-1,-6],[-2,-9]],.8),
    themeProp('park-bench',-3,-6,1,Math.PI*.7),themeProp('park-lamp',2.6,-6),themeProp('wish-rail',3.2,-9,1,0),themeProp('lantern',-1,-7,1.2),themeProp('blossom',-5,-4,1.1),themeProp('pool',5,-3,1.1,Math.PI/2)];
  if(id==='garden') return [themeSpace(id,'meadow',def.cov), ...common,
    themePath([[0,3],[0,-5],[0,-10]],1),themePath([[-5,-7],[0,-7],[5,-7]],.85),
    themeProp('stone-gate',0,-4.7,.8),themeProp('blossom',-4,-7,1.1),themeProp('blossom',4,-7,1.1,0,{c:1}),
    themeProp('park-bench',-3,-9,1,.4),themeProp('park-bench',3,-9,1,-.4),themeProp('park-lamp',-2,-5),themeProp('park-lamp',2,-5),
    themeProp('pool',0,-13,1.2),themeProp('greenhouse',6,-13,.85),themeProp('pot',-1.7,-6,1.2)];
  if(id==='cloud') return [themeSpace(id,'cloud',def.cov,1),...common,
    themeProp('housewin',0,-7,1.2),themeProp('bulbs',0,-4.5,1.4),themeProp('park-bench',-3,-6),themeProp('park-bench',3,-6,1,-.25),
    themeProp('lantern',2,-6,2),themeProp('blossom',-6,-8,.8),themeProp('door-fly',3,-9,1,0,{to:'/world/main',tn:'새해의 언덕'})];
  if(id==='winter') return [themeSpace(id,'meadow',def.cov,1),...common,
    themePath([[0,3],[0,-2],[.5,-7],[2,-10]],.8),themeProp('garden-pine',-2.9,-4.5,1.25,0,{snow:1}),themeProp('garden-pine',3.1,-4.8,1.35,0,{snow:1}),
    themeProp('garden-pine',-6,-8,1.2,0,{snow:1}),themeProp('garden-pine',5,-9,1.35,0,{snow:1}),themeProp('housewin',1.5,-12,1.3,0),
    themeProp('park-lamp',-1.7,-6),themeProp('park-lamp',2.5,-7),themeProp('snowman',-2,-8,1),themeProp('park-bench',-4,-6),themeProp('wish-rail',-2.5,-10,1.05,.25),themeProp('bulbs',0,-8.5,1.3)];
  return [themeSpace('meadow','meadow',def.cov),...starterLayout(),themeProp('park-bench',-5,-5),themeProp('park-lamp',5,-5)];
}
// 18 real 96-slot fixtures, 1,728 individually selectable locks. Separate walks flank the main overlook.
function plazaLayout() {
  const a=[themeSpace('plaza','meadow',.37,1),
    themePath([[0,10],[0,-1],[-1.5,-5],[0,-9],[0,-15],[0,-20],[0,-27]],1.4),
    themePath([[-10,-14],[-6,-17],[0,-18],[6,-17],[10,-14]],1.15),
    themePath([[-12,-24],[0,-24],[12,-24]],1.5),
    themeProp('stone-gate',0,-3,1.15),themeProp('stone-gate',0,-17,1.45),
    themeProp('blossom',-5,-10,1.65),themeProp('blossom',5,-10,1.65,0,{c:1}),
    themeProp('pool',0,-10,1.08,0),
    themeProp('greenhouse',9,-8,1.03,Math.PI/2),themeProp('table',9,-8,1,Math.PI/2,{w:1,st:true}),themeProp('lantern',9,-8,1,0,{},.8),
    themeProp('table',9,-5.8,.85,Math.PI/2,{w:1,st:true}),themeProp('pot',7,-5,.8),
    themeProp('housewin',-9,-9,1.1,Math.PI/2),themeProp('bulbs',-9,-6,1.5,Math.PI/2),
    themeProp('park-bench',-8,-6,1.2,Math.PI/2),themeProp('park-bench',6,-12,1.2,-Math.PI/2),
    themeProp('park-bench',-6,-13,1.2,Math.PI/2),themeProp('park-bench',0,-21,1.1,0),
    themeProp('board',-3.2,-1,1.05,0,{tx:'2027\n새해의 언덕'}),themeProp('garden-pine',-4.8,-1,1.2),themeProp('garden-pine',4.8,-1,1.3),themeProp('garden-pine',-10,-2,1.3),themeProp('garden-pine',10,-1,1.5),themeProp('garden-pine',-13,-13,1.65),themeProp('garden-pine',13,-14,1.5),
    themeProp('garden-pine',-17,-21,1.65),themeProp('garden-pine',17,-21,1.65),
    themeProp('door',-3,1,1.15,.4,{to:'/',tn:'내 공간으로'}),
  ];
  for(const z of [-2,-7,-14,-20]) for(const x of [-3.2,3.2]) a.push(themeProp('park-lamp',x,z,1.1));
  for(const [x,z] of [[-8,-18],[8,-18],[-13,-19],[13,-19],[-5,-25],[5,-25]]) a.push(themeProp('park-bench',x,z,1.1,Math.PI),themeProp('pot',x+1.1,z,.85));
  for(let z=-27;z<=-21;z+=3)for(let x=-12;x<=12;x+=3)a.push(themeProp("plaza-paving",x,z));
  const rails=[];
  for(let i=0;i<8;i++) rails.push([-10.5+i*3,-29,0]);
  for(let i=0;i<5;i++) { rails.push([-14,-17-i*2.5,Math.PI/2]); rails.push([14,-17-i*2.5,-Math.PI/2]); }
  rails.forEach(([x,z,r],i)=>a.push(themeProp('wish-rail',x,z,1.35,r,{fid:'plaza-'+String(i+1).padStart(2,'0')})));
  return a;
}
function themeTerrain(id) {
  const t=THEMES.find(q=>q.id===id);
  const next=id==='plaza'?'plaza':t?.id||'meadow';
  if (TerrainTheme.id===next) return;
  TerrainTheme.id=next; TerrainTheme.seed=t?.seed||2027;
  for(const tile of tiles.values()) freeTile(tile);
  tiles.clear();
  wildSpawned.clear(); Props.wild=[];
}
