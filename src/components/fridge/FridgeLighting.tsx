import { useThree } from '@react-three/fiber/native';
import { useEffect } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Generates a lightweight procedural environment map once (no external HDR) so
 * metallic handles, glass shelves, clearcoat produce, and plastic containers
 * catch realistic soft interior reflections.
 */
function ProceduralEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    let disposed = false;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let room: RoomEnvironment | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(gl);
      room = new RoomEnvironment();
      envTarget = pmrem.fromScene(room, 0.04);
      if (!disposed) {
        scene.environment = envTarget.texture;
        scene.environmentIntensity = 0.36;
      }
    } catch {
      // Keep direct lighting only if a driver rejects PMREM render targets.
    }
    return () => {
      disposed = true;
      if (scene.environment === envTarget?.texture) scene.environment = null;
      envTarget?.dispose();
      room?.dispose();
      pmrem?.dispose();
    };
  }, [gl, scene]);
  return null;
}

/**
 * Soft studio product lighting for the fridge scene.
 * Real-time shadow maps stay off for mobile performance; soft radial contact
 * shadows and a gentle procedural environment map provide depth.
 */
export function FridgeLighting() {
  return (
    <>
      <ProceduralEnvironment />
      {/* Hemisphere sky/ground bounce keeps shaded interior faces readable */}
      <hemisphereLight color="#ffffff" groundColor="#c2c8ba" intensity={0.42} />
      {/* Soft ambient base so shaded corners never crush to black */}
      <ambientLight intensity={0.44} color="#fff6ec" />
      {/* Main key light, upper front-left */}
      <directionalLight position={[-180, 260, 200]} intensity={1.05} color="#fff2e0" />
      {/* Subtle cool rim/fill from opposite side */}
      <directionalLight position={[210, 140, 150]} intensity={0.34} color="#e8f1ff" />
      {/* Warm-white interior LED wash so shelves and food glow cleanly */}
      <pointLight position={[0, 0.82, 0.04]} intensity={0.36} distance={1.35} decay={2} color="#fff5e6" />
      {/* Soft lower bounce inside the vegetable drawer zone */}
      <pointLight position={[0, 0.42, 0.14]} intensity={0.14} distance={0.85} decay={2} color="#f5f8ff" />
    </>
  );
}
