import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const server = createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname;
  const f = path.resolve('public', name === '/' ? 'index.html' : '.' + name);
  if (!f.startsWith(path.resolve('public') + '/')) {
    res.writeHead(404).end();
    return;
  }
  try {
    const b = await readFile(f);
    res.setHeader(
      'Content-Type',
      { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' }[
        path.extname(f)
      ] || 'application/octet-stream',
    );
    res.end(b);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
  });
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction('typeof WORLD!=="undefined"&&WORLD.booted', {}, { timeout: 60000 });
  const result = await page.evaluate(`(()=>{
    const near=(a,b)=>Math.abs(a-b)<1e-5, ok=(v,msg)=>{if(!v)throw Error(msg)};
    Props.clear();setSpace({g:'water'},true);
    const stair=Props.add('stair',0,-6,{yaw:0}), hall=Props.add('hall',0,-20,{yaw:Math.PI/2,meta:{n:1}});
    const desired=assemblyPose(hall,0,stair,1);
    let candidate=assemblyCandidate(hall,desired.x,desired.z,hall.yaw);
    ok(candidate&&candidate.target===stair,'arbitrary-angle elevated snap');
    hall._snap=candidate;Props.update(hall,{x:candidate.pose.x,z:candidate.pose.z,yaw:candidate.pose.yaw});assemblyCommit(hall);
    ok(assemblyParent(hall)===stair,'joint persisted');
    const aligned=(p,q)=>{const [,i,j]=p.meta.joint,A=assemblyPorts(p)[i],B=assemblyPorts(q)[j],a=toWorld(p,A[0],A[1]),b=toWorld(q,B[0],B[1]);return near(a[0],b[0])&&near(a[1],b[1])&&near(p.y+A[5],q.y+B[5]);};
    ok(aligned(hall,stair),'port height and location');
    ok(hall.y>stair.y+1,'upper floor elevated');
    ok(near(floorAt(hall.x,hall.z,hall.y),hall.y),'elevated floor collision exists');
    Props.update(stair,{x:3,z:-5,yaw:.73,meta:{n:2}});
    ok(aligned(hall,stair),'resize and rotate preserve joint');
    const sid=hall.meta.sid,pid=stair.meta.sid,saved=Props.dump();
    Props.load(saved);
    const h=structs().find(p=>p.meta.sid===sid),s=structs().find(p=>p.meta.sid===pid);
    ok(aligned(h,s)&&assemblyParent(h)===s,'save/load preserves exact joint');
    Props.remove(s);ok(!h.meta.joint&&near(h.y,h._groundY),'remove detaches child');
    Props.clear();setSpace({g:'water'},true);
    const st=Props.add('stair',0,0,{yaw:0});
    const start=st._hl-.05,end=-st._hl+.1;
    const move=sweepStructureWalk(0,start,0,end,.17,false);
    ok(move.z<end+.15&&move.y>1.8,'walk every stair without tunneling '+JSON.stringify(move));
    Props.clear();setSpace({g:'meadow'},true);
    const room=Props.add('room',0,0,{yaw:0});flatUpdate();
    const y=room.y, wallx=-room.meta.w-.19;
    let a=sweepStructureWalk(wallx+.3,0,wallx-.9,0,y,false);
    ok(a.x>wallx,'existing penetration cannot deepen '+JSON.stringify(a));
    a=sweepStructureWalk(0,0,-6,0,y,false);ok(a.x>wallx,'swept movement blocks wall '+JSON.stringify(a));
    ok(inZone(25,13)&&!inZone(27,13),'rectangular placement limits');
    return {joint:true,resize:true,persistence:true,stairs:move,wall:a};
  })()`);
  console.log(result);
  await page.waitForTimeout(1500);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
