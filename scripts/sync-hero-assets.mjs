import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const HERO_REVISION = '3b648428a8f2e2b292ad7eef1f58c3a0374ae2c7';
const HERO_ROOT = `https://raw.githubusercontent.com/rcbiscuitsbelfast-prog/viber3d/${HERO_REVISION}/Assets/KayKit_Adventurers_2.0_FREE/KayKit_Adventurers_2.0_FREE`;
const DONOR_REVISION = '672074b73ba276876a19e8816ecdc5241817ab47';
const DONOR_ROOT = `https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/${DONOR_REVISION}/addons/kaykit_character_pack_adventures`;
const OUTPUT_DIR = 'public/models/heroes';
const LICENSE_DIR = 'public/licenses';

const assets = [
  { output: 'ignis.glb', url: `${HERO_ROOT}/Characters/gltf/Knight.glb`, size: 341688, gitBlobSha: '793ac234dcc0509222b073a314d2ab5f18551797' },
  { output: 'frost.glb', url: `${HERO_ROOT}/Characters/gltf/Mage.glb`, size: 352472, gitBlobSha: '66eac745c7d4360e463bf4c4e5e117e4c0c58b1e' },
  { output: 'noctis.glb', url: `${HERO_ROOT}/Characters/gltf/Rogue_Hooded.glb`, size: 381432, gitBlobSha: '7063f6cbca7fd2445c9b804a9f157c11c0e7b0f2' },
  { output: 'animation-donor.glb', url: `${DONOR_ROOT}/Characters/gltf/Mage.glb`, size: 3589240, gitBlobSha: 'c89f19f6e707f6e07e4632a08876bd6d0172b082' }
];
const licenses = [
  { output: 'KayKit-Adventurers-2.0-LICENSE.txt', url: `${HERO_ROOT}/License.txt`, size: 1491, gitBlobSha: 'b3a05979487569132086337ca042048efcde6593' },
  { output: 'KayKit-Adventurers-1.0-LICENSE.txt', url: `${DONOR_ROOT}/LICENSE.txt`, size: 891, gitBlobSha: '877e44735b5869c10e17a59e3b757905aa390626' }
];

function gitBlobSha(bytes) {
  const header = Buffer.concat([Buffer.from('blob ' + bytes.length), Buffer.from([0])]);
  return createHash('sha1').update(header).update(bytes).digest('hex');
}

async function ensureAsset(url, destination, expected) {
  let existing = null;
  try {
    existing = await readFile(destination);
  } catch {
    // First build or clean checkout: download the pinned asset below.
  }
  if (existing && existing.length === expected.size && gitBlobSha(existing) === expected.gitBlobSha) {
    console.log(`Verified ${destination}`);
    return;
  }
  const response = await fetch(url, { headers: { 'User-Agent': 'RIFTBOUND-asset-sync' } });
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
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
await mkdir(LICENSE_DIR, { recursive: true });
for (const asset of assets) await ensureAsset(asset.url, join(OUTPUT_DIR, asset.output), asset);
for (const license of licenses) await ensureAsset(license.url, join(LICENSE_DIR, license.output), license);

const provenance = [
  '# Hero model provenance',
  '',
  '## Visible hero models',
  '',
  'The three playable character models are from KayKit: Adventurers Character Pack 2.0, created and distributed by Kay Lousberg (KayKit).',
  '',
  '- Ignis uses Characters/gltf/Knight.glb: armored knight, helmet, and red cape.',
  '- Frost uses Characters/gltf/Mage.glb: mage hat, blue robe, and cape.',
  '- Noctis uses Characters/gltf/Rogue_Hooded.glb: hooded rogue, face mask, and dark cape.',
  '',
  'Each model is a textured, skinned GLB with the 23-joint Rig_Medium skeleton. All visible meshes come from these three Adventurers 2.0 files.',
  '',
  '## Animation compatibility',
  '',
  'The hidden animation-donor.glb is the Mage from KayKit: Adventurers Character Pack 1.0. Its 41-joint rig supplies the Idle, Running_A, Spellcast_Shoot, Spellcast_Raise, Cheer, and Death_A animation clips. RIFTBOUND maps clips to matching named joints on each Adventurers 2.0 Rig_Medium skeleton at runtime. The donor character meshes remain disabled and are never shown.',
  '',
  '## Licences and pinned sources',
  '',
  'Both packs are released under Creative Commons Zero (CC0 1.0). Their original license texts are included in public/licenses/.',
  '',
  '- Adventurers 2.0 source snapshot: ' + HERO_REVISION,
  '- Adventurers 2.0 repository mirror: https://github.com/rcbiscuitsbelfast-prog/viber3d/tree/' + HERO_REVISION + '/Assets/KayKit_Adventurers_2.0_FREE',
  '- Adventurers 1.0 animation source revision: ' + DONOR_REVISION,
  '- Adventurers 1.0 source: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0',
  '- Creator: https://kaylousberg.com/',
  '',
  'Attribution is not mandatory under CC0; RIFTBOUND records the source and credits for clarity.'
].join('\\n') + '\\n';
await writeFile(join(OUTPUT_DIR, 'PROVENANCE.md'), provenance, 'utf8');
console.log('RIFTBOUND Adventurers 2.0 hero models and compatible animation donor are ready.');
