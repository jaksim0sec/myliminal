// 시험용 서버: 빈 DB로 wrangler dev 를 띄움. 애플·유튜브·Gemini는 흉내 서버가 대신 대답함
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const ADMIN = 'admin-key-for-test-only';
export const until = async (f, ms = 6000) => {
  const t = Date.now();
  for (;;) {
    const v = await f();
    if (v) return v;
    if (Date.now() - t > ms) throw Error('기다려도 안 됨: ' + f);
    await new Promise(r => setTimeout(r, 150));
  }
};
function fakeWorld(port) {
  const asked = [];
  const srv = http.createServer((q, s) => {
    let b = '';
    q.on('data', d => (b += d)).on('end', () => {
      asked.push(q.url);
      const send = (o, code = 200) => {
        s.writeHead(code, { 'content-type': 'application/json' });
        s.end(JSON.stringify(o));
      };
      if (q.url.includes('generateContent')) {
        const t = JSON.parse(b).contents[0].parts[0].text;
        if (t.includes('고장')) return send({}, 500);
        return send({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ hide: t.includes('바보') }) }] } }],
        });
      }
      if (q.url.startsWith('/chart'))
        return send({ feed: { results: [{ id: '1', name: '노래', artistName: '가수', artworkUrl100: 'https://a/b.jpg' }] } });
      if (q.url.startsWith('/search'))
        return send({
          results: [
            { trackId: 7, trackName: '찾은 노래', artistName: '누구', previewUrl: 'https://a/p.m4a' },
            { artistName: '제목 없음' },
          ],
        });
      if (q.url.startsWith('/oembed')) return q.url.includes('gone') ? send({}, 404) : send({ title: '바다 소리' });
      send({}, 404);
    });
  });
  srv.listen(port);
  return { srv, asked };
}
export async function serve(port) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mylim-')),
    bin = path.resolve('node_modules/.bin/wrangler'),
    env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
    F = `http://127.0.0.1:${port + 1}`,
    fake = fakeWorld(port + 1),
    mg = spawnSync(bin, ['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', dir], { env, encoding: 'utf8' });
  if (mg.status) throw Error(mg.stdout + mg.stderr);
  const vars = {
    GEMINI_API_KEY: 'x',
    GEMINI_BASE: F,
    MUSIC_CHART: F + '/chart',
    MUSIC_SEARCH: F + '/search?q=',
    TUBE_BASE: F,
    ADMIN_KEY: ADMIN,
    SALT: 's',
  };
  const dev = spawn(
    bin,
    ['dev', '--port', port, '--persist-to', dir, ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])],
    { env, detached: process.platform !== 'win32' },
  );
  let log = '';
  dev.stdout.on('data', d => (log += d));
  dev.stderr.on('data', d => (log += d));
  const url = `http://127.0.0.1:${port}`,
    stop = () => {
      fake.srv.close();
      try {
        process.kill(-dev.pid);
      } catch {
        dev.kill();
      }
      fs.rmSync(dir, { recursive: true, force: true });
    };
  try {
    await until(async () => (await fetch(url + '/robots.txt').catch(() => null))?.ok, 90000);
  } catch {
    stop();
    throw Error(log.slice(-3000));
  }
  return { url, asked: fake.asked, stop };
}
