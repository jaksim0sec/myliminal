// 구름은 한 종류. 하늘 구름과 구름 바닥이 같은 3D 노이즈·같은 빛 계산을 씀
//   하늘: 구름층을 광선으로 훑어 360° 그림 한 장에 구움 (해가 움직이거나 양이 바뀌면 조금씩 다시)
//   바닥: 매 프레임 절반 해상도로 부피를 훑고, 장면 깊이에 맞춰 얹음 → 벽·문 밑동이 부드럽게 잠김
let N3_READY = false;
function noise3() {
  if (N3_READY) return;
  N3_READY = true;
  const n = 64,
    d = new Uint8Array(n * n * n),
    q = SRNG(31),
    oc = [4, 8, 16].map(k => {
      const p = new Float32Array(k * k * k * 3);
      for (let i = 0; i < p.length; i++) p[i] = q();
      return [k, p];
    }),
    W = [0.6, 0.27, 0.13];
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let w = 0;
        for (let o = 0; o < 3; o++) {
          const k = oc[o][0],
            p = oc[o][1],
            X1 = (x / n) * k,
            Y1 = (y / n) * k,
            Z1 = (z / n) * k,
            i = X1 | 0,
            j = Y1 | 0,
            l = Z1 | 0;
          let m = 9;
          for (let c0 = -1; c0 < 2; c0++)
            for (let b = -1; b < 2; b++)
              for (let a = -1; a < 2; a++) {
                const e = (((l + c0 + k) % k) * k * k + ((j + b + k) % k) * k + ((i + a + k) % k)) * 3,
                  dx0 = i + a + p[e] - X1,
                  dy0 = j + b + p[e + 1] - Y1,
                  dz0 = l + c0 + p[e + 2] - Z1,
                  D = dx0 * dx0 + dy0 * dy0 + dz0 * dz0;
                if (D < m) m = D;
              }
          w += (1 - Math.sqrt(m)) * W[o];
        }
        d[(z * n + y) * n + x] = clamp(w * 300 - 12, 0, 255);
      }
  const t = g.createTexture();
  g.activeTexture(g.TEXTURE0 + TU.N3);
  g.bindTexture(g.TEXTURE_3D, t);
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  g.texImage3D(g.TEXTURE_3D, 0, g.R8, n, n, n, 0, g.RED, g.UNSIGNED_BYTE, d);
  g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
  for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D, a, g.REPEAT);
  g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.generateMipmap(g.TEXTURE_3D);
  g.activeTexture(g.TEXTURE7);
}

// ---------- 하늘 구름 (단위: km) ----------
const F_PANO = `precision highp sampler3D;in vec2 U;out vec4 frag;uniform sampler3D nz3;uniform vec3 L;uniform float cov;
const float RE=420.,BASE=1.35,TH=2.9;
float shell(vec3 d,float r){float b=d.y*RE;return -b+sqrt(max(b*b+r*(2.*RE+r),0.));}
float alt(vec3 p){return length(p+vec3(0.,RE,0.))-RE;}
float weather(vec2 p){float a=textureLod(nz3,vec3(p*.040,.31),0.).r,b=textureLod(nz3,vec3(p*.105+.4,.77),0.).r,c=textureLod(nz3,vec3(p*.013+.2,.55),0.).r;return a*.50+b*.28+c*.30;}
float den(vec3 p,bool hi){float h=(alt(p)-BASE)/TH;if(h<=0.||h>=1.)return 0.;float w=weather(p.xz),c=smoothstep(.86-cov*.62,1.12-cov*.62,w);if(c<.01)return 0.;
 float pr=smoothstep(0.,.07,h)*smoothstep(.12+c*.88,.02+c*.50,h);float n=textureLod(nz3,p*.155,0.).r*.62+textureLod(nz3,p*.41+.3,0.).r*.27;n+=hi?textureLod(nz3,p*1.05+.6,0.).r*.14+textureLod(nz3,p*2.6+.1,0.).r*.07:.10;
 return clamp((n-1.02+pr*(.52+.42*c))*5.5,0.,1.);}
void main(){float v=U.y,el=1.5708*(v*.35+v*v*.65),az=(U.x-.5)*6.28318;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));float t0=shell(d,BASE),t1=min(shell(d,BASE+TH),t0+26.);if(t0>62.){frag=vec4(0);return;}
 float st=(t1-t0)/64.,t=t0+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec2 C=vec2(0);float Tr=1.,mu=dot(d,L),ph=.70+.42*pow(max(mu*.5+.5,0.),3.);
 for(int k=0;k<64;k++){if(t>t1||Tr<.02)break;vec3 p=d*t;float s=den(p,true);if(s>.01){float o=0.,ls=.10;vec3 q=p;for(int j=0;j<5;j++){q+=L*ls;o+=den(q,false)*ls;ls*=1.85;}
   float li=exp(-o*6.)*.88+exp(-o*1.3)*.24,pw=1.-exp(-s*st*14.-o*4.),h=clamp((alt(p)-BASE)/TH,0.,1.);float a1=1.-exp(-s*st*11.);C+=Tr*a1*vec2(li*(.5+.5*pw)*ph,.52+.48*smoothstep(0.,.55,h));Tr*=1.-a1;}t+=st;}
 float far=smoothstep(62.,26.,t0);frag=vec4(C,0.,1.-Tr)*far;}`;
