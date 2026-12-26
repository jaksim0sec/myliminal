// 화질 단계. 실제로 걸린 시간을 1초쯤씩 모아 보고 저절로 내리고 올림 (0 가장 좋음 ~ 4 가장 가벼움)
//   px 장면을 그리는 픽셀 수 · dpr 마지막 화면 배율 · grass 풀 양 · far 풀이 나는 거리 · aa 계단 없애기
const PERF_KEY = 'meadow-quality-v1',
  LEVELS = [
    { px: 1.75e6, dpr: 2, grass: 1, far: 20, aa: 4 },
    { px: 1.15e6, dpr: 2, grass: 0.7, far: 20, aa: 4 },
    { px: 0.8e6, dpr: 1.6, grass: 0.45, far: 18, aa: 4 },
    { px: 0.52e6, dpr: 1.3, grass: 0.3, far: 15, aa: 2 },
    { px: 0.34e6, dpr: 1, grass: 0.18, far: 12, aa: 2 },
  ];
const Perf = { lv: 0, q: LEVELS[0], fail: -1, warm: 2500, list: [], sum: 0, good: 0, cap: 0, was: 0, stuck: 0, from: 0 };
function perfSet(lv) {
  Perf.lv = clampLv(lv);
  Perf.q = LEVELS[Perf.lv];
  Perf.list.length = Perf.sum = Perf.good = 0;
  Perf.warm = 900; // 바뀐 직후의 끊김은 세지 않음
}
const clampLv = v => Math.max(0, Math.min(LEVELS.length - 1, v | 0));
{
  let s = null;
  try {
    s = localStorage.getItem(PERF_KEY);
  } catch (_) {}
  perfSet(s === null ? (matchMedia('(pointer:coarse)').matches ? 1 : 0) : +s);
  Perf.from = Perf.lv;
  Perf.warm = 2500;
}
// raw 지난 장면부터 걸린 시간, want 원래 걸려야 할 시간 (둘 다 ms)
function perfTick(raw, want) {
  if (raw > 1000) {
    Perf.list.length = Perf.sum = 0; // 다른 창에 갔다 옴
    return;
  }
  if ((Perf.warm -= raw) > 0) return;
  Perf.list.push(raw / Math.max(want, Perf.cap));
  Perf.sum += raw;
  if (Perf.sum < 1000 || Perf.list.length < 6) return;
  const med = Perf.list.sort((a, b) => a - b)[Perf.list.length >> 1],
    ms = Perf.sum / Perf.list.length,
    span = Perf.sum;
  Perf.list.length = Perf.sum = 0;
  if (med > 1.3 && Perf.lv < LEVELS.length - 1) {
    // 아무리 내려도 33ms 그대로면 기기가 30번으로 묶은 것(절전 모드). 화질을 되돌리고 그 속도에 맞춤
    Perf.stuck = ms > 31 && ms < 36 && abs(ms - Perf.was) < 1.2 ? Perf.stuck + 1 : 0;
    Perf.was = ms;
    if (Perf.stuck > 1) {
      Perf.cap = 33.4;
      Perf.fail = -1;
      perfSet(Perf.from);
      return;
    }
    Perf.fail = Math.max(Perf.fail, Perf.lv);
    perfSet(Perf.lv + (med > 2.2 ? 2 : 1));
    perfSave();
  } else if (med < 1.12) {
    Perf.good += span;
    if (Perf.good > 15000 && Perf.lv > 0 && Perf.lv - 1 > Perf.fail) {
      perfSet(Perf.lv - 1);
      perfSave();
    }
  } else Perf.good = 0;
}
function perfSave() {
  try {
    localStorage.setItem(PERF_KEY, Perf.lv);
  } catch (_) {}
}
