// 소품 종류 등록
//   def = {
//     id, name, cat: 'func'|'show'|'link'|'deco',
//     radius   : 충돌·선택 반경 (배율 1 기준, m)
//     height   : 높이 (선택 박스·쌓기 기준)
//     scale    : [최소, 최대] 배율
//     one      : 하나만 놓을 수 있는 것. 또 놓으려 하면 보여 줄 말. gone(p)가 참이면 없는 것으로 치고, 새로 놓을 때 치움
//     meta     : 기본 메타데이터 (저장 시 기본값과 다른 것만 기록)
//     variant  : meta → 문자열. 같은 문자열이면 메시 공유, 다르면 새로 빌드
//     build    : (meta) → 원점, +z 정면, 배율 1로 A 버퍼에 지오메트리를 쌓음
//     light    : 선택. {at:[x,y,z] 로컬, dir:true=정면 원뿔/false=전방위, color, power, flicker}
//                또는 meta → 그 객체 (메타에 따라 광원 위치가 바뀔 때)
//   }
const PropTypes = new Map();
const PROP_CATS = ['func', 'show', 'link', 'deco'];
function registerProp(def) {
  for (const k of ['id', 'name', 'cat', 'radius', 'height', 'build'])
    if (def[k] === undefined) throw Error('registerProp: ' + k + ' 누락 (' + def.id + ')');
  if (!PROP_CATS.includes(def.cat)) throw Error('registerProp: 알 수 없는 cat ' + def.cat);
  PropTypes.set(def.id, Object.assign({ scale: [0.6, 1.6], meta: {}, variant: m => JSON.stringify(m), light: null }, def));
}

// 브라운관 3종. 모델 빌더는 props/models-crt 모듈.
const CRT_TS = 1.3;
const crtLight = (d, TS) => ({
  at: [DS[d].scx * TS, DS[d].scy * TS - 0.03, (DS[d].scz + 0.02) * TS],
  dir: true,
  color: [0.72, 0.8, 1],
  power: 1,
  flicker: true,
});
const crtBuild = (d, TS) => m =>
  buildAnyTV(
    {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      tilt: 0,
      seed: (m.tone + 0.5) / 6,
      wood: m.wood,
      design: d,
      noAnt: !m.antenna,
      noCable: !m.cable,
      scale: TS,
    },
    true,
  );
registerProp({
  id: 'crt',
  antennaH: true,
  name: '브라운관 TV',
  cat: 'func',
  radius: 0.44 * CRT_TS,
  height: (DS[0].h - 0.03) * CRT_TS,
  meta: { tone: 0, wood: false, antenna: true, cable: true },
  variant: m => [m.tone, m.wood, m.antenna, m.cable].join(),
  build: crtBuild(0, CRT_TS),
  light: crtLight(0, CRT_TS),
});
registerProp({
  id: 'crt-sphere',
  antennaH: true,
  name: '우주형 TV',
  cat: 'func',
  radius: 0.34 * CRT_TS,
  height: (DS[1].h - 0.03) * CRT_TS,
  meta: { tone: 0, antenna: true },
  variant: m => [m.tone, m.antenna].join(),
  build: crtBuild(1, CRT_TS),
  light: crtLight(1, CRT_TS),
});
registerProp({
  id: 'crt-console',
  antennaH: true,
  name: '콘솔 TV',
  cat: 'func',
  radius: 0.44 * CRT_TS * 0.885,
  height: (DS[2].h - 0.03) * CRT_TS * 0.885,
  meta: { tone: 0, antenna: true },
  variant: m => [m.tone, m.antenna].join(),
  build: crtBuild(2, CRT_TS * 0.885),
  light: crtLight(2, CRT_TS * 0.885),
});
