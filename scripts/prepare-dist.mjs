import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outputDir = 'dist';
const builtEntry = join(outputDir, 'app.html');
const finalEntry = join(outputDir, 'index.html');
const legacyMirror = join(outputDir, 'dist');

if (!existsSync(builtEntry)) {
  throw new Error('Vite did not emit dist/app.html; refusing to publish an incomplete game.');
}
if (existsSync(finalEntry)) {
  throw new Error('dist/index.html already exists; refusing to overwrite an unexpected file.');
}

renameSync(builtEntry, finalEntry);
writeFileSync(join(outputDir, '.nojekyll'), '', 'utf8');

// Keep the former /RIFTBOUND/dist/ Home Screen installation working.
// The GitHub Pages Actions deployment serves the contents of outputDir at
// /RIFTBOUND/, so mirror the complete app at outputDir/dist for legacy URLs.
const entries = readdirSync(outputDir, { withFileTypes: true })
  .filter(entry => entry.name !== 'dist');
mkdirSync(legacyMirror, { recursive: true });
for (const entry of entries) {
  cpSync(join(outputDir, entry.name), join(legacyMirror, entry.name), { recursive: true, force: true });
}
writeFileSync(join(legacyMirror, '.nojekyll'), '', 'utf8');

console.log('RIFTBOUND production app prepared at / and mirrored to /dist/ for existing PWA installs.');
