/**
 * Hermes compatibility shim.
 *
 * three r188's CommonJS entry calls process.emitWarning(), which React
 * Native's partial `process` shim does not provide. Without this, any
 * require('three') throws "undefined is not a function" on Hermes
 * (Expo Go and native builds alike).
 *
 * Imported first from the Expo Router root layout so it always runs
 * before any route (including the 3D fridge) is loaded.
 */

const proc = process as unknown as { emitWarning?: (...args: unknown[]) => void };

if (typeof proc.emitWarning !== 'function') {
  proc.emitWarning = () => {};
}

export {};
