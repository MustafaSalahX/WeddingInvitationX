const fs = require('node:fs');
const path = require('node:path');

const apiDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(apiDir, '..', '..');
const sharedSrc = path.join(repoRoot, 'packages', 'shared');
const distSharedDest = path.join(apiDir, 'dist', 'node_modules', '@re', 'shared');

fs.rmSync(distSharedDest, { recursive: true, force: true });
fs.mkdirSync(distSharedDest, { recursive: true });
fs.copyFileSync(
  path.join(sharedSrc, 'package.json'),
  path.join(distSharedDest, 'package.json'),
);
fs.cpSync(
  path.join(sharedSrc, 'dist'),
  path.join(distSharedDest, 'dist'),
  { recursive: true },
);

if (process.env.VERCEL) {
  fs.rmSync(path.join(apiDir, 'node_modules', '@re'), {
    recursive: true,
    force: true,
  });
}
