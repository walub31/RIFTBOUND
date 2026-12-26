import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SOURCE_REVISION = '672074b73ba276876a19e8816ecdc5241817ab47';
const SOURCE_ROOT = `https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/${SOURCE_REVISION}/addons/kaykit_character_pack_adventures`;
const OUTPUT_DIR = 'public/models/heroes';
const LICENSE_PATH = 'public/licenses/KayKit-Adventurers-1.0-LICENSE.txt';

const assets = [
  {
    output: 'ignis.glb',
    source: 'Characters/gltf/Knight.glb',
    size: 3659532,
    gitBlobSha: '717b56ca2b5ff5392679774725201ba03a3eefab'
  },
  {
    output: 'frost.glb',
    source: 'Characters/gltf/Mage.glb',
    size: 3589240,
    gitBlobSha: 'c89f19f6e707f6e07e4632a08876bd6d0172b082'
  },
  {
    output: 'noctis.glb',
    source: 'Characters/gltf/Rogue_Hooded.glb',
    size: 3597652,
    gitBlobSha: '5d2b1403240d5f9ffff12e02c007572038eca2a8'
  }
];
const license = {
  source: `${SOURCE_ROOT}/LICENSE.txt`,
  size: 891,
  gitBlobSha: '877e44735b5869c10e17a59e3b757905aa390626'
};

function gitBlobSha(bytes) {
  return createHash('sha1')
    .update(Buffer.from(`blob ${bytes.length}\0`))
    .update(bytes)
    .digest('hex');
}

async function ensureAsset(url, destination, expected) {
  let existing = null;
  try {
    existing = await readFile(destination);
  } catch {
    // First build or a clean checkout: download the pinned asset below.
  }
  if (existing && existing.length === expected.size && gitBlobSha(existing) === expected.gitBlobSha) {
    console.log(`Verified ${destination}`);
    return;
  }

  const response = await fetch(url, { headers: { 'User-Agent': 'RIFTBOUND-asset-sync' } });
  if (!response.ok) {
    throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const actualSha = gitBlobSha(bytes);
  if (bytes.length !== expected.size || actualSha !== expected.gitBlobSha) {
    throw new Error(`Asset verification failed for ${destination}: size=${bytes.length}, sha=${actualSha}`);
  }
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  console.log(`Downloaded and verified ${destination}`);
}

await mkdir(OUTPUT_DIR, { recursive: true });
await mkdir(dirname(LICENSE_PATH), { recursive: true });
for (const asset of assets) {
  await ensureAsset(`${SOURCE_ROOT}/${asset.source}`, join(OUTPUT_DIR, asset.output), asset);
}
await ensureAsset(license.source, LICENSE_PATH, license);

const provenance = `# Hero model provenance

All three playable character models in RIFTBOUND are from **KayKit: Adventurers Character Pack 1.0**, created and distributed by Kay Lousberg (KayKit).

- Ignis uses the Knight model, with the Knight helmet, cape, sword, and round shield.
- Frost uses the Mage model, with the mage hat, cape, two-handed staff, and spellbook.
- Noctis uses the hooded Rogue model, with the rogue cape and paired knives.

Each GLB contains a skinned character rig with 41 joints and animation clips including Idle, Running_A, Spellcast_Raise, Spellcast_Shoot, Hit_A, and Death_A.

**License:** Creative Commons Zero (CC0 1.0). The pack permits use in personal, educational, and commercial projects. Attribution is not mandatory; RIFTBOUND includes the original license and source credit for clarity.

**Pinned source revision:** ${SOURCE_REVISION}
**Source repository:** https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
**Creator:** https://kaylousberg.com/
`;
await writeFile(join(OUTPUT_DIR, 'PROVENANCE.md'), provenance, 'utf8');
console.log('RIFTBOUND hero assets are ready.');
