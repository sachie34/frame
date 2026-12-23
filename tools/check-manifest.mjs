import fs from 'node:fs';

const manifestPath = 'manifest.webmanifest';
if (!fs.existsSync(manifestPath)) {
  console.log(`SKIP: ${manifestPath} does not exist yet.`);
  process.exit(0);
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch (err) {
  console.error(`FAIL: ${manifestPath} is not valid JSON:`, err.message);
  process.exit(1);
}

const required = ['name', 'short_name', 'start_url', 'display', 'icons'];
const missing = required.filter((key) => !(key in manifest));

if (missing.length > 0) {
  console.error(`FAIL: ${manifestPath} is missing required fields: ${missing.join(', ')}`);
  process.exit(1);
}

console.log(`PASS: ${manifestPath} is valid JSON with all required fields.`);
