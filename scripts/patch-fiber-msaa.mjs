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
  'node_modules/@react-three/fiber/native/dist/react-three-fiber-native.esm.js',
];
const fromPatterns = [
  'const [antialias, setAntialias] = React__namespace.useState(true);',
  'const [antialias, setAntialias] = React.useState(true);',
];
const toPatterns = [
  'const [antialias, setAntialias] = React__namespace.useState(false);',
  'const [antialias, setAntialias] = React.useState(false);',
];
// The prop actually handed to GLView - force it to 0 regardless of state.
const msaaFrom = 'msaaSamples: antialias ? 4 : 0,';
const msaaTo = 'msaaSamples: 0,';

let patchedAny = false;
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let source = fs.readFileSync(file, 'utf8');
  const before = source;
  for (let i = 0; i < fromPatterns.length; i++) {
    if (source.includes(fromPatterns[i])) source = source.replace(fromPatterns[i], toPatterns[i]);
  }
  if (source.includes(msaaFrom)) source = source.replace(msaaFrom, msaaTo);
  if (source !== before) {
    fs.writeFileSync(file, source);
    console.log(`[patch-fiber-msaa] patched ${file}`);
    patchedAny = true;
  } else if (toPatterns.some((t) => source.includes(t)) && source.includes(msaaTo)) {
    console.log(`[patch-fiber-msaa] already patched ${file}`);
  } else {
    console.warn(`[patch-fiber-msaa] pattern not found in ${file} - fiber version changed?`);
  }
}

// expo-modules-core 58.2.4 compiles its worklets bridge against
// react-native-worklets headers, but never defines the required
// WORKLETS_STABLE_API_TARGET macro (worklets' own CMake defines it only for
// its own library). Define it for the expo-modules-worklets target using the
// installed worklets version so the C++ build can proceed.
const workletsCmake = 'node_modules/expo-modules-core/android/cmake/worklets.cmake';
if (fs.existsSync(workletsCmake)) {
  let workletsVersion = '0.15.0';
  try {
    workletsVersion = JSON.parse(fs.readFileSync('node_modules/react-native-worklets/package.json', 'utf8')).version || workletsVersion;
  } catch {
    // Keep the fallback version.
  }
  const definition = `target_compile_definitions(expo-modules-worklets PRIVATE WORKLETS_STABLE_API_TARGET="${workletsVersion}")`;
  let source = fs.readFileSync(workletsCmake, 'utf8');
  if (source.includes('WORKLETS_STABLE_API_TARGET')) {
    console.log('[patch-fiber-msaa] expo-modules worklets target already defined');
  } else if (source.includes('use_expo_pch(expo-modules-worklets)')) {
    source = source.replace('use_expo_pch(expo-modules-worklets)', `use_expo_pch(expo-modules-worklets)\n\n${definition}`);
    fs.writeFileSync(workletsCmake, source);
    console.log(`[patch-fiber-msaa] patched ${workletsCmake} (WORKLETS_STABLE_API_TARGET=${workletsVersion})`);
    patchedAny = true;
  } else {
    console.warn('[patch-fiber-msaa] expo-modules worklets.cmake pattern not found - expo-modules-core version changed?');
  }
}

if (!patchedAny) console.log('[patch-fiber-msaa] nothing to do');
