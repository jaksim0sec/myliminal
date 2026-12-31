// 파일로 빠져 있는 그림·모델·글꼴의 주소. 빌드가 채움
//   서버용: '/a/이름.지문.jpg' 같은 주소 / 한 파일용: 그림은 data URI, 모델은 HTML 안의 <script id="asset:이름">
const ASSETS = __ASSETS__;
const ICONS = __ICONS__;
const asset = name => ASSETS[name] || '';
const inlined = name => document.getElementById('asset:' + name);
async function assetJson(name) {
  const el = inlined(name);
  return el ? JSON.parse(el.textContent) : (await fetch(asset(name))).json();
}
async function assetBytes(name) {
  const el = inlined(name);
  if (el) return Uint8Array.from(atob(el.textContent.trim()), c => c.charCodeAt(0));
  return new Uint8Array(await (await fetch(asset(name))).arrayBuffer());
}
const unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
// 그림 파일의 바이트 → 색을 건드리지 않은 그대로의 그림
const bitmap = b =>
  createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
// { 쓰는 이름: 'icons 폴더의 파일 이름' } → { 쓰는 이름: '<svg…>' }
const iconSet = map => Object.fromEntries(Object.entries(map).map(([k, n]) => [k, ICONS[n]]));

// Overlap the base avatar request with world and shader initialization.
const headPartsReady=assetJson('head/parts.json').catch(()=>null);