// ---------- 구름 바닥 ----------
const SEA_H = `uniform sampler2D seaT;uniform vec3 segA,segB;
float seaH(vec2 p,float l){vec2 q=mat2(.8,.6,-.6,.8)*p;vec4 a=textureLod(seaT,p/62.,l);float h=a.r*.72+a.a*.33+textureLod(seaT,q/171.+.31,l*.5).a*1.6+2.2;
 vec2 e=segB.xz-segA.xz;float k=clamp(dot(p-segA.xz,e)/max(dot(e,e),1e-4),0.,1.);float d=length(p-segA.xz-e*k);return mix(min(h,mix(segA.y,segB.y,k)),h,smoothstep(.5,3.,d+k*.4));}`;
const F_VOL = `precision highp sampler3D;
${SP_F}
in vec2 U;uniform sampler3D nz3;uniform sampler2D depT;uniform vec2 uvS;${SEA_H}
float one(vec3 p){vec3 q=p;q.y-=shY;vec2 uv=(q.xz+shOff*q.y+shC)/56.+.5;if(max(abs(uv.x-.5),abs(uv.y-.5))>.49)return 1.;return texture(sun,vec3(uv,.5-.045*q.y-.004));}
void main(){ambC=ambU;vec2 st=(U*2.-1.)*vec2(aspect,1.)/foc;vec3 d=normalize(vec3(st.x,st.y*view.w-view.z,-view.w-st.y*view.z));d.xz=mat2(view.x,-view.y,view.y,view.x)*d.xz;
 float nd=textureLod(depT,U*uvS,0.).r*2.-1.;vec3 fw=vec3(-view.y*view.w,-view.z,-view.x*view.w);float tm=nd>.99999?420.:.16004/(1.000533-nd)/max(dot(d,fw),.05);tm=min(tm,420.);
 const float TOP=5.3;float t=.12;if(eye.y>TOP){if(d.y>-.0004){frag=vec4(0);return;}t=(eye.y-TOP)/-d.y;}else if(d.y>0.)tm=min(tm,(TOP-eye.y)/max(d.y,1e-4));
 float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 S=sunLin(),K0=skyLin(),C=vec3(0);K0=mix(vec3(dot(K0,vec3(.3,.5,.2))),K0,.92);S=mix(S,vec3(dot(S,vec3(.3,.5,.2))),.72*smoothstep(.15,.5,sunL.y));float Tr=1.,hitT=-1.,sh=1.;vec3 occ=vec3(1.);vec3 Lg=normalize(vec3(sunL.x,max(sunL.y,.22),sunL.z));
 t+=j*(.06+t*.012);
 for(int i=0;i<60;i++){if(t>=tm||Tr<.025)break;vec3 p=eye+d*t;float l=max(0.,log2(t*.05)),h=seaH(p.xz,l),g=p.y-h;
  if(g>.95){t+=max((g-.75)*.72,.05+t*(.012+.02*smoothstep(15.,60.,t)));continue;}
  float fd=1./(1.+t*.022),sf=.42+t*.007;vec3 q=p+vec3(time*.035,-time*.012,time*.02);float n=textureLod(nz3,q*.115,l*.6).r*.60+textureLod(nz3,q*.34,l*.8).r*.28;if(t<34.)n+=textureLod(nz3,q*.93+.4,l).r*.15;else n+=.075;
  float ds=clamp((-g+(n-.50)*1.75*fd-.12)/sf,0.,1.),stp=.075+t*(.0155+.02*smoothstep(15.,60.,t));
  if(ds>.004){if(hitT<0.){hitT=t;{float r=.30+t*.02,a0=j*6.283;sh=0.;for(int m=0;m<6;m++){float k=a0+float(m)*2.4;sh+=one(p+vec3(cos(k)*r*sqrt(float(m)*.18+.1),.12,sin(k)*r*sqrt(float(m)*.18+.1)));}sh=mix(.55,1.,sh/6.);}sh*=mix(.72,1.,charShadow(p));occ=inside(p);}
   float o=0.;vec3 r=p+Lg*.28;o+=clamp(seaH(r.xz,l+.5)-r.y+(n-.5)*.9,0.,1.);r=p+Lg*.85;o+=1.4*clamp(seaH(r.xz,l+1.)-r.y,0.,1.2);r=p+Lg*2.1;o+=1.6*clamp(seaH(r.xz,l+1.)-r.y,0.,1.4);
   float li=exp(-o*2.1)*.80+exp(-o*.5)*.26,up=clamp(.5+g*.55+(n-.5)*.9,0.,1.);
   vec3 c=S*li*sh*.60+K0*occ*(.34+.60*up*up)+S*.05*sh;float a=1.-exp(-ds*stp*(5.5+4./(.4+t*.06)));C+=Tr*a*c;Tr*=1.-a;}
  t+=ds>.004?stp:max(stp*.8,(g-.2)*.5);}
 if(t<tm-.01&&Tr>.025&&d.y<.02){if(hitT<0.)occ=inside(eye+d*t);hitT=max(max(hitT,t),(eye.y-2.4)/max(-d.y,.0004));vec2 fp=eye.xz+d.xz*min(hitT,900.);float fl=max(0.,log2(hitT*.06));vec4 ft=textureLod(seaT,fp/62.,fl)*.6+textureLod(seaT,fp/23.,fl+1.)*.4;float fg=clamp((ft.g-.62)*2.2+.55,0.,1.);C+=Tr*(S*sh*(.12+.50*fg*ft.b)+K0*occ*(.36+.62*fg));Tr=0.;} // 횟수가 모자라 못 닿은 광선은 구름으로 메움
 float A=1.-Tr;if(hitT<0.||A<.004){frag=vec4(0);return;}if(Tr<.10||t>=419.){C/=max(A,.001);A=t<tm?1.:A;C*=A;}
 vec3 c=disp(C/max(A,.001)*.98);c=mix(c,mix(skyH,vec3(1.),.10*(1.-night)),smoothstep(50.,390.,hitT)*.85);A*=1.-smoothstep(110.,380.,hitT);frag=vec4(c*A,A);}`;
