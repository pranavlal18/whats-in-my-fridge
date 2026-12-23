// R3F native defaults `antialias` to true on the FIRST GLView render, so
// Expo Go's expo-gl is asked for 4x MSAA before three.js can report the real
// context attributes - and EXGL does not implement multisampled renderbuffers
// ("renderbufferStorageMultisample() isn't implemented yet!" on Android).
// There is no prop to change the initial state, so patch the published bundle.
// Runs automatically via the "postinstall" script.
import fs from 'node:fs';

const files = [
  'node_modules/@react-three/fiber/native/dist/react-three-fiber-native.cjs.dev.js',
  'node_modules/@react-three/fiber/native/dist/react-three-fiber-native.cjs.prod.js',
];
const from = 'const [antialias, setAntialias] = React__namespace.useState(true);';
const to = 'const [antialias, setAntialias] = React__namespace.useState(false);';
// The prop actually handed to GLView - force it to 0 regardless of state.
const msaaFrom = 'msaaSamples: antialias ? 4 : 0,';
const msaaTo = 'msaaSamples: 0,';

let patchedAny = false;
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let source = fs.readFileSync(file, 'utf8');
  const before = source;
  if (source.includes(from)) source = source.replace(from, to);
  if (source.includes(msaaFrom)) source = source.replace(msaaFrom, msaaTo);
  if (source !== before) {
    fs.writeFileSync(file, source);
    console.log(`[patch-fiber-msaa] patched ${file}`);
    patchedAny = true;
  } else if (source.includes(to) && source.includes(msaaTo)) {
    console.log(`[patch-fiber-msaa] already patched ${file}`);
  } else {
    console.warn(`[patch-fiber-msaa] pattern not found in ${file} - fiber version changed?`);
  }
}
if (!patchedAny) console.log('[patch-fiber-msaa] nothing to do');
