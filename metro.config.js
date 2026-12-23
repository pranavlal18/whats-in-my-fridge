// Metro config: allow .gltf files to be bundled as assets, and keep
// require() calls lazy so the 3D stack only loads when it is used.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('gltf');
config.transformer.getTransformOptions = async () => ({
  transform: { inlineRequires: true },
});

module.exports = config;
