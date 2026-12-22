import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { startMocks } from './test/mock-tvs.js';
startMocks();
const d = fs.mkdtempSync('/tmp/tvshot-');
fs.writeFileSync(`${d}/config.json`, JSON.stringify({ rooms: [{ id: 'living', host: '127.0.0.2' }, { id: 'bedroom', host: '127.0.0.3' }, { id: 'spare', host: '' }] }));
spawn('node', ['server/index.js'], { env: { ...process.env, DATA_DIR: d, PORT: '18896' }, stdio: 'inherit' });