// 절반 해상도 결과를 깊이에 맞춰 확대 (문틀·정령 가장자리에 번짐이 안 생기게)
const F_COMP = `in vec2 U;out vec4 frag;uniform sampler2D volT,depT;uniform vec2 uvS,hs,uvV;float dz(vec2 u){return .16004/(1.000533-min(textureLod(depT,u*uvS,0.).r*2.-1.,.99999));}
void main(){float z=dz(U);vec2 p=U*hs-.5,f=fract(p),b=(floor(p)+.5)/hs,o=1./hs;vec4 s=vec4(0);float w=0.;for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec2 u=b+vec2(i,j)*o;float k=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)+.02,e=abs(dz(u)-z)/max(z,.1);k*=1./(.02+e*e*40.);s+=textureLod(volT,u*uvV,0.)*k;w+=k;}frag=s/w;}`;
spProg('pano', V_FS, F_PANO);
spProg('vol', V_FS, F_VOL);
spProg('comp', V_FS, F_COMP);

const CLW = 2048,
  CLH = 512,
  Clouds = { y: -1, L: null, cov: -1, ready: false, f: null, cur: 0 };
function cloudSetup() {
  if (Clouds.f) return;
  noise3();
  Clouds.tx = [TU.CL2, TU.CL].map(un => {
    const t = stex(un, CLW, CLH, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, null, false);
    g.activeTexture(g.TEXTURE0 + un);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT);
    g.activeTexture(g.TEXTURE7);
    return t;
  });
  Clouds.f = Clouds.tx.map(t => {
    const f = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, f);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    return f;
  });
}
// 바뀐 게 있으면 한 프레임에 몇 줄씩 다시 굽고, 다 되면 바꿔 끼움
function cloudFrame(S, rows = 8) {
  cloudSetup();
  const L = norm3([S.sunD[0] * 1.5, Math.max(0.4, abs(S.sunD[1])), 0.5]);
  if (
    Clouds.y < 0 &&
    (!Clouds.L || abs(Clouds.cov - Space.cov) > 0.012 || Clouds.L[0] * L[0] + Clouds.L[1] * L[1] + Clouds.L[2] * L[2] < 0.992)
  ) {
    Clouds.y = 0;
    Clouds.L = L;
    Clouds.cov = Space.cov;
  }
  if (Clouds.y < 0) return;
  const q = SPG.pano;
  g.bindFramebuffer(g.FRAMEBUFFER, Clouds.f[Clouds.cur]);
  g.viewport(0, 0, CLW, CLH);
  g.enable(g.SCISSOR_TEST);
  g.scissor(0, Clouds.y, CLW, rows);
  g.disable(g.DEPTH_TEST);
  g.disable(g.BLEND);
  g.useProgram(q.p);
  g.uniform1i(q.u.nz3, TU.N3);
  g.uniform3fv(q.u.L, Clouds.L);
  g.uniform1f(q.u.cov, 0.14 + 0.5 * Clouds.cov);
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.disable(g.SCISSOR_TEST);
  Clouds.y += rows;
  if (Clouds.y >= CLH) {
    Clouds.y = -1;
    Clouds.ready = true;
    g.activeTexture(g.TEXTURE0 + TU.CL);
    g.bindTexture(g.TEXTURE_2D, Clouds.tx[Clouds.cur]);
    Clouds.cur ^= 1;
    g.activeTexture(g.TEXTURE0 + TU.CL2);
    g.bindTexture(g.TEXTURE_2D, null);
    g.activeTexture(g.TEXTURE7);
  }
}

