const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Restrict Android native libraries to arm64-v8a only.
 *
 * Latest smartphones are 64-bit ARM devices. Shipping only arm64-v8a keeps
 * production APKs small and avoids carrying older armeabi-v7a and emulator
 * x86_64 libraries that this app does not target.
 */
function withArm64Only(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;

    const block = [
      '    splits {',
      '        abi {',
      '            enable true',
      '            reset()',
      "            include 'arm64-v8a'",
      '            universalApk false',
      '        }',
      '    }',
      '',
    ].join('\n');

    if (contents.includes('splits {')) {
      contents = contents.replace(/include.*/g, "include 'arm64-v8a'");
    } else {
      const marker = '\n    buildTypes {';
      const idx = contents.indexOf(marker);
      if (idx >= 0) {
        contents = contents.slice(0, idx + 1) + block + contents.slice(idx + 1);
      } else {
        contents = contents.replace('android {', 'android {\n' + block);
      }
    }

    cfg.modResults.contents = contents;
    return cfg;
  });
}

module.exports = withArm64Only;
