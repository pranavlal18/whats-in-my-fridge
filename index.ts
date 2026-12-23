import { registerRootComponent } from 'expo';

import App from './App';

// three r188's CommonJS entry calls process.emitWarning(), which React
// Native's partial `process` shim does not provide. Without this, any
// require('three') throws "undefined is not a function" on Hermes.
const proc = process as unknown as { emitWarning?: (...args: unknown[]) => void };
if (typeof proc.emitWarning !== 'function') {
  proc.emitWarning = () => {};
}

registerRootComponent(App);