let voW = 0,
  voH = 0,
  voF = null,
  voT = null,
  dpF = null,
  dpT = null,
  seaTx = null;
function volTargets() {
  const w = sceneW,
    h = sceneH;
  if (w === voW && h === voH) return;
  if (voF) {
    g.deleteFramebuffer(voF);
    g.deleteTexture(voT);
    g.deleteFramebuffer(dpF);
    g.deleteTexture(dpT);
  }
  voW = w;
  voH = h;
  voT = stex(TU.VO, Math.ceil(w / 2), Math.ceil(h / 2), g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, null, false);
  voF = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, voF);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, voT, 0);
  dpT = g.createTexture();
  g.activeTexture(g.TEXTURE0 + TU.DP);
  g.bindTexture(g.TEXTURE_2D, dpT);
  g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, w, h);
  for (const [a, b] of [
    [g.TEXTURE_MIN_FILTER, g.NEAREST],
    [g.TEXTURE_MAG_FILTER, g.NEAREST],
    [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
    [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  ])
    g.texParameteri(g.TEXTURE_2D, a, b);
  dpF = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, dpF);
  g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, dpT, 0);
  g.drawBuffers([g.NONE]);
  g.readBuffer(g.NONE);
  g.activeTexture(g.TEXTURE7);
}
function seaReady() {
  if (seaTx) return;
  seaHeights();
  seaTx = stex(TU.SEA, 512, 512, g.RGBA16F, g.RGBA, g.FLOAT, seaD, true, true);
}
function drawCloudFloor(w, h) {
  seaReady();
  noise3();
  volTargets();
  g.bindFramebuffer(g.READ_FRAMEBUFFER, msFB);
  g.bindFramebuffer(g.DRAW_FRAMEBUFFER, dpF);
  g.blitFramebuffer(0, 0, sceneW, sceneH, 0, 0, sceneW, sceneH, g.DEPTH_BUFFER_BIT, g.NEAREST);
  const hw = Math.max(4, Math.ceil(w / 2)),
    hh = Math.max(4, Math.ceil(h / 2));
  g.bindFramebuffer(g.FRAMEBUFFER, voF);
  g.viewport(0, 0, hw, hh);
  g.disable(g.DEPTH_TEST);
  g.disable(g.BLEND);
  g.bindVertexArray(null);
  const l = spUse('vol', false);
  g.uniform1i(l.nz3, TU.N3);
  g.uniform1i(l.depT, TU.DP);
  g.uniform2f(l.uvS, w / sceneW, h / sceneH);
  const E = SP_PAL.eye,
    k = UI.editMode ? 0 : 1;
  g.uniform3f(l.segA, X, HY - 0.1, Z);
  g.uniform3f(l.segB, lerp(X, E[0], k), Math.max(HY - 0.1, lerp(HY, E[1], k) - 1.1), lerp(Z, E[2], k));
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.bindFramebuffer(g.FRAMEBUFFER, msFB);
  g.viewport(0, 0, w, h);
  const q = SPG.comp;
  g.useProgram(q.p);
  g.uniform1i(q.u.volT, TU.VO);
  g.uniform1i(q.u.depT, TU.DP);
  g.uniform2f(q.u.uvS, w / sceneW, h / sceneH);
  g.uniform2f(q.u.hs, hw, hh);
  g.uniform2f(q.u.uvV, hw / Math.ceil(sceneW / 2), hh / Math.ceil(sceneH / 2));
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.depthMask(false);
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.depthMask(true);
  g.disable(g.BLEND);
  g.enable(g.DEPTH_TEST);
  g.useProgram(P);
}

