// Takes the entry's screenshots: serves game/ locally, opens each scene in shots.json in headless
// Chrome over the DevTools protocol at 1280x720, waits for window.__shotReady and saves a JPEG
// into screenshots/. Also prints any page error, so it doubles as a smoke test.
//   node tools/shoot.mjs [--chrome <path>] [--only <name>] [--out <dir>]

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, statSync, writeFileSync, mkdtempSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameDir = join(root, 'game');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const chromePath = opt('--chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const only = opt('--only', null);
const outDir = resolve(opt('--out', join(root, 'screenshots')));
const listed = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
// --only picks listed shots by name, or renders any scene shots.js knows (e.g. --only aim) for a look.
const shots = only && !listed.some((s) => s.name.includes(only)) ? [{ name: `${only}.jpg`, query: `?shot=${only}` }] : listed.filter((s) => !only || s.name.includes(only));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = resolve(join(gameDir, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(gameDir + sep) && file !== gameDir) return res.writeHead(403).end();
  try {
    statSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const profile = mkdtempSync(join(tmpdir(), 'lw-shot-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,720',
  '--force-device-scale-factor=1', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((resolveUrl, reject) => {
  let buf = '';
  chrome.stderr.on('data', (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolveUrl(m[1]);
  });
  setTimeout(() => reject(new Error('chrome did not start')), 15000);
});
const browserWs = new WebSocket(wsUrl);
await new Promise((r) => browserWs.addEventListener('open', r));
let nextId = 1;
const pending = new Map();
const listeners = [];
browserWs.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else for (const l of listeners) l(msg);
});
function send(method, params = {}, sessionId) {
  const id = nextId++;
  browserWs.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((r) => pending.set(id, r));
}

const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId);
listeners.push((msg) => {
  if (msg.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR:', msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.log('CONSOLE:', msg.params.args.map((a) => a.value ?? a.description).join(' '));
});

async function key(k, code = k) {
  const text = k.length === 1 ? k : k === 'Enter' ? String.fromCharCode(13) : undefined;
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, text, windowsVirtualKeyCode: k === 'Enter' ? 13 : k === ' ' ? 32 : k === 'Tab' ? 9 : k.toUpperCase().charCodeAt(0) }, sessionId);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code }, sessionId);
}
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }, sessionId);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }, sessionId);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }, sessionId);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(outDir, { recursive: true });
if (args.includes('--play')) {
  // Smoke test: start the campaign and play with keys and clicks for a while, reporting errors.
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/` }, sessionId);
  await wait(800);
  await key('Enter');
  await wait(300);
  await key('Enter');
  await wait(1500);
  for (let i = 0; i < Number(opt('--play', 40)); i += 1) {
    await click(300 + ((i * 137) % 700), 180 + ((i * 89) % 380));
    await wait(500);
    if (i % 3 === 0) await key('d');
    await key('r');
    await key('1');
    await key('Tab');
    await key('Enter');
    await wait(900);
    await key(' ', 'Space');
    await wait(1400);
    if (i % 10 === 9) {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }, sessionId);
      writeFileSync(join(outDir, `play-${i}.jpg`), Buffer.from(r.result.data, 'base64'));
    }
  }
  console.log('play done');
  shots.length = 0;
}
for (const shot of shots) {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/${shot.query}` }, sessionId);
  let ready = false;
  for (let i = 0; i < 100 && !ready; i += 1) {
    await new Promise((r) => setTimeout(r, 100));
    const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true }, sessionId);
    ready = r.result?.result?.value === true;
  }
  if (!ready) console.log(`${shot.name}: never became ready`);
  let quality = 90;
  let data;
  for (;;) {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 } }, sessionId);
    data = Buffer.from(r.result.data, 'base64');
    if (data.length <= 250 * 1024 || quality <= 50) break;
    quality -= 6;
  }
  writeFileSync(join(outDir, shot.name), data);
  console.log(`${shot.name}: ${data.length} bytes at quality ${quality}`);
}
await send('Browser.close');
server.close();
chrome.kill();
