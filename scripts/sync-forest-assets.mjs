import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SOURCE_REVISION = 'd5e6c73284e9385a389ac7181dec3d0dc9e9021d';
const SOURCE_ROOT = `https://raw.githubusercontent.com/GeorgeQLe/assets-kaykit-3d-environments/${SOURCE_REVISION}/assets/kaykit/forest-nature-pack-1.0/Assets/gltf/Color1`;
const OUTPUT_DIR = 'public/models/forest';
const LICENSE_PATH = 'public/licenses/KayKit-Forest-Nature-Pack-1.0-LICENSE.txt';
const assets = [
  ['Tree_1_A_Color1.gltf', 3061, '1c453051b537f6dfab6c6b9d82531774ace25c85'],
  ['Tree_1_A_Color1.bin', 17484, '53e71a981045a12fd72f405ddff467aa09167f4a'],
  ['Tree_2_A_Color1.gltf', 3057, 'f1d34cbbc103593c8b53f2bb01e0d07edc305446'],
  ['Tree_2_A_Color1.bin', 8192, '420b678bd60994af497c9d18abe6a64d87595936'],
  ['Tree_3_A_Color1.gltf', 3061, '047955b68f21af7506616f3ed2e1fec61f947d7b'],
  ['Tree_3_A_Color1.bin', 29740, 'adb5d21475ab18cf5342df11ef75c4fca90195ca'],
  ['Tree_5_A_Color1.gltf', 3061, '2bcf2ab63a445011b4724cff6db19b6003b16900'],
  ['Tree_5_A_Color1.bin', 18688, 'e23df55b0f8d15ae99ded3ab3274e4ad11453f81'],
  ['Bush_1_A_Color1.gltf', 3054, 'fa4c8ac0572b3b638f4f4e35d467282a918be8fd'],
  ['Bush_1_A_Color1.bin', 2352, 'a1a2a50c5a15ba38378ca89512b5e835f2447f01'],
  ['Bush_2_A_Color1.gltf', 3050, '5468197bc4985ba031ef125f61cd542879668e32'],
  ['Bush_2_A_Color1.bin', 1032, 'c2662fb59fec9fc32dc2b1c33eba55deb99da25e'],
  ['Bush_3_A_Color1.gltf', 3059, '2cfba95ede3e535e9a6ec79aee3cb3336ffbcab6'],
  ['Bush_3_A_Color1.bin', 5248, 'dccf4fd125959183f81affc78dc6fee08e11d3ae'],
  ['Grass_1_A_Color1.gltf', 3058, '3b1bd87ce9f9e14343450f3e0751ec46cb7598e3'],
  ['Grass_1_A_Color1.bin', 2056, '9abe69f32b92d8500d1bc7365a97c962117e7195'],
  ['Grass_2_A_Color1.gltf', 3056, '93aae9c1c87c2a62dd9eaca25933732467a5f664'],
  ['Grass_2_A_Color1.bin', 2056, '51dcfb8139ded5c0cea02b24cef41d7e80931eda'],
  ['Rock_1_A_Color1.gltf', 3032, 'cfee4dd720002583c195f1e4f6ce35eeb984b51d'],
  ['Rock_1_A_Color1.bin', 2848, 'f6726c9dd7ef4f41941628928bf4ecf84176aeb5'],
  ['Rock_2_A_Color1.gltf', 3052, '71c9dea56c66bef28e9911b70722a32b4084a6dd'],
  ['Rock_2_A_Color1.bin', 840, '2740ff55a1365a98cdf9255d4ee4640b65df69e8'],
  ['Rock_3_A_Color1.gltf', 3056, '3ed2362165d2109aa31cb366687df2d1a3739964'],
  ['Rock_3_A_Color1.bin', 4440, 'c95bf049b992b1d40550689c34bbb8786ccb103f'],
  ['Rock_4_A_Color1.gltf', 3027, 'dd7c59e1ab7ad1fe5c7ec426c1755a92d41a527e'],
  ['Rock_4_A_Color1.bin', 840, '314369861cb46ef96d06a6e2b3e4d9512f9c76be'],
  ['forest_texture.png', 24100, '8de0b695cd25d824f4c871b169038785711681ad']
];
const license = {
  url: `https://raw.githubusercontent.com/GeorgeQLe/assets-kaykit-3d-environments/${SOURCE_REVISION}/LICENSES/KayKit-CC0-License.txt`,
  size: 1718,
  sha: '0db19d25d701192a4d5dc58860ce161f75f73968'
};
function gitBlobSha(bytes) {
  return createHash('sha1').update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest('hex');
}
async function ensureFile(url, destination, expectedSize, expectedSha) {
  let existing = null;
  try { existing = await readFile(destination); } catch { /* Asset not present in a clean checkout. */ }
  if (existing && existing.length === expectedSize && gitBlobSha(existing) === expectedSha) return;
  const response = await fetch(url, {headers:{'User-Agent':'RIFTBOUND-asset-sync'}});
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = gitBlobSha(bytes);
  if (bytes.length !== expectedSize || actual !== expectedSha) {
    throw new Error(`Asset verification failed for ${destination}: size=${bytes.length}, sha=${actual}`);
  }
  await mkdir(dirname(destination), {recursive:true});
  await writeFile(destination, bytes);
  console.log(`Downloaded and verified ${destination}`);
}
await mkdir(OUTPUT_DIR, {recursive:true});
await mkdir(dirname(LICENSE_PATH), {recursive:true});
for (const [file,size,sha] of assets) await ensureFile(`${SOURCE_ROOT}/${file}`,join(OUTPUT_DIR,file),size,sha);
await ensureFile(license.url,LICENSE_PATH,license.size,license.sha);
const provenance = `# Forest model provenance

RIFTBOUND uses selected static environment meshes from the **KayKit Forest Nature Pack 1.0** by Kay Lousberg (KayKit). The assets are from Color1 and include four tree variants, three bush variants, two grass clumps, four rock variants, and their shared forest texture.

The source pack is distributed under **Creative Commons Zero (CC0 1.0)**. It is permitted in personal, educational, and commercial projects. Attribution is not mandatory; RIFTBOUND includes the source and license for clarity.

Pinned source revision: ${SOURCE_REVISION}
Source collection mirror: https://github.com/GeorgeQLe/assets-kaykit-3d-environments
Creator: https://kaylousberg.com/
`;
await writeFile(join(OUTPUT_DIR,'PROVENANCE.md'),provenance,'utf8');
console.log('RIFTBOUND forest assets are ready.');
