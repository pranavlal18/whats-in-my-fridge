import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import { COMPARTMENTS } from '@/domain/Compartments';
import type { FridgePose } from '@/components/fridge/FridgeModel';
import type { PlacedItem } from '@/domain/types';
import fridgeGltf from '../../../assets/3d/fridge/fridge.gltf.json';

// Bundled single-file three.js scene (scripts/build-webview-scene.mjs).
// @ts-ignore - Metro asset require has no TS declaration for .html.
const htmlModule = require('../../../assets/webview/fridge.html') as number;

type InspectionMode = 'freezer' | 'vegetable' | 'shelves' | 'doors' | null;

type FridgeWebViewSceneProps = {
  placements: PlacedItem[];
  pose: FridgePose;
  selectedId: string | null;
  inspection?: InspectionMode;
  onSelectIngredient: (recordId: string) => void;
  onError?: (message: string) => void;
};

/**
 * WebView-based 3D renderer used when native expo-gl fails.
 * Sends the large fridge GLTF payload only once and only includes placements
 * when they actually change, keeping tap/door/inspection messages tiny.
 */
export function FridgeWebViewScene({
  placements,
  pose,
  selectedId,
  inspection = null,
  onSelectIngredient,
  onError,
}: FridgeWebViewSceneProps) {
  const webViewRef = useRef<WebView>(null);
  const readyRef = useRef(false);
  const gltfSentRef = useRef(false);
  const lastPlacementsSigRef = useRef<string | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const onSelectRef = useRef(onSelectIngredient);
  onSelectRef.current = onSelectIngredient;
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const asset = Asset.fromModule(htmlModule);
        await asset.downloadAsync();
        const uri = asset.localUri ?? asset.uri;
        const text = await FileSystem.readAsStringAsync(uri);
        if (alive) setHtml(text);
      } catch (error) {
        if (alive) onErrorRef.current?.(error instanceof Error ? error.message : String(error));
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const sendState = useCallback(() => {
    if (!readyRef.current || !webViewRef.current) return;
    const payload: Record<string, unknown> = {
      type: 'state',
      pose,
      selectedId,
      inspection,
    };
    if (!gltfSentRef.current) {
      payload.gltf = fridgeGltf;
      payload.compartments = COMPARTMENTS;
      gltfSentRef.current = true;
    }
    const sig = JSON.stringify(placements);
    if (sig !== lastPlacementsSigRef.current) {
      payload.placements = placements;
      payload.compartments = COMPARTMENTS;
      lastPlacementsSigRef.current = sig;
    }
    webViewRef.current.postMessage(JSON.stringify(payload));
  }, [placements, pose, selectedId, inspection]);

  useEffect(() => {
    sendState();
  }, [sendState]);

  const handleMessage = (event: WebViewMessageEvent) => {
    let data: { type?: string; id?: string; message?: string } | null = null;
    try {
      data = JSON.parse(event.nativeEvent.data) as { type?: string; id?: string; message?: string };
    } catch {
      return;
    }
    if (!data) return;
    if (data.type === 'webview-ready') {
      // Fresh WebView load: ensure GLTF + full placements are sent.
      readyRef.current = true;
      gltfSentRef.current = false;
      lastPlacementsSigRef.current = null;
      sendState();
    } else if (data.type === 'ready') {
      readyRef.current = true;
    } else if (data.type === 'select' && data.id) {
      onSelectRef.current(data.id);
    } else if (data.type === 'error') {
      onErrorRef.current?.(data.message ?? 'WebView 3D scene failed');
    }
  };

  if (!html) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator />
      </View>
    );
  }

  const WebViewView = WebView as any;
  return (
    <WebViewView
      ref={webViewRef}
      source={{ html }}
      style={styles.fill}
      javaScriptEnabled
      domStorageEnabled={false}
      originWhitelist={['*']}
      onMessage={handleMessage}
      onError={(event: any) => onErrorRef.current?.(event.nativeEvent.description)}
      onHttpError={(event: any) => onErrorRef.current?.(`HTTP ${event.nativeEvent.statusCode}`)}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#e9e7e2' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e9e7e2' },
});
