// Render four real game frames with Edge headless, then convert each PNG to JPEG through a
// headless canvas so the shots stay under the dossier's 256 KiB cap at full 1280x720 size.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const shotsDir = fileURLToPath(new URL('./screenshots/', import.meta.url));
mkdirSync(shotsDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

const CONVERTER = `<!doctype html><html><body><script>
(async () => {
  const q = new URLSearchParams(location.search);
  const src = q.get('src'), out = q.get('out');
  const blob = await (await fetch(src)).blob();
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  const jpg = c.toDataURL('image/jpeg', 0.84).split(',')[1];
  await fetch('/save?name=' + encodeURIComponent(out), { method: 'POST', body: jpg });
  document.title = 'DONE';
})();
<\/script></body></html>`;

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = url.searchParams.get('name');
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      writeFileSync(join(shotsDir, name), Buffer.from(buf.toString('utf8'), 'base64'));
      res.writeHead(200); res.end('ok');
    });
    return;
  }
  if (url.pathname === '/convert') {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(CONVERTER);
    return;
  }
  if (url.pathname === '/raw') {
    const name = url.searchParams.get('name');
    readFile(join(shotsDir, name), (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(data);
    });
    return;
  }
  let path = decodeURIComponent(url.pathname);
  if (path === '/') path = '/index.html';
  const file = join(root, normalize(path).replace(/^([/\\])+/, ''));
  readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
console.log('capture server on', port);

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const shots = [
  { png: 'raw-cover.png', jpg: '1-cover.jpg', url: '?shot=cover&seed=1' },
  { png: 'raw-gate.png', jpg: '2-gate.jpg', url: '?shot=gate&seed=2' },
  { png: 'raw-landing.png', jpg: '3-landing.jpg', url: '?shot=landing&seed=3' },
  { png: 'raw-result.png', jpg: '4-result.jpg', url: '?shot=result&seed=4' },
];

function openEdge(url, userDir, screenshot) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--disable-dev-shm-usage', '--mute-audio', `--user-data-dir=${userDir}`,
      '--window-size=1280,720', '--force-device-scale-factor=1',
      '--virtual-time-budget=5000',
    ];
    if (screenshot) args.push(`--screenshot=${screenshot}`);
    args.push(url);
    const child = spawn(EDGE, args, { stdio: ['ignore', 'ignore', 'ignore'] });
    const timer = setTimeout(() => { try { child.kill(); } catch {} resolve('timeout'); }, 60000);
    child.on('exit', () => { clearTimeout(timer); resolve('done'); });
  });
}

for (let index = 0; index < shots.length; index += 1) {
  const shot = shots[index];
  const pngPath = join(shotsDir, shot.png);
  await openEdge(`http://127.0.0.1:${port}/${shot.url}`, `C:/mfflight/edge-r${index}`, pngPath);
  const pngSize = existsSync(pngPath) ? readFileSync(pngPath).length : 0;
  const convUrl = `http://127.0.0.1:${port}/convert?src=/raw?name=${shot.png}&out=${shot.jpg}`;
  await openEdge(convUrl, `C:/mfflight/edge-c${index}`, null);
  const jpgPath = join(shotsDir, shot.jpg);
  const jpgSize = existsSync(jpgPath) ? readFileSync(jpgPath).length : 0;
  console.log(shot.jpg, 'png=' + pngSize, 'jpg=' + jpgSize, jpgSize > 20000 && jpgSize < 256000 ? 'OK' : '??');
}
server.close();
