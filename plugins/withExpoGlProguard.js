const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('@expo/config-plugins');

const MARKER = '# expo-gl JNI and TextureView reflection keep rules';
const RULE = '-keep class expo.modules.gl.** { *; }';

/**
 * Prevent R8 (enabled by default in Expo SDK 58 Android release builds) from
 * stripping or renaming expo-gl classes, GLView's TextureView constructor, or
 * GLContext.flush() looked up by string name via JNI in EXGLJniApi.cpp.
 *
 * See: https://github.com/expo/expo/issues/51948
 */
function withExpoGlProguard(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const proguardPath = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const existing = fs.existsSync(proguardPath) ? fs.readFileSync(proguardPath, 'utf8') : '';

      if (existing.includes(RULE)) {
        return cfg;
      }

      const separator = existing.length > 0 && !existing.endsWith('\n') ? '\n\n' : existing.length > 0 ? '\n' : '';
      const next = `${existing}${separator}${MARKER}\n${RULE}\n`;
      fs.mkdirSync(path.dirname(proguardPath), { recursive: true });
      fs.writeFileSync(proguardPath, next, 'utf8');
      return cfg;
    },
  ]);
}

module.exports = withExpoGlProguard;