// ---------- 공간 바꾸기 ----------
function setSpace(o, quiet) {
  const og = Space.ground;
  if (o.g !== undefined) Space.ground = ['meadow', 'water', 'cloud'].includes(o.g) ? o.g : 'meadow';
  if (o.c !== undefined) Space.cov = clamp(+o.c || 0);
  if (o.n !== undefined) Space.moon = o.n ? 1 : 0;
  if (Space.ground !== og) {
    for (const t of tiles.values()) freeTile(t);
    tiles.clear();
    wildSpawned.clear();
    Props.wild = [];
    groundReset();
  }
  if (!quiet) {
    Props._emit('space', {});
    Hist.commit();
  }
  spaceCells();
}
function groundReset() {
  flatUpdate();
  for (const p of Props.list) propDerive(p);
  assemblyResolve();
  bakedOff = [99, 99];
  HY = floorAt(X, Z);
}
const spaceDump = () =>
  TerrainTheme.id === 'meadow' && Space.ground === 'meadow' && Space.cov === COV0 && !Space.moon
    ? []
    : [{ id: 'space', x: 0, y: 0, m: { v: 2, g: Space.ground, c: r3(Space.cov), n: Space.moon, th: TerrainTheme.id, tv:1 } }];
function spaceCells() {
  const cr = document.getElementById('cloudRange');
  if (cr && document.activeElement !== cr) cr.value = Space.cov;
  if (typeof Drawer !== 'undefined')
    for (const q of Drawer.cells)
      if (q.space) q.el.classList.toggle('on', (q.on = q.space.g ? Space.ground === q.space.g : !!Space[q.space.k]));
}
// 구조물 밑은 땅을 고름. 바뀐 자리의 타일만 다시 만듦
function flatUpdate() {
  const old = FLATS;
  FLATS = [];
  if (Space.ground === 'meadow')
    for (const p of structs()) {
      if ((p._drag && !p._rise)||p.y>p._groundY+.38) continue;
      const G = structGeo(p);
      FLATS.push({
        x: p.x,
        z: p.z,
        cs: cos(p.yaw),
        sn: sin(p.yaw),
        hw: G.hw + (G.rise ? 1.6 : 0.5),
        hl: p.meta.inf ? 170 : p._hl + 0.5,
        y: p.y - 0.02,
        f: p.meta.inf ? 7 : 3.2,
        k: [p.x, p.z, p.yaw, p._hl, G.hw, p.y, p.meta.inf].join(),
      });
    }
  const a = new Set(old.map(q => q.k)),
    b = new Set(FLATS.map(q => q.k)),
    ch = old.filter(q => !b.has(q.k)).concat(FLATS.filter(q => !a.has(q.k)));
  if (!ch.length) return false;
  for (const t of tiles.values())
    for (const q of ch) {
      const dx0 = t.i * 8 + 4 - q.x,
        dz0 = t.j * 8 + 4 - q.z;
      if (abs(q.cs * dx0 - q.sn * dz0) < q.hw + q.f + 6 && abs(q.sn * dx0 + q.cs * dz0) < q.hl + q.f + 6) {
        t.stale = true;
        break;
      }
    }
  return true;
}
function flatH(x, z, y) {
  let weighted=0,weight=0,blend=0;
  for (const q of FLATS) {
    const dx0 = x - q.x,
      dz0 = z - q.z,
      a = abs(q.cs * dx0 - q.sn * dz0) - q.hw,
      b = abs(q.sn * dx0 + q.cs * dz0) - q.hl;
    if (a > q.f || b > q.f) continue;
    const d = hypot(Math.max(a, 0), Math.max(b, 0));
    if(d<q.f){const w=1-smooth(0,q.f,d);weighted+=q.y*w;weight+=w;blend=Math.max(blend,w);}
  }
  return weight?lerp(y,weighted/weight,blend):y;
}

