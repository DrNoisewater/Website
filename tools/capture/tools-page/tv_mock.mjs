// TV Dashboard on pretend TVs, with made-up apps and inputs. Run it from a throwaway copy of tv-dashboard:
//   node tv_mock.mjs <copy> <rocket picture>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
const [APP, PICTURE] = process.argv.slice(2);
const mock = `${APP}/test/mock-tvs.js`;
let s = fs.readFileSync(mock, 'utf8');
s = s.replace(/app: 'com\.gamenight\.tv'/, "app: 'org.jellyfin.webos'")
  .replace(/const lg = http\.createServer\(\(req, res\) => \{/, (m) => `${m}\n    if (req.url.startsWith('/capture')) { res.writeHead(200, { 'Content-Type': 'image/jpeg' }); return res.end(fs.readFileSync(${JSON.stringify(PICTURE)})); }`)
  .replace(/\{ id: 'com\.gamenight\.tv', title: 'Game Night' \}, /, '')
  .replace("{ id: 'HDMI_2', label: 'HDMI 2' }", "{ id: 'HDMI_2', label: 'Laptop', connected: true }, { id: 'HDMI_3', label: 'Cable box' }")
  .replace("{ appId: '3201907018807', name: 'Netflix', app_type: 2 }", "{ appId: '3201907018807', name: 'Netflix', app_type: 2 }, { appId: 'a3', name: 'Jellyfin', app_type: 2 }, { appId: 'a4', name: 'Spotify', app_type: 2 }, { appId: 'a5', name: 'Prime Video', app_type: 2 }, { appId: 'a6', name: 'Moonlight', app_type: 2 }, { appId: 'a7', name: 'Photos', app_type: 2 }, { appId: 'a8', name: 'Web Browser', app_type: 2 }");
fs.writeFileSync(mock, s);
const { startMocks } = await import(mock);
startMocks();
http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end('{}'); }).listen(8001, '127.0.0.4');
const d = fs.mkdtempSync('/tmp/tvshot-');
fs.writeFileSync(`${d}/config.json`, JSON.stringify({ rooms: [{ id: 'living', host: '127.0.0.2' }, { id: 'bedroom', host: '127.0.0.3' }, { id: 'spare', host: '127.0.0.4' }] }));
spawn('node', ['server/index.js'], { cwd: APP, env: { ...process.env, DATA_DIR: d, PORT: '18896' }, stdio: 'inherit' });
