import fs from 'node:fs';
const read = f => fs.readFileSync(f, 'utf8');
const secretHash = process.env.EDGE_HASH || read('supabase/edge.sha256').trim();
if (!/^[a-f0-9]{64}$/.test(secretHash)) throw Error('EDGE_HASH required');
const stage = 'dist/release';
for (const d of [stage + '/vercel', stage + '/supabase/functions/myliminal']) fs.mkdirSync(d, { recursive: true });
const edge = stage + '/supabase/functions/myliminal';
fs.writeFileSync(
  edge + '/generated.js',
  Object.entries({ html: read('public/app.html'), secretHash })
    .map(([k, v]) => 'export const ' + k + '=' + JSON.stringify(v))
    .join(';\n'),
);
fs.cpSync('worker', edge + '/worker', { recursive: true });
fs.copyFileSync('supabase/index.ts', edge + '/index.ts');
fs.writeFileSync(stage + '/supabase/config.toml', 'project_id="myliminal"\n[functions.myliminal]\nverify_jwt=false\n');
const web = stage + '/vercel';
fs.cpSync('api', web + '/api', { recursive: true });
const config = JSON.parse(read('vercel.json'));
fs.writeFileSync(web + '/vercel.json', JSON.stringify({ ...config, buildCommand: null, installCommand: '' }));
fs.cpSync('public', web + '/public', { recursive: true });
fs.writeFileSync(web + '/package.json', JSON.stringify({ type: 'module', private: true, engines: { node: '24.x' } }));
