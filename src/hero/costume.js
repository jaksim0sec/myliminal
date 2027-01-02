// 정령 의상·모자 셰이더와 렌더 (wardrobe)
async function wardrobe(gl) {
  let pivot = [0, 0, 0, 1];
  let env = {
    foc: 2.67,
    envTint: [1, 1, 1],
    sunLc: [0, 1, 0],
    csX: [1, 0, 0],
    csY: [0, 1, 0],
    csZ: [0, 0, 1],
    csC: [0, 0, 0],
    csS: [1, 1, 1],
    csOn: 0,
    scRes: [1, 1],
    skyZc: [0.3, 0.5, 0.9],
    skyHc: [0.9, 0.9, 0.9],
    litCc: [1, 1, 1],
    lampPc: [0, 0, -50],
    lampC: [0, 0, 0],
    heroHL: 0,
    matDye: [1, 1, 1, 0],
    hatDye: [1, 1, 1, 0],
    matAvg: 0.7,
    faceOn: 0,
  };
  let bare = false;
  const envLoc = new Map();
  function setEnv(pr) {
    let L = envLoc.get(pr);
    if (!L) {
      L = {};
      for (const k of Object.keys(env).concat(['cshadow', 'bgScene', 'faceTex'])) L[k] = gl.getUniformLocation(pr, k);
      envLoc.set(pr, L);
    }
    for (const k in env) {
      const l = L[k];
      if (!l) continue;
      const v = env[k];
      if (typeof v === 'number') gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2fv(l, v);
      else if (v.length === 4) gl.uniform4fv(l, v);
      else gl.uniform3fv(l, v);
    }
    if (L.cshadow) gl.uniform1i(L.cshadow, 10);
    if (L.bgScene) gl.uniform1i(L.bgScene, 9);
    if (L.faceTex) gl.uniform1i(L.faceTex, 14);
  }
  const parts = await headPartsReady || await assetJson('head/parts.json');
  const vs = `attribute vec3 p,n;attribute float accAO;varying float accessoryAO;uniform float yaw,pitch,scale,aspect,offset,material,detail;varying vec3 normal,obj,viewP;float cottonLoft(vec3 p){float a=sin(p.x*25.+1.4*sin(p.z*13.))*sin(p.y*27.+1.2*sin(p.x*14.))*sin(p.z*25.+sin(p.y*15.));float b=sin(p.x*49.+sin(p.y*18.))*sin(p.y*46.+sin(p.z*24.))*sin(p.z*51.);return .018+.021*a+.006*b;}vec3 rot(vec3 v){float a=cos(yaw),b=sin(yaw);v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z);a=cos(pitch);b=sin(pitch);return vec3(v.x,a*v.y-b*v.z,b*v.y+a*v.z);}uniform float foc;void main(){vec3 q=p; if(material>6.5&&material<7.5){q+=normalize(n)*cottonLoft(p)*detail;}vec3 v=rot(q+vec3(offset,0.,0.));normal=rot(n);obj=p;viewP=v;accessoryAO=accAO;vec3 eye=v*.307+pivot.xyz;float dep=-eye.z;gl_Position=vec4(eye.x*foc/aspect,eye.y*foc,dep*1.000533-.16004,dep);}`;
  const fs = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying float accessoryAO;varying vec3 normal,obj,viewP;
uniform float material,detail,earAO; uniform sampler2D clayMap,napMap;uniform highp sampler2D faceTex;uniform float faceOn;vec4 inkAt(vec3 p){if(faceOn<.5)return vec4(0.);vec3 q=normalize(p*vec3(-1.,1.,-1.));if(q.z<.15)return vec4(0.);float d=acos(clamp(q.z,-1.,1.));vec2 k=q.xy/max(length(q.xy),1e-4)*d*.5/1.35;return texture(faceTex,vec2(.5+k.x,.5-k.y))*(1.-smoothstep(1.24,1.34,d));}uniform vec4 matDye;uniform float matAvg;vec3 dye(vec3 c,vec4 d,float av){float l=dot(c,vec3(.3,.55,.15))/av;return mix(c,clamp(d.rgb*pow(max(l,0.),.9),0.,1.25),d.a);}
float earContact(vec3 p){return 1.-earAO*.34*exp(-max(length(p)-.5,0.)/.047);}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return noise(p)*.55+noise(p*2.1)*.29+noise(p*4.3)*.16;}
float cells(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 k=vec3(float(x),float(y),float(z));vec3 q=k+vec3(hash(i+k),hash(i+k+19.1),hash(i+k+43.7))*.78+.11-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
vec3 bump(vec3 N,float h,float strength){vec3 dx=dFdx(viewP),dy=dFdy(viewP);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);return normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*strength);}
vec3 studio(vec3 d){d=normalize(d);vec3 c=mix(vec3(.22,.26,.30),vec3(.87,.90,.93),smoothstep(-.75,.75,d.y));float panel=smoothstep(.0,.045,dot(d,normalize(vec3(.86,.0,.5))))*smoothstep(.0,.045,dot(d,normalize(vec3(-.2,.0,.98))))*smoothstep(.0,.045,dot(d,normalize(vec3(0,.94,-.34))))*smoothstep(.0,.045,dot(d,normalize(vec3(0,-.63,.78))));float strip=smoothstep(.94,.985,dot(d,normalize(vec3(.8,.15,.4))));float back=smoothstep(.78,.97,dot(d,normalize(vec3(.2,.6,-.8))));return c+vec3(3.0,2.9,2.7)*panel+vec3(1.3,1.5,1.7)*strip+vec3(.7,.8,1.)*back;}
uniform float foc;void main(){vec3 N=normalize(normal),P=obj;vec3 V=vec3(0,0,1),L=sunLc,F=normalize(vec3(.75,.12,.55));float coarse=fb(P*24.),fine=fb(P*210.);vec3 base=vec3(.83,.81,.78);float rough=.62,h=0.,strength=0.;float fiber=0.;
if(material<.5){float m=fb(P*105.);base=mix(vec3(.035,.105,.006),vec3(.25,.49,.045),clamp(.32+coarse*.7+(m-.5)*.72,0.,1.));h=m;strength=.0022*detail;rough=.91;fiber=.4;}
else if(material<1.5){float nv=max(dot(N,V),0.);float fres=.04+.96*pow(1.-nv,5.);float dep=max(-vEye.z,.1);vec2 asp=vec2(scRes.y/scRes.x,1.);float rr=.307*foc/dep*.5;vec2 suv=gl_FragCoord.xy/scRes;vec2 o=-N.xy*rr*asp*(.32+.25*(1.-nv));vec2 ca=N.xy*rr*asp*.03*(1.-nv);vec3 bg=vec3(texture(bgScene,suv+o+ca).r,texture(bgScene,suv+o).g,texture(bgScene,suv+o-ca).b);bg=mix(bg,vec3(dot(bg,vec3(.33))),.08)*vec3(.95,.98,1.02);bg=mix(bg,bg*mix(vec3(1.),matDye.rgb*1.25,.85)+matDye.rgb*.05,matDye.a);vec3 R=reflect(-V,N);vec3 envc=mix(skyHc,skyZc,smoothstep(-.2,.8,R.y));float rl=max(dot(R,sunLc),0.);float sh=charShadow(vEye);vec3 col=bg*(1.-fres*.9)+envc*fres*1.05+litCc*(pow(rl,260.)*6.+pow(rl,30.)*.30)*sh;col=mix(col,mix(vec3(.93,.96,1.),matDye.rgb,matDye.a*.8)*mix(envTint,vec3(1.),.35),.20+.36*pow(1.-nv,2.));float edge=smoothstep(.62,.10,nv);col*=mix(vec3(1.),vec3(.42,.54,.66),edge*.9);col=mix(col,col*col*(1.25-.25*col),.35);col+=vec3(.85,.92,1.)*mix(envTint,vec3(1.),.4)*(exp(-pow((nv-.13)/.08,2.))*.46+exp(-pow((nv-.34)/.05,2.))*.10+smoothstep(.92,.965,dot(N,normalize(vec3(-.45,.42,.79))))*.48);col*=mix(1.,earContact(P),.25)*mix(1.,accessoryAO,.5);{vec4 fk=inkAt(P);col=col*(1.-fk.a)+fk.rgb*mix(envTint,vec3(1.),.25)*(.72+.38*max(dot(N,sunLc),0.)*sh);}gNoTint=1.;gl_FragColor=vec4(col,1.);return;}
else if(material<2.5){vec3 Q=vec3(.966*P.x+.259*P.y,-.259*P.x+.966*P.y,P.z);float a=atan(Q.z,Q.x);float row=Q.y*12.*detail+a/6.283185;float u=fract(row)*2.-1.;float tw=a*33.+floor(row)*2.37+.12*sin(a*7.);float ht=-.14;float ply=0.;for(int k=0;k<3;k++){float t=tw+float(k)*2.094395;float cx=.48*cos(t),cz=.48*sin(t);float d=(u-cx)/.49;float surf=cz+.49*sqrt(max(0.,1.-d*d));float cover=1.-smoothstep(.93,1.03,abs(d));surf=mix(-.14,surf,cover);if(surf>ht){ht=surf;ply=float(k);}}float valley=smoothstep(-.12,.22,ht);float fibril=noise(vec3(a*235.,row*17.,P.y*190.));float silk=.5+.5*sin(a*210.+row*6.283*9.);h=ht*.78+.025*fibril+.018*silk;strength=.010;rough=.88;fiber=.48;base=mix(vec3(.39,.32,.25),vec3(.94,.87,.77),.26+.74*valley)*(.92+.10*fibril+.035*ply);base*=.94+.10*smoothstep(-.1,.8,ht);}
else if(material<3.5){float c=fb(P*34.);float loops=fb(P*79.+vec3(c*3.));h=smoothstep(.25,.76,c*.76+loops*.24);strength=.0035*detail;rough=.92;fiber=.45;base=mix(vec3(.65,.59,.51),vec3(.99,.96,.90),.45+.55*h);}
else if(material<4.5){vec3 q=P*26.*detail;vec3 warp=vec3(noise(P*51.+vec3(9.,1.,7.)),noise(P*54.+vec3(3.,8.,2.)),noise(P*49.+vec3(5.,2.,9.)));q+= (warp-.5)*.42;float e=cells(q);float grain=smoothstep(.015,.23,e);float broad=pow(grain,.67);float pores=pow(noise(P*190.),5.);float wrinkles=fb(P*98.+warp*4.);h=.92*broad+.055*wrinkles-.025*pores;strength=.0025;rough=mix(.47,.65,1.-grain)+.04*(fine-.5);base=mix(vec3(.39,.30,.23),vec3(.77,.65,.52),.60+.19*coarse+.13*grain);base*=.98+.035*wrinkles-.025*pores;}
else if(material>5.5&&material<6.5){
// Velour toy fabric: directional laid pile, with actual short fiber tubes above it.
vec3 w=pow(abs(normalize(P+vec3(.0001))),vec3(6.));w/=dot(w,vec3(1.));vec3 q=P*4.1*detail;
vec3 nap=texture2D(napMap,q.yz).rgb*w.x+texture2D(napMap,q.xz).rgb*w.y+texture2D(napMap,q.xy).rgb*w.z;
float flow=fb(P*15.+vec3(2.));base=vec3(.86,.79,.71)*(.86+.11*nap.g+.09*flow);h=nap.r;strength=.0022;rough=.94;fiber=.90;
}else if(material>6.5&&material<7.5){
// Cotton: geometric loft plus multilayer diffuse scattering in irregular batting.
float cl=fb(P*31.);float cloud=fb(P*10.);base=mix(vec3(.83,.83,.80),vec3(.99,.98,.95),.40+.46*cloud+.16*cl);h=cl;strength=.0017;rough=.99;fiber=1.;
vec3 geo=normalize(cross(dFdx(viewP),dFdy(viewP)));if(dot(geo,N)<0.)geo=-geo;N=normalize(mix(N,geo,.24));
}else if(material>7.5&&material<8.5){
// Hand-worked unglazed clay: compressed ridges, tiny pores, uneven tool burnishing.
vec3 w=pow(abs(normalize(P+vec3(.0001))),vec3(5.));w/=max(dot(w,vec3(1.)),.001);vec3 q=P*1.85*detail;
vec3 tex=texture2D(clayMap,q.yz).rgb*w.x+texture2D(clayMap,q.xz).rgb*w.y+texture2D(clayMap,q.xy).rgb*w.z;
float drag=sin((P.y+.025*sin(P.x*18.+P.z*13.))*170.+2.2*fb(P*17.));float burnish=fb(P*12.);h=tex.r*.8+.022*drag*smoothstep(.38,.73,burnish)+.11*burnish;rough=.84+.13*tex.g;strength=.009;vec3 ceramic=vec3(.75,.48,.36);base=ceramic*(.85+.18*tex.b+.18*(burnish-.5));
}else if(material>8.5){base=vec3(.32,.48,.57);rough=.64;h=0.;strength=0.;}
base=dye(base,matDye,matAvg);{vec4 fk=inkAt(P);base=base*(1.-fk.a)+fk.rgb*(.93+.14*h*step(.001,strength));}if(strength>0.)N=bump(N,h,strength);gShd=charShadow(vEye);float nl=max(dot(N,L),0.)*gShd,nf=max(dot(N,F),0.),nv=max(dot(N,V),0.);vec3 H=normalize(L+V);float spec=pow(max(dot(N,H),0.),mix(95.,9.,rough))*(1.-rough)*.55*gShd;if(material>3.5&&material<4.5){vec3 SN=normalize(mix(normalize(normal),N,.42));spec=.18*pow(max(dot(SN,H),0.),25.)+.045*pow(max(dot(SN,normalize(F+V)),0.),12.);}float rim=pow(1.-nv,2.);vec3 col=base*(.43+.64*nl+.18*nf)+vec3(spec)+base*rim*fiber*.35;if(material>5.5&&material<7.5){float sheen=pow(1.-nv,3.)*(.25+.75*max(dot(normalize(L+V),N),0.));col+=mix(base,vec3(1.),.55)*sheen*.24;}
if(material>7.5){vec3 NN=N;float ndl=max(dot(NN,L),0.)*gShd,ndv=max(dot(NN,V),.001),ndh=max(dot(NN,H),0.),vdh=max(dot(V,H),0.);float a=rough*rough, a2=a*a;float D=a2/(3.14159*pow(ndh*ndh*(a2-1.)+1.,2.));float k=(rough+1.)*(rough+1.)/8.;float G=ndv/(ndv*(1.-k)+k)*ndl/(ndl*(1.-k)+k);float F0=material>8.5?.039:.025;float Fr=F0+(1.-F0)*pow(1.-vdh,5.);float brdf=D*G*Fr/max(4.*ndv*ndl,.001);vec3 lit=base*(.37+.65*ndl+.20*nf);col=lit+vec3(brdf*ndl*.32);
if(material>8.5){float wrap=max((dot(NN,L)+.36)/1.36,0.)*mix(.3,1.,gShd);float fill=max((dot(NN,F)+.25)/1.25,0.);float rim=pow(1.-ndv,3.2);float broad=pow(max(dot(NN,normalize(L+V)),0.),9.);float edgeLight=pow(max(dot(NN,normalize(vec3(.85,.35,-.40))),0.),3.)*rim;vec3 body=base*(.60+.46*wrap+.17*fill);col=body+vec3(.11)*broad+vec3(.10,.12,.13)*edgeLight+base*.055*rim;}
else{col=base*(.55+.52*ndl+.14*nf)*(.97+.03*max(dot(NN,V),0.))+vec3(brdf*ndl*.08);}
}
{float dl=dot(N,L);float term=smoothstep(-.4,.15,dl)*(1.-smoothstep(.15,.72,dl));float ss=material>4.5&&material<5.5||material>7.5?1.:.45;col+=base*base*vec3(1.,.52,.42)*term*.4*ss*mix(.4,1.,gShd);col+=base*vec3(1.,.62,.52)*pow(max(dot(V,-L),0.),3.)*pow(1.-nv,1.6)*.4*ss;}gl_FragColor=vec4(clamp(col*earContact(P)*accessoryAO,0.,1.2),1.);}
`;
  function shader(t, s) {
    let v = gl.createShader(t);
    if (t === gl.VERTEX_SHADER) {
      s = 'uniform vec4 pivot;uniform vec3 sunLc;varying vec3 vEye;' + s;
      s = s.replace(/vec3 eye=(\w+)\*\.307\+pivot\.xyz;/, m => m + 'vEye=eye;');
    } else {
      s = s.replace(
        'precision highp float;',
        'precision highp float;' +
          'uniform highp sampler2DShadow cshadow;uniform highp sampler2D bgScene;uniform vec3 csX,csY,csZ,csC,csS,sunLc,skyZc,skyHc,litCc,envTint,lampPc,lampC;uniform float csOn,heroHL;uniform vec2 scRes;varying vec3 vEye;float gShd=1.,gNoTint=0.;float charShadow(vec3 e){if(csOn<.5)return 1.;vec3 d=e-csC;vec3 q=vec3(dot(d,csX),dot(d,csY),dot(d,csZ))*csS;if(abs(q.x)>.98||abs(q.y)>.98)return 1.;vec2 uv=q.xy*.5+.5,o=vec2(.0011,.0005);float z=q.z*.5+.5-.0035;return (texture(cshadow,vec3(uv+o,z))+texture(cshadow,vec3(uv-o,z))+texture(cshadow,vec3(uv+vec2(-o.y,o.x),z))+texture(cshadow,vec3(uv-vec2(-o.y,o.x),z)))*.25;}vec3 lampW(){vec3 d=lampPc-vEye;float r=length(d);vec3 N=normalize(cross(dFdx(vEye),dFdy(vEye)));float at=1./(1.+r*r*2.4)*(1.-smoothstep(4.5,9.,r));return lampC*at*(.2+.8*max(dot(N,d/max(r,1e-3)),0.));}',
      );
      s =
        s.replace('void main(){', 'void main_(){') +
        '\nvoid main(){main_();vec3 b=gl_FragColor.rgb;gl_FragColor.rgb=mix(b*envTint*mix(.84,1.,gShd)+b*lampW()*.75,b,gNoTint)+vec3(1.,.95,.82)*pow(1.-abs(normalize(cross(dFdx(vEye),dFdy(vEye))).z),2.4)*heroHL*.5;}';
    }
    s = s
      .replace(/#extension[^\n]+/g, '')
      .replaceAll('attribute ', 'in ')
      .replaceAll('varying ', t === gl.VERTEX_SHADER ? 'out ' : 'in ')
      .replaceAll('texture2D(', 'texture(')
      .replaceAll('gl_FragColor', 'pixel');
    gl.shaderSource(v, '#version 300 es\n' + (t === gl.FRAGMENT_SHADER ? 'out highp vec4 pixel;\n' : '') + s);
    gl.compileShader(v);
    if (!gl.getShaderParameter(v, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(v));
    return v;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.uniform4fv(gl.getUniformLocation(prog, 'pivot'), pivot);
  function buf(target, arr) {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, arr, gl.STATIC_DRAW);
    return b;
  }
  const loc = ['p', 'n'].map(k => gl.getAttribLocation(prog, k));
  // 멀리서 볼 때 쓰는 가벼운 모양: 가까운 점끼리 한 점으로 합치고 납작해진 세모를 버림. 정점은 원래 것을 같이 씀
  function lighter(p, idx, cell) {
    const seen = new Map(),
      to = new Uint16Array(p.length / 3),
      out = [];
    for (let i = 0; i < to.length; i++) {
      const k =
        (Math.round(p[i * 3] / cell) + 512) * 1048576 +
        (Math.round(p[i * 3 + 1] / cell) + 512) * 1024 +
        Math.round(p[i * 3 + 2] / cell) +
        512;
      let f = seen.get(k);
      if (f === undefined) seen.set(k, (f = i));
      to[i] = f;
    }
    const had = new Set();
    for (let i = 0; i < idx.length; i += 3) {
      const a = to[idx[i]],
        b = to[idx[i + 1]],
        c = to[idx[i + 2]];
      if (a === b || b === c || a === c) continue;
      const lo = Math.min(a, b, c),
        hi = Math.max(a, b, c),
        k = (lo * 65536 + a + b + c - lo - hi) * 65536 + hi;
      if (had.has(k)) continue;
      had.add(k);
      out.push(a, b, c);
    }
    return { i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(out)), count: out.length };
  }
  const lods = (p, i) => [lighter(p, i, 0.018), lighter(p, i, 0.034), lighter(p, i, 0.06)];
  // 화면에 보이는 머리 반지름(픽셀)에 맞는 것을 고름
  const headPx = () => ((0.307 * env.foc) / Math.max(0.1, -pivot[2])) * 0.5 * env.scRes[1],
    pick = d => (d.lod && headPx() < 130 ? d.lod[headPx() < 62 ? 1 : 0] : d);
  const draws = [];
  let rng = 823771;
  function rand() {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  }
  function fibers(pos, norm, idx, num) {
    const cum = new Float32Array(idx.length / 3);
    let total = 0;
    for (let i = 0; i < idx.length; i += 3) {
      let a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3;
      let x = pos[b] - pos[a],
        y = pos[b + 1] - pos[a + 1],
        z = pos[b + 2] - pos[a + 2],
        X = pos[c] - pos[a],
        Y = pos[c + 1] - pos[a + 1],
        Z = pos[c + 2] - pos[a + 2];
      total += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X);
      cum[i / 3] = total;
    }
    const data = new Float32Array(num * 2 * 7);
    for (let j = 0; j < num; j++) {
      let t = rand() * total,
        lo = 0,
        hi = cum.length - 1;
      while (lo < hi) {
        let m = (lo + hi) >> 1;
        if (cum[m] < t) lo = m + 1;
        else hi = m;
      }
      let a = idx[lo * 3] * 3,
        b = idx[lo * 3 + 1] * 3,
        c = idx[lo * 3 + 2] * 3;
      let q = Math.sqrt(rand()),
        r = rand(),
        w = [1 - q, q * (1 - r), q * r];
      let P = [],
        N = [];
      for (let k = 0; k < 3; k++) {
        P[k] = pos[a + k] * w[0] + pos[b + k] * w[1] + pos[c + k] * w[2];
        N[k] = norm[a + k] * w[0] + norm[b + k] * w[1] + norm[c + k] * w[2];
      }
      let l = Math.hypot(...N) || 1;
      N = N.map(v => v / l);
      let seed = rand();
      for (let k = 0; k < 2; k++) {
        let o = (j * 2 + k) * 7;
        data.set(P, o);
        data.set(N, o + 3);
        data[o + 6] = seed + (k ? 1 : 0);
      }
    }
    return { buffer: buf(gl.ARRAY_BUFFER, data), num, source: data, curved: null };
  }
  function curvedFibers(f) {
    if (f.curved) return f.curved;
    const src = f.source,
      out = new Float32Array(f.num * 6 * 7);
    for (let j = 0; j < f.num; j++) {
      const o = j * 14;
      for (let seg = 0; seg < 3; seg++)
        for (let k = 0; k < 2; k++) {
          const a = (j * 6 + seg * 2 + k) * 7;
          out.set(src.subarray(o, o + 6), a);
          out[a + 6] = src[o + 6] + seg + k;
        }
    }
    f.curved = buf(gl.ARRAY_BUFFER, out);
    return f.curved;
  }
  for (const part of parts) {
    const bytes = Uint8Array.from(atob(part.data), s => s.charCodeAt(0));
    const data = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const N = part.n,
      count = part.count;
    if (data.byteLength !== N * 24 + count * 2) throw Error('모델 데이터 오류');
    const pp = new Float32Array(data, 0, N * 3),
      nn = new Float32Array(data, N * 12, N * 3),
      ii = new Uint16Array(data, N * 24, count);
    draws.push({
      p: buf(gl.ARRAY_BUFFER, pp),
      n: buf(gl.ARRAY_BUFFER, nn),
      i: buf(gl.ELEMENT_ARRAY_BUFFER, ii),
      count,
      lod: lods(pp, ii),
      fib: fibers(pp, nn, ii, draws.length === 0 ? 38000 : 6500),
    });
  }
  // 점토·보풀 결은 첫 화면을 막지 않도록 회색 한 점으로 시작하고 받는 대로 바꿔 끼움
  const grain = (unit, name, sampler, dot) => {
    const t = gl.createTexture(),
      put = (...px) => {
        // 그리는 도중에 끼어들 수 있으므로 쓰던 자리를 되돌려 놓음
        const was = gl.getParameter(gl.ACTIVE_TEXTURE);
        gl.activeTexture(gl.TEXTURE0 + unit);
        const old = gl.getParameter(gl.TEXTURE_BINDING_2D);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...px);
        gl.generateMipmap(gl.TEXTURE_2D);
        if (px.length < 6) {
          gl.bindTexture(gl.TEXTURE_2D, old);
          gl.activeTexture(was);
        }
      };
    put(1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(dot));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(prog, sampler), unit);
    assetBytes(name)
      .then(b => bitmap(b))
      .then(im => put(gl.RGBA, gl.UNSIGNED_BYTE, im))
      .catch(e => console.warn(e));
    return t;
  };
  const clayTex = grain(0, 'head/clay.webp', 'clayMap', [142, 209, 251, 255]);
  const napTex = grain(1, 'head/nap.webp', 'napMap', [66, 32, 244, 255]);
  gl.activeTexture(gl.TEXTURE0);
  const u = Object.fromEntries(
    ['yaw', 'pitch', 'scale', 'aspect', 'offset', 'material', 'detail', 'earAO'].map(k => [k, gl.getUniformLocation(prog, k)]),
  );
  const fv = `attribute vec3 p,n;attribute float seed;uniform float yaw,pitch,scale,aspect,offset,material,detail;uniform float earAO;varying float shade;varying float tip;varying vec3 vP;float earContact(vec3 p){return 1.-earAO*.34*exp(-max(length(p)-.5,0.)/.047);}vec3 rot(vec3 v){float a=cos(yaw),b=sin(yaw);v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z);a=cos(pitch);b=sin(pitch);return vec3(v.x,a*v.y-b*v.z,b*v.y+a*v.z);}uniform float foc;void main(){float curved=step(5.5,material);float t=curved>.5?floor(seed)/3.:step(1.,seed),r=fract(seed);vec3 N=normalize(n);vec3 a=normalize(cross(N,abs(N.y)>.9?vec3(1,0,0):vec3(0,1,0)));vec3 b=cross(N,a);vec3 bend=a*cos(r*61.7)+b*sin(r*61.7);float len=material<.5?.032:(material<2.5?.009:.022);len*=detail*(.3+.9*r);vec3 delta=t*(N*len+bend*len*.7);if(curved>.5){vec3 side=cross(N,bend);float tuft=.65+.35*sin(dot(p,vec3(33.,23.,41.)));if(material<6.5){len=.018*detail*(.35+.85*r);delta=len*(N*(t-.12*t*t)+bend*.72*t*t+side*.17*sin(t*3.14159)*t);}else{len=.044*detail*(.35+1.05*r)*tuft;float turn=t*(2.4+2.1*r);delta=len*(N*(.78*t-.30*t*t)+bend*.55*sin(turn)*t+side*.48*(1.-cos(turn))*t);}}vec3 v=rot(p+vec3(offset,0,0)+delta);vec3 eye=v*.307+pivot.xyz;float dep=-eye.z;gl_Position=vec4(eye.x*foc/aspect,eye.y*foc,dep*1.000533-.16004,dep);shade=.43+.48*max(dot(rot(N),sunLc),0.)+.18*r;shade*=earContact(p);tip=t;vP=p;}`;
  const ff = `precision highp float;uniform float material;uniform vec4 matDye;uniform float matAvg;vec3 dye(vec3 c,vec4 d,float av){float l=dot(c,vec3(.3,.55,.15))/av;return mix(c,clamp(d.rgb*pow(max(l,0.),.9),0.,1.25),d.a);}varying float shade,tip;varying vec3 vP;uniform highp sampler2D faceTex;uniform float faceOn;vec4 inkAt(vec3 p){if(faceOn<.5)return vec4(0.);vec3 q=normalize(p*vec3(-1.,1.,-1.));if(q.z<.15)return vec4(0.);float d=acos(clamp(q.z,-1.,1.));vec2 k=q.xy/max(length(q.xy),1e-4)*d*.5/1.35;return texture(faceTex,vec2(.5+k.x,.5-k.y))*(1.-smoothstep(1.24,1.34,d));}void main(){vec3 c=material<.5?mix(vec3(.14,.27,.02),vec3(.49,.68,.16),tip):mix(vec3(.67,.59,.47),vec3(.96,.91,.82),tip);if(material>5.5&&material<6.5)c=mix(vec3(.76,.64,.49),vec3(1.,.93,.80),tip);if(material>6.5&&material<7.5)c=mix(vec3(.93,.91,.84),vec3(1.,1.,.98),tip);c=dye(c,matDye,mix(matAvg,.62,.5));{vec4 fk=inkAt(vP);c=c*(1.-fk.a)+fk.rgb*(.9+.2*tip);}float alpha=material>6.5?.58:material>5.5?.40:.58;gShd=charShadow(vEye);float light=(material>5.5?mix(shade,1.,.38):shade)*mix(.55,1.,gShd);gl_FragColor=vec4(c*light,alpha);}`;
  const fp = gl.createProgram();
  gl.attachShader(fp, shader(gl.VERTEX_SHADER, fv));
  gl.attachShader(fp, shader(gl.FRAGMENT_SHADER, ff));
  gl.linkProgram(fp);
  if (!gl.getProgramParameter(fp, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(fp));
  const fu = Object.fromEntries(
    ['yaw', 'pitch', 'scale', 'aspect', 'offset', 'material', 'detail', 'earAO'].map(k => [k, gl.getUniformLocation(fp, k)]),
  );
  const fl = ['p', 'n', 'seed'].map(k => gl.getAttribLocation(fp, k));
  const tv = `attribute vec3 p,n;attribute float seed;attribute vec2 st;uniform float yaw,pitch,scale,aspect,offset,material,detail;varying vec3 vN,vRoot,vP;uniform float earAO;varying float vT,vSeed,vAO;float earContact(vec3 p){return 1.-earAO*.34*exp(-max(length(p)-.5,0.)/.047);}float cottonLoft(vec3 p){float a=sin(p.x*25.+1.4*sin(p.z*13.))*sin(p.y*27.+1.2*sin(p.x*14.))*sin(p.z*25.+sin(p.y*15.));float b=sin(p.x*49.+sin(p.y*18.))*sin(p.y*46.+sin(p.z*24.))*sin(p.z*51.);return .018+.021*a+.006*b;}vec3 rot(vec3 v){float a=cos(yaw),b=sin(yaw);v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z);a=cos(pitch);b=sin(pitch);return vec3(v.x,a*v.y-b*v.z,b*v.y+a*v.z);}vec3 path(float t,vec3 N,vec3 A,vec3 B,float r){if(material<6.5){float len=.023*(.75+.65*r)*detail;return len*(N*(t-.22*t*t)+A*(.13*t+.62*t*t)+B*.12*sin(t*3.14159));}float cloud=.6+.4*sin(dot(p,vec3(51.,38.,44.)));float len=.10*(.4+.8*r)*detail*(.75+.65*cloud);float phase=t*(6.2+4.0*r);return len*(N*(1.13*t-.50*t*t)+A*(.30*sin(phase)*t+.52*t)+B*(.39*(1.-cos(phase))*t));}uniform float foc;void main(){vec3 N=normalize(n);vec3 A=normalize(cross(N,abs(N.y)>.95?vec3(1,0,0):vec3(0,1,0)));vec3 B=cross(N,A);float r=seed;float a=r*113.1;vec3 U=A*cos(a)+B*sin(a);vec3 W=cross(N,U);float t=st.x;vec3 center=path(t,N,U,W,r);vec3 tangent=normalize(path(t+.004,N,U,W,r)-path(t-.004,N,U,W,r));vec3 side=normalize(cross(tangent,W));vec3 other=cross(tangent,side);vec3 radial=side*cos(st.y)+other*sin(st.y);float rad=(material<6.5?.0038:.00145)*(.67+.65*r)*mix(1.,.12,pow(t,2.5));float loft=0.;if(material>6.5){loft=cottonLoft(p)*detail;}vec3 v=rot(p+vec3(offset,0,0)+N*loft+center+rad*radial);vN=rot(radial);vRoot=rot(N);vT=t;vSeed=r;vAO=earContact(p);vP=p;vec3 eye=v*.307+pivot.xyz;float dep=-eye.z;gl_Position=vec4(eye.x*foc/aspect,eye.y*foc,dep*1.000533-.16004,dep);}`;
  const tf = `precision highp float;uniform float material;uniform vec4 matDye;uniform float matAvg;vec3 dye(vec3 c,vec4 d,float av){float l=dot(c,vec3(.3,.55,.15))/av;return mix(c,clamp(d.rgb*pow(max(l,0.),.9),0.,1.25),d.a);}varying vec3 vN,vRoot,vP;varying float vT,vSeed,vAO;uniform highp sampler2D faceTex;uniform float faceOn;vec4 inkAt(vec3 p){if(faceOn<.5)return vec4(0.);vec3 q=normalize(p*vec3(-1.,1.,-1.));if(q.z<.15)return vec4(0.);float d=acos(clamp(q.z,-1.,1.));vec2 k=q.xy/max(length(q.xy),1e-4)*d*.5/1.35;return texture(faceTex,vec2(.5+k.x,.5-k.y))*(1.-smoothstep(1.24,1.34,d));}void main(){vec3 N=normalize(vN),R=normalize(vRoot),L=sunLc;float nl=max(dot(N,L),0.);gShd=charShadow(vEye);float rootLight=.5+.62*max(dot(R,L),0.)*gShd;float oc=mix(material<6.5?.94:.96,1.,smoothstep(0.,.75,vT));float scatter=.075*pow(1.-abs(N.z),2.);vec3 base=material<6.5?vec3(.91,.84,.77):vec3(.99,.98,.95);base*=.95+.05*vSeed;base=dye(base,matDye,.9);{vec4 fk=inkAt(vP);base=base*(1.-fk.a)+fk.rgb;}vec3 c=base*rootLight*oc*(.94+.06*nl)+base*scatter;gl_FragColor=vec4(clamp(c*vAO,0.,1.),1.);}`;
  const tp = gl.createProgram();
  gl.attachShader(tp, shader(gl.VERTEX_SHADER, tv));
  gl.attachShader(tp, shader(gl.FRAGMENT_SHADER, tf));
  gl.linkProgram(tp);
  if (!gl.getProgramParameter(tp, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(tp));
  const tu = Object.fromEntries(
    ['yaw', 'pitch', 'scale', 'aspect', 'offset', 'material', 'detail', 'earAO'].map(k => [k, gl.getUniformLocation(tp, k)]),
  );
  const tl = ['p', 'n', 'seed', 'st'].map(k => gl.getAttribLocation(tp, k));
  const inst = {
    vertexAttribDivisorANGLE: gl.vertexAttribDivisor.bind(gl),
    drawArraysInstancedANGLE: gl.drawArraysInstanced.bind(gl),
  };
  function tubeTemplate(segments) {
    const arr = [];
    for (let k = 0; k < segments; k++)
      for (let j = 0; j < 4; j++) {
        let a = k / segments,
          b = (k + 1) / segments,
          c = (j * Math.PI) / 2,
          d = ((j + 1) * Math.PI) / 2;
        arr.push(a, c, b, c, b, d, a, c, b, d, a, d);
      }
    const data = new Float32Array(arr);
    return { b: buf(gl.ARRAY_BUFFER, data), data, count: data.length / 2 };
  }
  const plushTube = tubeTemplate(3),
    cottonTube = tubeTemplate(7);
  function drawTubes() {
    gl.useProgram(tp);
    setEnv(tp);
    gl.uniform4fv(gl.getUniformLocation(tp, 'pivot'), pivot);
    for (const [k, v] of Object.entries({ yaw, pitch, scale: 0.57 * zoom, aspect: c.width / c.height, material, detail }))
      gl.uniform1f(tu[k], v);
    let template = material === 6 ? plushTube : cottonTube;
    for (let j = 0; j < draws.length; j++) {
      if (j > 0 && !exploded && !bare && activeAccessory === 'headphones') continue;
      const d = draws[j],
        num = Math.floor(d.fib.num * [0.24, 0.6, 1][quality] * (material === 6 ? 1 : 0.78) * (headPx() < 62 ? 0.4 : headPx() < 130 ? 0.7 : 1));
      gl.uniform1f(tu.offset, exploded ? [0, -0.45, 0.45][j] : 0);
      gl.uniform1f(tu.earAO, !exploded && j !== 0 ? 1 : 0);
      if (inst) {
        gl.bindBuffer(gl.ARRAY_BUFFER, d.fib.buffer);
        for (let k = 0; k < 3; k++) {
          gl.enableVertexAttribArray(tl[k]);
          gl.vertexAttribPointer(tl[k], k === 2 ? 1 : 3, gl.FLOAT, false, 56, k === 0 ? 0 : k === 1 ? 12 : 24);
          inst.vertexAttribDivisorANGLE(tl[k], 1);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, template.b);
        gl.enableVertexAttribArray(tl[3]);
        gl.vertexAttribPointer(tl[3], 2, gl.FLOAT, false, 0, 0);
        inst.vertexAttribDivisorANGLE(tl[3], 0);
        inst.drawArraysInstancedANGLE(gl.TRIANGLES, 0, template.count, num);
        for (let k = 0; k < 3; k++) inst.vertexAttribDivisorANGLE(tl[k], 0);
      } else {
        const n = Math.min(num, 2200);
        const key = material + ':' + n;
        d.tubeFallback ??= {};
        if (!d.tubeFallback[key]) {
          let a = new Float32Array(n * template.count * 9),
            src = d.fib.source;
          for (let i = 0; i < n; i++)
            for (let k = 0; k < template.count; k++) {
              let off = (i * template.count + k) * 9;
              a.set(src.subarray(i * 14, i * 14 + 7), off);
              a.set(template.data.subarray(k * 2, k * 2 + 2), off + 7);
            }
          d.tubeFallback[key] = buf(gl.ARRAY_BUFFER, a);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, d.tubeFallback[key]);
        for (let k = 0; k < 4; k++) {
          gl.enableVertexAttribArray(tl[k]);
          gl.vertexAttribPointer(tl[k], [3, 3, 1, 2][k], gl.FLOAT, false, 36, [0, 12, 24, 28][k]);
        }
        gl.drawArrays(gl.TRIANGLES, 0, n * template.count);
      }
    }
    for (const k of tl) gl.disableVertexAttribArray(k);
  }
  let material = 5,
    detail = 1,
    quality = 0,
    exploded = false,
    yaw = 0,
    pitch = 0,
    zoom = 1;
  const h = {},
    request = () => {};
  // 모자 파일(hats/*.bin): gzip( 머리말 길이 u32 · 머리말 JSON · 숫자들 )
  //   숫자는 앞 값과의 차이를 낮은 바이트·높은 바이트로 나눠 담음 → 위치·uv는 16비트, 법선·그늘은 8비트
  async function hatFetch(k) {
    const raw = await unzip(await assetBytes('hats/' + k + '.bin')),
      hn = new DataView(raw).getUint32(0, true),
      head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hn)));
    let o = 4 + hn;
    const take = n => new Uint8Array(raw, (o += n) - n, n),
      planes = (n, m, out, lo, sz) => {
        const a = take(n * m),
          b = take(n * m);
        for (let j = 0; j < m; j++)
          for (let i = 0, p = 0; i < n; i++) {
            const z = a[j * n + i] | (b[j * n + i] << 8);
            p = (p + ((z >>> 1) ^ -(z & 1))) & 65535;
            out[i * m + j] = lo ? lo[j] + (p / 65535) * sz[j] : p;
          }
        return out;
      };
    const parts = head.parts.map(q => {
      const n = q.n,
        p = planes(n, 3, new Float32Array(n * 3), ...q.p),
        s = new Int8Array(take(n * 3)),
        nr = new Float32Array(n * 3);
      for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) nr[i * 3 + j] = s[j * n + i] / 127;
      return {
        mat: q.mat,
        count: q.count,
        p,
        n: nr,
        uv: planes(n, 2, new Float32Array(n * 2), ...q.uv),
        ao: Float32Array.from(take(n), x => x / 255),
        i: planes(q.count, 1, new Uint16Array(q.count)),
      };
    });
    const shadows = head.shadows.map(n => Float32Array.from(take(n), x => x / 255)),
      tex = {};
    for (const m in head.tex) tex[m] = head.tex[m].map(n => take(n).slice());
    return { parts, shadows, tex };
  }
  const av =
      'attribute vec3 p,n;attribute float ao;varying float contact;attribute vec2 uv;uniform float yaw,pitch,scale,aspect;uniform vec3 center;varying vec3 normal,pos;varying vec2 tex;vec3 rot(vec3 v){float a=cos(yaw),b=sin(yaw);v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z);a=cos(pitch);b=sin(pitch);return vec3(v.x,a*v.y-b*v.z,b*v.y+a*v.z);}uniform float foc;void main(){pos=rot(p-center);contact=ao;normal=rot(n);tex=uv;vec3 eye=pos*.307+pivot.xyz;float dep=-eye.z;gl_Position=vec4(eye.x*foc/aspect,eye.y*foc,dep*1.000533-.16004,dep);}',
    af =
      '#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec3 normal,pos;varying float contact;varying vec2 tex;uniform sampler2D albedo,normalMap;uniform float rough;uniform vec4 hatDye;uniform float hatAvg;void main(){vec3 N=normalize(normal);if(!gl_FrontFacing)N=-N;vec2 st=vec2(tex.x,1.-tex.y);vec3 c=texture2D(albedo,st).rgb;vec3 dx=dFdx(pos),dy=dFdy(pos);vec2 du=dFdx(st),dv=dFdy(st);float det=du.x*dv.y-du.y*dv.x;if(abs(det)>1.e-9){vec3 T=normalize((dx*dv.y-dy*du.y)/det);T=normalize(T-N*dot(N,T));vec3 B=normalize(cross(N,T))*sign(dot(cross(N,T),(dy*du.x-dx*dv.x)/det));vec3 nn=texture2D(normalMap,st).rgb*2.-1.;N=normalize(N*max(nn.z,.1)+.70*(T*nn.x+B*nn.y));}vec3 L=sunLc;vec3 F=normalize(vec3(.9,.24,.45));vec3 R=normalize(vec3(.3,.65,-.8));gShd=charShadow(vEye);float lam=max(dot(N,L),0.)*gShd;float fill=max(dot(N,F),0.);float rim=max(dot(N,R),0.);float sp=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),mix(45.,9.,rough))*.13*(1.-rough*.75);{float l=dot(c,vec3(.3,.55,.15))/hatAvg;c=mix(c,clamp(hatDye.rgb*pow(max(l,0.),.8),0.,1.2),hatDye.a);}vec3 linear=pow(c,vec3(2.2))*(.38+.89*lam+.30*fill+.24*rim)+sp*.12;vec3 rgb=pow(linear,vec3(1./2.2));gl_FragColor=vec4(rgb*contact,1.);}';
  const ap = gl.createProgram();
  gl.attachShader(ap, shader(gl.VERTEX_SHADER, av));
  gl.attachShader(ap, shader(gl.FRAGMENT_SHADER, af));
  gl.linkProgram(ap);
  if (!gl.getProgramParameter(ap, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(ap));
  const al = Object.fromEntries(['p', 'n', 'uv', 'ao'].map(k => [k, gl.getAttribLocation(ap, k)])),
    au = Object.fromEntries(
      ['yaw', 'pitch', 'scale', 'aspect', 'center', 'rough', 'albedo', 'normalMap', 'hatAvg', 'hatDye'].map(k => [
        k,
        gl.getUniformLocation(ap, k),
      ]),
    );
  const aoLoc = gl.getAttribLocation(prog, 'accAO');
  const accessoryTextures = {},
    roughAcc = { shell: 0.38, rim: 0.52, metal: 0.32, pad: 0.85 };
  let activeAccessory = 'none',
    accDraws = [],
    accShadows = [],
    accLoading = false;
  async function accTex(bytes) {
    const img = await bitmap(bytes);
    const mc = document.createElement('canvas');
    mc.width = mc.height = 1;
    const mx = mc.getContext('2d');
    mx.drawImage(img, 0, 0, 1, 1);
    const md = mx.getImageData(0, 0, 1, 1).data;
    let t = gl.createTexture();
    t.avg = Math.max(0.05, (md[0] * 0.3 + md[1] * 0.55 + md[2] * 0.15) / 255);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  const accCache = new Map([['none', [[], []]]]);
  function use(key) {
    const q = accCache.get(key);
    if (!q) return false;
    if (activeAccessory !== key) {
      [accDraws, accShadows] = q;
      activeAccessory = key;
    }
    return true;
  }
  const load = key => (accCache.has(key) ? Promise.resolve() : selectAccessory(key, true));
  async function selectAccessory(key, quiet) {
    while (accLoading) await new Promise(r => setTimeout(r, 30));
    if (accCache.has(key)) {
      if (!quiet) use(key);
      return;
    }
    accLoading = true;
    document.querySelectorAll('[data-acc]').forEach(b => (b.disabled = true));
    h.textContent = '소품 로딩 중';
    let next = [],
      sh = [];
    try {
      if (key !== 'none') {
        const model = await hatFetch(key);
        for (const m in model.tex)
          if (!accessoryTextures[m]) accessoryTextures[m] = [await accTex(model.tex[m][0]), await accTex(model.tex[m][1])];
        for (const x of model.parts) {
          const q = { mat: x.mat, count: x.count, i: buf(gl.ELEMENT_ARRAY_BUFFER, x.i), lod: lods(x.p, x.i) };
          for (const k of ['p', 'n', 'uv', 'ao']) q[k] = buf(gl.ARRAY_BUFFER, x[k]);
          next.push(q);
        }
        for (const x of model.shadows) sh.push(buf(gl.ARRAY_BUFFER, x));
      }
      accCache.set(key, [next, sh]);
      if (!quiet) use(key);
      document.querySelectorAll('[data-acc]').forEach(b => b.classList.toggle('active', b.dataset.acc === key));
      h.textContent = '드래그 회전 · 핀치/휠 확대';
      request();
    } catch (e) {
      h.textContent = e.message;
      console.error(e);
    } finally {
      accLoading = false;
      document.querySelectorAll('[data-acc]').forEach(b => (b.disabled = false));
    }
  }
  function drawAccessories() {
    if (!accDraws.length || bare) return;
    gl.useProgram(ap);
    setEnv(ap);
    gl.uniform4fv(gl.getUniformLocation(ap, 'pivot'), pivot);
    for (const [k, v] of Object.entries({ yaw, pitch, scale: 0.57 * zoom, aspect: c.width / c.height })) gl.uniform1f(au[k], v);
    gl.uniform3f(au.center, 0, 0, 0);
    gl.uniform1i(au.albedo, 0);
    gl.uniform1i(au.normalMap, 1);
    for (const d of accDraws) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, accessoryTextures[d.mat][0]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, accessoryTextures[d.mat][1]);
      gl.uniform1f(au.rough, roughAcc[d.mat] ?? 0.9);
      gl.uniform1f(au.hatAvg, accessoryTextures[d.mat][0].avg);
      if (d.mat === 'metal' || d.mat === 'mesh') gl.uniform4f(au.hatDye, 1, 1, 1, 0);
      else gl.uniform4fv(au.hatDye, env.hatDye);
      for (const [k, size] of [
        ['p', 3],
        ['n', 3],
        ['uv', 2],
        ['ao', 1],
      ]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, d[k]);
        gl.enableVertexAttribArray(al[k]);
        gl.vertexAttribPointer(al[k], size, gl.FLOAT, false, 0, 0);
      }
      const e = pick(d);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.i);
      gl.drawElements(gl.TRIANGLES, e.count, gl.UNSIGNED_SHORT, 0);
    }
    for (const k of Object.values(al)) gl.disableVertexAttribArray(k);
  }

  function display(center, a, p, mat) {
    pivot = center;
    yaw = Math.PI + a;
    pitch = p;
    material = mat;
    const w = c.width,
      hh = c.height;
    gl.useProgram(prog);
    setEnv(prog);
    gl.uniform4fv(gl.getUniformLocation(prog, 'pivot'), pivot);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, clayTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, napTex);
    gl.uniform1f(u.material, material);
    gl.uniform1f(u.detail, detail);
    gl.uniform1f(u.yaw, yaw);
    gl.uniform1f(u.pitch, pitch);
    gl.uniform1f(u.scale, 0.57 * zoom);
    gl.uniform1f(u.aspect, w / hh);
    for (let j = 0; j < draws.length; j++) {
      if (j > 0 && !exploded && !bare && activeAccessory === 'headphones') continue;
      const d = draws[j];
      gl.uniform1f(u.offset, exploded ? [0, -0.45, 0.45][j] : 0);
      gl.uniform1f(u.earAO, !exploded && j !== 0 ? 1 : 0);
      if (accShadows[j] && !bare) {
        gl.bindBuffer(gl.ARRAY_BUFFER, accShadows[j]);
        gl.enableVertexAttribArray(aoLoc);
        gl.vertexAttribPointer(aoLoc, 1, gl.FLOAT, false, 0, 0);
      } else {
        gl.disableVertexAttribArray(aoLoc);
        gl.vertexAttrib1f(aoLoc, 1);
      }
      for (let k = 0; k < 2; k++) {
        gl.bindBuffer(gl.ARRAY_BUFFER, k ? d.n : d.p);
        gl.enableVertexAttribArray(loc[k]);
        gl.vertexAttribPointer(loc[k], 3, gl.FLOAT, false, 0, 0);
      }
      const e = pick(d);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.i);
      gl.drawElements(gl.TRIANGLES, e.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disableVertexAttribArray(aoLoc);
    drawAccessories();
    if (material === 6 || material === 7) {
      drawTubes();
    }
    if (material === 0 || material === 2 || material === 3) {
      gl.useProgram(fp);
      setEnv(fp);
      gl.uniform4fv(gl.getUniformLocation(fp, 'pivot'), pivot);
      for (const [k, v] of Object.entries({ yaw, pitch, scale: 0.57 * zoom, aspect: w / hh, material, detail }))
        gl.uniform1f(fu[k], v);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for (let j = 0; j < draws.length; j++) {
        if (j > 0 && !exploded && !bare && activeAccessory === 'headphones') continue;
        const d = draws[j];
        gl.uniform1f(fu.offset, exploded ? [0, -0.45, 0.45][j] : 0);
        gl.uniform1f(fu.earAO, !exploded && j !== 0 ? 1 : 0);
        const curved = material === 6 || material === 7;
        gl.bindBuffer(gl.ARRAY_BUFFER, curved ? curvedFibers(d.fib) : d.fib.buffer);
        for (let k = 0; k < 3; k++) {
          gl.enableVertexAttribArray(fl[k]);
          gl.vertexAttribPointer(fl[k], k === 2 ? 1 : 3, gl.FLOAT, false, 28, k === 0 ? 0 : k === 1 ? 12 : 24);
        }
        let ratio = [0.23, 0.62, 1][quality] * (material === 2 ? 0.38 : 1);
        gl.drawArrays(gl.LINES, 0, Math.floor(d.fib.num * ratio) * (curved ? 6 : 2));
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      for (const k of fl) gl.disableVertexAttribArray(k);
    }
  }
  // Accessories load after the first playable frame; the base spirit is already complete.
  const sdv = `attribute vec3 p;uniform float yaw,pitch,offset;uniform vec3 csX,csY,csZ,csC,csS;vec3 rot(vec3 v){float a=cos(yaw),b=sin(yaw);v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z);a=cos(pitch);b=sin(pitch);return vec3(v.x,a*v.y-b*v.z,b*v.y+a*v.z);}void main(){vec3 v=rot(p+vec3(offset,0.,0.));vec3 eye=v*.307+pivot.xyz;vec3 d=eye-csC;gl_Position=vec4(dot(d,csX)*csS.x,dot(d,csY)*csS.y,dot(d,csZ)*csS.z,1.);}`;
  const sp = gl.createProgram();
  gl.attachShader(sp, shader(gl.VERTEX_SHADER, sdv));
  gl.attachShader(sp, shader(gl.FRAGMENT_SHADER, 'precision highp float;void main(){gl_FragColor=vec4(1.);}'));
  gl.linkProgram(sp);
  if (!gl.getProgramParameter(sp, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(sp));
  const spU = Object.fromEntries(
      ['yaw', 'pitch', 'offset', 'pivot', 'csX', 'csY', 'csZ', 'csC', 'csS', 'cshadow', 'bgScene'].map(k => [
        k,
        gl.getUniformLocation(sp, k),
      ]),
    ),
    spP = gl.getAttribLocation(sp, 'p');
  gl.useProgram(sp);
  if (spU.cshadow) gl.uniform1i(spU.cshadow, 11);
  if (spU.bgScene) gl.uniform1i(spU.bgScene, 12);
  function pose(center, a, p, mat) {
    pivot = center;
    yaw = Math.PI + a;
    pitch = p;
    material = mat;
  }
  function drawShadow(cs) {
    gl.useProgram(sp);
    gl.uniform4fv(spU.pivot, pivot);
    gl.uniform1f(spU.yaw, yaw);
    gl.uniform1f(spU.pitch, pitch);
    gl.uniform1f(spU.offset, 0);
    for (const k of ['csX', 'csY', 'csZ', 'csC', 'csS']) gl.uniform3fv(spU[k], cs[k]);
    gl.enableVertexAttribArray(spP);
    const one = d => {
      gl.bindBuffer(gl.ARRAY_BUFFER, d.p);
      gl.vertexAttribPointer(spP, 3, gl.FLOAT, false, 0, 0);
      const e = d.lod[2]; // 그림자는 늘 가벼운 모양으로
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.i);
      gl.drawElements(gl.TRIANGLES, e.count, gl.UNSIGNED_SHORT, 0);
    };
    for (let j = 0; j < draws.length; j++) {
      if (j > 0 && !bare && activeAccessory === 'headphones') continue;
      one(draws[j]);
    }
    if (!bare) for (const d of accDraws) one(d);
    gl.disableVertexAttribArray(spP);
  }
  return {
    display,
    selectAccessory,
    use,
    load,
    pose,
    drawShadow,
    hat: () => activeAccessory,
    bare: b => {
      bare = b;
    },
    pick(ex, ey) {
      const l = Math.hypot(ex, ey, 1),
        d = [ex / l, ey / l, -1 / l],
        b = d[0] * pivot[0] + d[1] * pivot[1] + d[2] * pivot[2],
        q = b * b - (pivot[0] ** 2 + pivot[1] ** 2 + pivot[2] ** 2 - 0.307 * 0.307);
      if (q < 0) return null;
      const t = b - Math.sqrt(q),
        v = [0, 1, 2].map(k => (d[k] * t - pivot[k]) / 0.307);
      let a = Math.cos(pitch),
        s = Math.sin(pitch);
      const y = a * v[1] + s * v[2],
        z = -s * v[1] + a * v[2];
      a = Math.cos(yaw);
      s = Math.sin(yaw);
      return [s * z - a * v[0], y, -s * v[0] - a * z];
    },
    setEnv: e => Object.assign(env, e),
  };
}
let FOC = 2.67; // 화각 (지붕 아래로 들어가면 넓어짐)
