/**
 * Bundles webview/fridgeScene.ts (three.js) into one self-contained HTML
 * file at assets/webview/fridge.html for the WebView fallback renderer.
 *
 * Run: node scripts/build-webview-scene.mjs
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const ENTRY = new URL('../webview/fridgeScene.ts', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const OUT = new URL('../assets/webview/fridge.html', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const result = await build({
  entryPoints: [ENTRY],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  write: false,
  logLevel: 'warning',
});

const js = result.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; background: #e9e7e2; }
  #app { position: absolute; inset: 0; }
  canvas { display: block; touch-action: none; }
</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`wrote ${OUT} (${(html.length / 1024).toFixed(0)} KB)`);
void readFileSync;
