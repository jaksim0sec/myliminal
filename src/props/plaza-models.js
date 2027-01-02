// Reusable civic furniture: beveled dark bronze, weathered stone, warm timber, evergreen.
function buildStoneGate(){
  withKit(()=>{
    MATR=3;
    const stone=0xc9c1ac, dark=0xaaa497;
    for(const sg of [-1,1]){
      obox([sg*1.36,.1,0],[.37,0,0],[0,.1,0],[0,0,.36],dark);
      for(let i=0;i<7;i++) obox([sg*1.36,.24+i*.33,0],[.27,0,0],[0,.158,0],[0,0,.26],i%3===0?0xc1b7a4:stone);
      obox([sg*1.36,2.49,0],[.34,0,0],[0,.11,0],[0,0,.31],dark);
    }
    for(let i=0;i<15;i++){
      const a=(i+.5)*PI/15,inner=1.09,outer=1.63,rr=(outer+inner)/2;
      const n=[cos(a),sin(a),0],t=[-sin(a),cos(a),0];
      obox([rr*n[0],2.55+rr*n[1],0],v3add([0,0,0],t,.139),v3add([0,0,0],n,.27),[0,0,.26],i===7?0xd5c5a3:stone);
    }
    MATR=1;
    for(const sg of [-1,1]) for(const y of [.27,2.28]) obox([sg*1.36,y,.277],[.21,0,0],[0,.016,0],[0,0,.012],0x6d6b5e);
    MATR=6;
    for(const sg of [-1,1]) ball(sg*1.36,1.75,.291,.09,.14,.06,0xffcd86,12);
  });
}
function buildParkBench(){
  withKit(()=>{
    MATR=1;
    for(const s of [-1,1]){
      sweep([[s*.82,.02,-.23],[s*.82,.12,-.22],[s*.82,.42,-.07],[s*.82,.46,.23],[s*.82,.06,.27]],.035,0x454a43,8);
      sweep([[s*.82,.47,-.2],[s*.82,.76,-.29],[s*.82,.92,-.33]],.035,0x454a43,8);
      sweep([[s*.82,.49,.23],[s*.82,.69,.22],[s*.82,.71,-.2]],.027,0x454a43,8);
    }
    MATR=5;
    for(let j=0;j<5;j++) obox([0,.48,-.24+j*.112],[1,0,0],[0,.032,0],[0,0,.049],j%2?0xb18c64:0xc19d73);
    for(let j=0;j<4;j++) obox([0,.59+j*.115,-.24-j*.02],[1,0,0],[0,.048,-.009],[0,.01,.023],j%2?0xb18c64:0xc19d73);
    for(const s of [-1,1]) for(let j=0;j<5;j++) {MATR=1;screw([s*.82,.516,-.24+j*.112],[0,1,0],.014);}
  });
}
function buildParkLamp(){
  withKit(()=>{
    MATR=1;const iron=0x46504d;
    lathe(0,0,0,[[.23,0],[.23,.05],[.14,.1],[.12,.21],[.075,.27],[.052,.38],[.052,2.25],[.09,2.32]],iron,20);
    for(const y of [.3,.51,1.95,2.2]) lathe(0,y,0,[[.062,0],[.076,.022],[.062,.045]],0x817960,16);
    obox([0,2.35,0],[.17,0,0],[0,.035,0],[0,0,.17],iron);
    MATR=6;
    obox([0,2.51,0],[.119,0,0],[0,.15,0],[0,0,.119],0xffd598);
    MATR=1;
    for(const x of [-1,1])for(const z of [-1,1])tube([x*.14,2.35,z*.14],[x*.18,2.73,z*.18],.017,.017,iron,8);
    lathe(0,2.71,0,[[.25,0],[.25,.034],[.11,.16],[.05,.2],[0,.24]],iron,20);
    ball(0,2.97,0,.055,.085,.055,iron,10);
  });
}
function buildGardenPine(m){
  withKit(()=>{
    MATR=5;tube([0,0,0],[0,3.1,0],.12,.045,0x76634b,12);
    MATR=3;
    const snow=!!m.snow, R=SRNG(882);
    for(let level=0;level<5;level++){
      const y=.67+level*.48,r=1.12-level*.18,h=.9-level*.04;
      const profile=(a,u)=>{
        const e=(1-u)**.75, jag=1+.11*cos(a*7+level)+.065*sin(a*11-level);
        return [cos(a)*r*e*jag,y+u*h+.08*sin(a*5+level)*(1-u),sin(a)*r*e*jag];
      };
      surface(profile,24,5,snow?0xb9c7c1:level%2?0x4a6d55:0x3c5947);
      for(let j=0;j<7;j++){
        const a=j*T/7+level*.57,rr=r*(.63+R()*.2);
        blade([rr*cos(a),y+.14,rr*sin(a)],[cos(a),-.2,sin(a)],.31,.13,.2,snow?0xcfdad2:0x6e8968,4);
      }
    }
  });
}
registerProp({id:'stone-gate',name:'석재 아치',cat:'deco',radius:1.7,span:1.8,height:4.2,scale:[.55,1.6],wide:true,hollow:true,build:buildStoneGate,solid:[[-1.36,0,.31],[1.36,0,.31]]});
registerProp({id:'park-bench',name:'산책로 벤치',cat:'deco',radius:.55,span:1.05,height:1.02,wide:true,build:buildParkBench,solid:lineSolid(-.94,.94,0,.27)});
registerProp({id:'park-lamp',name:'황동 가로등',cat:'deco',radius:.24,height:3.05,wide:true,build:buildParkLamp,light:{at:[0,2.48,0],dir:false,color:[1,.66,.35],power:3.6,warm:true},glow:()=>[[0,2.52,0,.52,.65]]});
registerProp({id:'garden-pine',name:'언덕의 침엽수',cat:'deco',radius:.25,height:3.6,wide:true,meta:{snow:0},build:buildGardenPine,solid:[[0,0,.17]],scale:[.6,2.4]});
function buildPlazaPaving(){
  withKit(()=>{
    MATR=3;const colors=[0xc3b9a7,0xcbc2ae,0xb5b1a3,0xcfc6b6,0xbcb6ad];
    obox([0,-.04,0],[1.5,0,0],[0,.06,0],[0,0,1.5],0x968d7e);
    for(let z=0;z<5;z++)for(let x=0;x<5;x++){
      const cx=-1.2+x*.6,cz=-1.2+z*.6,c=colors[Math.floor(hashI(x+z*5,2027)*colors.length)];
      obox([cx,.023,cz],[.287,0,0],[0,.024,0],[0,0,.287],c);
    }
  });
}
registerProp({id:'plaza-paving',name:'석재 산책로 바닥',cat:'deco',radius:1.5,span:2.2,height:.055,scale:[.5,1.6],wide:true,hollow:true,solid:[],clear:[1.5,1.5],press:0,build:buildPlazaPaving});
