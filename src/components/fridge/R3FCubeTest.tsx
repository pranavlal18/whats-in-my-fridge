import { Canvas } from '@react-three/fiber/native';
import { useMemo } from 'react';
import * as THREE from 'three';

/** Minimal R3F scene (no GLTF) to isolate Canvas/expo-gl failures from loader failures. */
export function R3FCubeTest() {
  const cube = useMemo(
    () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#e07b39' })),
    [],
  );
  return (
    <Canvas camera={{ position: [0, 0.6, 3], fov: 40 }} gl={{ antialias: false }}>
      <color attach="background" args={['#222226']} />
      <ambientLight intensity={1} />
      <directionalLight position={[2, 3, 2]} intensity={1.2} />
      <primitive object={cube} />
    </Canvas>
  );
}
