// Regenerates assets/3d/fridge/fridge.gltf.json from the canonical fridge.gltf.
// The .gltf is the source of truth; the .json copy is what Metro bundles as a
// JSON module (avoids native file-system access at runtime).
import fs from 'node:fs';

const src = new URL('../assets/3d/fridge/fridge.gltf', import.meta.url);
const dst = new URL('../assets/3d/fridge/fridge.gltf.json', import.meta.url);

const text = fs.readFileSync(src, 'utf8');
JSON.parse(text); // fail fast on malformed source
fs.writeFileSync(dst, text);
console.log(`fridge.gltf.json regenerated (${text.length} chars)`);