function spaceUpdate(dt) {
  litStep(dt);
  const e = 1 - Math.exp(-dt * 3),
    ip = insideOf(X, Z);
  if (ip && ip._in) {
    const l = (ip._in[0] + ip._in[1] + ip._in[2]) / 3;
    Space.inE = lerp(Space.inE, clamp(1.1 * Math.pow(0.6 / l, 0.75), 1.15, 4.4), e);
  }
  Space.inP = ip;
  Space.inK = lerp(Space.inK, ip && !UI.editMode ? 1 : 0, e);
  Space.cut = UI.editMode ? lerp(Space.cut, 1.35, 1 - Math.exp(-dt * 7)) : Space.cut > 12 ? 50 : Space.cut + dt * 9;
  bigK = lerp(bigK, Clouds.ready ? 1 : 0, e * 0.5);
  moonK = lerp(moonK, Space.moon, e);
  FOC = typeof hd!=='undefined'&&hd?.cam ? hd.cam.FOC : lerp(2.67, 1.72, Space.inK * Space.inK * (3 - 2 * Space.inK));
  const f = !Jump.air&&walkSurface?.x===X&&walkSurface?.z===Z?walkSurface.y:floorAt(X,Z);
  if (!jumpStep(f, dt)) HY = abs(f - HY) > 1.2 ? f : lerp(HY, f, 1 - Math.exp(-dt * 17));
}
