import { Component, ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Probe = { name: string; ok: boolean; detail: string };

/** Catches render-time errors from the GL tests so they can be displayed. */
class GlErrorBoundary extends Component<{ onError: (message: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(`${error.name}: ${error.message}`);
  }
  render() {
    return this.state.failed ? <Text style={styles.fail}>Mount failed - see message below</Text> : this.props.children;
  }
}

function BareGlView() {
  const { GLView } = require('expo-gl') as typeof import('expo-gl');
  return (
    <GLView
      style={styles.gl}
      onContextCreate={(gl) => {
        gl.endFrameEXP();
      }}
    />
  );
}

/**
 * On-device diagnostics for the 3D stack, to isolate failures that can't be
 * reproduced headlessly: module init probes and a bare GLView mount test.
 */
export function FridgeDiagnostics({ onTestCube }: { onTestCube: () => void }) {
  const [probes, setProbes] = useState<Probe[]>([]);
  const [glError, setGlError] = useState<string | null>(null);
  const [showGl, setShowGl] = useState(false);

  const run = () => {
    setShowGl(false);
    setGlError(null);
    const results: Probe[] = [];
    const probe = (name: string, fn: () => string) => {
      try {
        results.push({ name, ok: true, detail: fn() });
      } catch (e) {
        results.push({ name, ok: false, detail: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
      }
    };
    probe('expo-gl', () => {
      const m = require('expo-gl') as typeof import('expo-gl');
      return `GLView=${typeof m.GLView} keys=${Object.keys(m).join(',')}`;
    });
    probe('three', () => {
      const m = require('three') as typeof import('three');
      return `REVISION=${m.REVISION}`;
    });
    probe('expo-asset', () => {
      const m = require('expo-asset') as typeof import('expo-asset');
      return `Asset=${typeof m.Asset}`;
    });
    probe('expo-file-system/legacy', () => {
      const m = require('expo-file-system/legacy') as typeof import('expo-file-system/legacy');
      return `readAsStringAsync=${typeof m.readAsStringAsync} cacheDirectory=${typeof m.cacheDirectory}`;
    });
    probe('expo-file-system', () => {
      const m = require('expo-file-system') as typeof import('expo-file-system');
      return `keys=${Object.keys(m).slice(0, 8).join(',')}`;
    });
    probe('globals', () => {
      const u = URL as unknown as { createObjectURL?: unknown; revokeObjectURL?: unknown };
      return `Blob=${typeof Blob} createObjectURL=${typeof u.createObjectURL} revokeObjectURL=${typeof u.revokeObjectURL}`;
    });
    probe('@react-three/fiber (core)', () => {
      const m = require('@react-three/fiber') as typeof import('@react-three/fiber');
      return `Canvas=${typeof m.Canvas}`;
    });
    probe('@react-three/fiber/native', () => {
      const m = require('@react-three/fiber/native') as typeof import('@react-three/fiber/native');
      return `Canvas=${typeof m.Canvas} keys=${Object.keys(m).slice(0, 10).join(',')}`;
    });
    probe('FridgeModel', () => {
      const m = require('./FridgeModel') as typeof import('./FridgeModel');
      return `loadFridgeAsset=${typeof m.loadFridgeAsset}`;
    });
    probe('FridgeScene', () => {
      const m = require('./FridgeScene') as typeof import('./FridgeScene');
      return `FridgeScene=${typeof m.FridgeScene}`;
    });
    setProbes(results);
  };

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <Pressable style={styles.smallButton} onPress={run} accessibilityRole="button">
          <Text style={styles.smallButtonText}>Run module probes</Text>
        </Pressable>
        <Pressable style={styles.smallButton} onPress={() => setShowGl((s) => !s)} accessibilityRole="button">
          <Text style={styles.smallButtonText}>{showGl ? 'Hide bare GLView' : 'Mount bare GLView'}</Text>
        </Pressable>
        <Pressable style={styles.smallButton} onPress={onTestCube} accessibilityRole="button">
          <Text style={styles.smallButtonText}>Test R3F cube</Text>
        </Pressable>
      </View>
      {glError ? <Text style={styles.fail}>GLView error: {glError}</Text> : null}
      {showGl ? (
        <View style={styles.glWrap}>
          <GlErrorBoundary onError={setGlError}>
            <BareGlView />
          </GlErrorBoundary>
        </View>
      ) : null}
      {probes.length > 0 ? (
        <ScrollView style={styles.results}>
          {probes.map((p) => (
            <Text key={p.name} style={p.ok ? styles.ok : styles.fail}>
              {p.ok ? 'OK   ' : 'FAIL '}
              {p.name}: {p.detail}
            </Text>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 6, paddingHorizontal: 24, paddingBottom: 14 },
  row: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  smallButton: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#c8c4bc',
  },
  smallButtonText: { fontSize: 11, fontWeight: '600', color: '#333' },
  results: { maxHeight: 170 },
  ok: { fontSize: 10, color: '#2f6b3a', fontFamily: 'monospace' },
  fail: { fontSize: 10, color: '#8a2f2f', fontFamily: 'monospace' },
  glWrap: { height: 140, borderRadius: 10, overflow: 'hidden', backgroundColor: '#111' },
  gl: { flex: 1 },
});
