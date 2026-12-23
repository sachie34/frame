import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const htmlPath = fs.existsSync('index.html')
  ? 'index.html'
  : fs.existsSync('framed_camera.html')
    ? 'framed_camera.html'
    : null;

if (!htmlPath) {
  console.log('SKIP: Neither index.html nor framed_camera.html exists yet.');
  process.exit(0);
}

const html = fs.readFileSync(htmlPath, 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];

if (scripts.length === 0) {
  console.log(`PASS: No inline <script> blocks found in ${htmlPath}.`);
  process.exit(0);
}

let failed = false;
scripts.forEach((match, idx) => {
  const code = match[1].trim();
  if (!code) return;
  const tmpFile = path.join(os.tmpdir(), `frame-inline-${idx}.mjs`);
  fs.writeFileSync(tmpFile, code, 'utf8');
  try {
    execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'inherit' });
    console.log(`PASS: Inline script #${idx + 1} in ${htmlPath} passed syntax check.`);
  } catch {
    console.error(`FAIL: Inline script #${idx + 1} in ${htmlPath} has syntax errors.`);
    failed = true;
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});

process.exit(failed ? 1 : 0);
