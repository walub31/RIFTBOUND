import { existsSync, renameSync, writeFileSync } from 'node:fs';

const builtEntry = 'dist/app.html';
const finalEntry = 'dist/index.html';

if (!existsSync(builtEntry)) {
  throw new Error('Vite did not emit dist/app.html; refusing to publish an incomplete game.');
}
if (existsSync(finalEntry)) {
  throw new Error('dist/index.html already exists; refusing to overwrite an unexpected file.');
}

renameSync(builtEntry, finalEntry);
writeFileSync('dist/.nojekyll', '', 'utf8');
console.log('RIFTBOUND production entry prepared at dist/index.html');
