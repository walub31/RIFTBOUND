# Hero model provenance

## Visible hero models

The three playable character models are from KayKit: Adventurers Character Pack 2.0, created and distributed by Kay Lousberg (KayKit).

- Ignis uses Characters/gltf/Knight.glb: armored knight, helmet, and red cape.
- Frost uses Characters/gltf/Mage.glb: mage hat, blue robe, and cape.
- Noctis uses Characters/gltf/Rogue_Hooded.glb: hooded rogue, face mask, and dark cape.

Each model is a textured, skinned GLB with the 23-joint Rig_Medium skeleton. All visible meshes come from these three Adventurers 2.0 files.

## Animation compatibility

The hidden animation-donor.glb is the Mage from KayKit: Adventurers Character Pack 1.0. Its 41-joint rig supplies the Idle, Running_A, Spellcast_Shoot, Spellcast_Raise, Cheer, and Death_A animation clips. RIFTBOUND maps clips to matching named joints on each Adventurers 2.0 Rig_Medium skeleton at runtime. The donor character meshes remain disabled and are never shown.

## Licences and pinned sources

Both packs are released under Creative Commons Zero (CC0 1.0). Their original license texts are included in public/licenses/.

- Adventurers 2.0 source snapshot: 3b648428a8f2e2b292ad7eef1f58c3a0374ae2c7
- Adventurers 2.0 repository mirror: https://github.com/rcbiscuitsbelfast-prog/viber3d/tree/3b648428a8f2e2b292ad7eef1f58c3a0374ae2c7/Assets/KayKit_Adventurers_2.0_FREE
- Adventurers 1.0 animation source revision: 672074b73ba276876a19e8816ecdc5241817ab47
- Adventurers 1.0 source: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
- Creator: https://kaylousberg.com/

Attribution is not mandatory under CC0; RIFTBOUND records the source and credits for clarity.
