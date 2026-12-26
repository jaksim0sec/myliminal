// 빌드:  node build.mjs            → public/ (서버에 올릴 파일)
//        node build.mjs --single   → dist/single.html (더블클릭으로 여는 한 파일, 서버 기능은 이 기기 안에서만)
//   src/modules.json 순서대로 이어 붙여 스크립트 하나로 만듦 (모듈끼리 같은 범위를 씀)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { transform } from 'esbuild';

const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const at = (...p) => path.join(root, ...p);
const read = f => fs.readFileSync(at(f), 'utf8');
const single = process.argv.includes('--single');
const out = at(single ? 'dist' : 'public');
const hash = b => createHash('sha256').update(b).digest('hex').slice(0, 10);
const TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? walk(f, base) : [path.relative(base, f).split(path.sep).join('/')];
  });
}
function put(name, body) {
  const f = path.join(out, name);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, body);
}

// 1. 에셋
if (!single) {
  fs.rmSync(path.join(out, 'a'), { recursive: true, force: true });
  for (const f of walk(at('static'))) put(f, fs.readFileSync(at('static', f)));
}
const map = {},
  embedded = [];
for (const f of walk(at('assets')).sort()) {
  const ext = f.split('.').pop(),
    body = fs.readFileSync(at('assets', f));
  if (!TYPE[ext] && ext !== 'json' && ext !== 'bin') continue; // 라이선스 글 같은 것
  if (single) {
    if (TYPE[ext]) map[f] = `data:${TYPE[ext]};base64,${body.toString('base64')}`;
    else
      embedded.push(
        `<script type="text/plain" id="asset:${f}">${ext === 'json' ? body.toString('utf8').replaceAll('</', '<\\/') : body.toString('base64')}</script>`,
      );
  } else {
    const url = `/a/${f.slice(0, -ext.length - 1).replaceAll('/', '-')}.${hash(body)}.${ext}`;
    put(url, body);
    map[f] = url;
  }
}
const inCss = s =>
  s.replace(/url\(\/@asset\/([^)]+)\)/g, (_, f) => {
    if (!map[f]) throw Error('에셋 없음: ' + f);
    return `url(${map[f]})`;
  });

// 2. 아이콘. brand/ 에 공식 로고 svg를 넣으면 공유 화면의 같은 이름 아이콘을 대신함
const icons = {};
for (const dir of ['src/icons', 'src/brand'])
  if (fs.existsSync(at(dir)))
    for (const f of fs.readdirSync(at(dir)))
      if (f.endsWith('.svg')) icons[(dir.endsWith('brand') ? 'brand-' : '') + f.slice(0, -4)] = read(`${dir}/${f}`).trim();
const icon = (name, cls) => {
  const s = icons[name];
  if (!s) throw Error('아이콘 없음: ' + name);
  return cls ? s.replace('<svg', `<svg class="${cls}"`) : s;
};

// 3. 스크립트·스타일
const fonts = Object.fromEntries(Object.entries(map).filter(([f]) => !f.startsWith('fonts/')));
let js = JSON.parse(read('src/modules.json'))
  .map(f => `// ---- ${f}\n${read('src/' + f)}`)
  .join('\n');
js = js.replace('__ASSETS__', () => JSON.stringify(fonts)).replace('__ICONS__', () => JSON.stringify(icons));
js = (await transform(js, { minify: true, charset: 'utf8', target: 'es2022', legalComments: 'none' })).code;
let css = inCss(
  fs
    .readdirSync(at('src/styles'))
    .sort()
    .map(f => read('src/styles/' + f))
    .join('\n'),
);
css = (await transform(css, { loader: 'css', minify: true, charset: 'utf8' })).code;

// 4. HTML
//   줄바꿈은 읽기 좋으라고 넣은 것이라 지움 (태그 사이에 빈 글자가 끼면 화면과 코드가 달라짐)
//   {{icon 이름}} · {{icon 이름 클래스}} · {{icon brand-instagram|image-square}} (앞의 것이 없으면 뒤의 것)
let html = read('src/index.html')
  .replace(/>\s*\n\s*/g, '>')
  .replace(/\s*\n\s*</g, '<')
  .replace(/\s*\n\s*(\/?>)/g, '$1')
  .replace(/\s*\n\s*/g, ' ')
  .replace(/\{\{icon ([\w|-]+)(?: ([\w-]+))?\}\}/g, (_, n, cls) => icon(n.split('|').find(k => icons[k]) || n, cls));
if (single) {
  put(
    'single.html',
    html
      .replace('<!--CSS-->', () => `<style>${css}</style>`)
      .replace('<!--JS-->', () => `${embedded.join('')}<script>${js}</script>`),
  );
  console.log('dist/single.html', (fs.statSync(path.join(out, 'single.html')).size / 1e6).toFixed(1) + 'MB');
} else {
  const s = `/a/app.${hash(js)}.js`,
    c = `/a/app.${hash(css)}.css`;
  put(s, js);
  put(c, css);
  put(
    'app.html',
    html
      .replace(
        '<!--/META-->',
        () =>
          `<!--/META--><link rel="preload" as="script" href="${s}"><link rel="preload" as="font" type="font/woff2" crossorigin href="${map['fonts/pretendard-ko.woff2']}">`,
      )
      .replace('<!--CSS-->', () => `<link rel="stylesheet" href="${c}">`)
      .replace('<!--JS-->', () => `<script src="${s}"></script>`),
  );
  console.log(
    'public/',
    'js',
    (js.length / 1e3).toFixed(0) + 'KB',
    'css',
    (css.length / 1e3).toFixed(0) + 'KB',
    'html',
    (html.length / 1e3).toFixed(0) + 'KB',
    '에셋',
    Object.keys(map).length + '개',
  );
}
