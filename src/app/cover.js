// 여는 화면: 3D가 준비될 때까지 하늘색 바탕에 공간 이름만. 첫 장면이 그려지면 걷힘
//   서버가 이름과 그 공간의 시간대(data-h)를 미리 심어 둠. 파일로 열면 내 별명과 지금 시각을 씀
const cover = document.getElementById('load'),
  coverN = cover.querySelector('b');
if (!coverN.dataset.h) {
  const h = new Date().getHours();
  coverN.dataset.h = h >= 6 && h < 17 ? 'day' : h >= 5 && h < 20 ? 'dusk' : 'night';
}
try {
  if (!coverN.textContent && !document.querySelector('meta[name="w"]'))
    coverN.textContent = JSON.parse(localStorage.getItem('meadow-home-v1') || '{}').title || '';
} catch (_) {}
function coverOff() {
  if (cover.classList.contains('off') || cover.classList.contains('bad')) return;
  cover.classList.add('off');
  performance.mark('myliminal:first-scene');
  setTimeout(() => (cover.style.display = 'none'), 480);
}
const coverOn = () => cover.style.display !== 'none' && !cover.classList.contains('off');
// 못 여는 경우: 까만 화면 대신 할 수 있는 일을 알려 줌
function coverBad(text, again) {
  cover.classList.remove('off');
  cover.classList.add('bad');
  cover.style.display = '';
  const p = document.createElement('p'),
    b = document.createElement('div');
  p.textContent = text;
  b.className = 'bt w';
  b.setAttribute('role', 'button');
  b.textContent = again ? '다시 열기' : '링크 복사';
  b.onclick = async () => {
    if (again) return location.reload();
    try {
      await navigator.clipboard.writeText(location.href);
      b.textContent = '복사했어요';
    } catch (_) {
      b.textContent = location.href;
    }
  };
  cover.replaceChildren(p, b);
}

// Begin network work before WebGL programs and procedural meshes compile.
const earlyWorld=(()=>{
  const n=document.querySelector('meta[name="w"]')?.content;
  if(!n||n==='@main')return null;
  let mine=false;try{const h=JSON.parse(localStorage.getItem('meadow-home-v1')||'{}');mine=h.name===n&&(h.own||h.key);}catch(_){}
  return fetch('/api/w/'+encodeURIComponent(n)+(mine?'':'?v=1'),{signal:AbortSignal.timeout(12000)})
    .then(async r=>({ok:r.ok,code:r.status,j:await r.json().catch(()=>({}))})).catch(()=>({ok:false,code:0,j:{}}));
})();
