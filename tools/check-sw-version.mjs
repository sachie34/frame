import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const baseRef = process.env.BASE_REF || 'origin/main';

if (!fs.existsSync('sw.js')) {
  console.log('SKIP: sw.js does not exist yet.');
  process.exit(0);
}

let diffFiles = [];
try {
  const out = execFileSync('git', ['diff', '--name-only', `${baseRef}...HEAD`], {
    encoding: 'utf8',
  });
  diffFiles = out.split(/\r?\n/).filter(Boolean);
} catch {
  console.log(`SKIP: Could not diff against ${baseRef}.`);
  process.exit(0);
}

const appChanged = diffFiles.includes('index.html') || diffFiles.includes('framed_camera.html');
if (!appChanged) {
  console.log('PASS: App HTML unchanged; sw.js cache version bump not required.');
  process.exit(0);
}

const swChanged = diffFiles.includes('sw.js');
if (!swChanged) {
  console.error('FAIL: index.html changed, but sw.js was not updated to bump the cache version.');
  process.exit(1);
}

const extractVersion = (content) => {
  const m = content.match(/(?:CACHE|CACHE_NAME|VERSION)\s*=\s*['"`]([^'"`]+)['"`]/i);
  return m ? m[1] : null;
};

let oldSw = '';
try {
  oldSw = execFileSync('git', ['show', `${baseRef}:sw.js`], { encoding: 'utf8' });
} catch {
  console.log('PASS: sw.js is newly added on this branch.');
  process.exit(0);
}

const newSw = fs.readFileSync('sw.js', 'utf8');
const oldVer = extractVersion(oldSw);
const newVer = extractVersion(newSw);

if (oldVer && newVer && oldVer === newVer) {
  console.error(`FAIL: sw.js cache version is still "${newVer}". Bump it when index.html changes.`);
  process.exit(1);
}

console.log(`PASS: sw.js cache version bumped (${oldVer || 'unknown'} -> ${newVer || 'updated'}).`);
