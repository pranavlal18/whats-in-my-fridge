/**
 * Lightweight product lighting for the fridge preview.
 * Shadows stay off for the low-end Android target.
 */
export function FridgeLighting() {
  return (
    <>
      {/* Hemisphere sky/ground bounce keeps shaded interior faces readable */}
      <hemisphereLight color="#ffffff" groundColor="#b7c2b2" intensity={0.35} />
      {/* Soft ambient base so the white shell never goes black */}
      <ambientLight intensity={0.5} color="#fff4e8" />
      {/* Main key light, upper front-left */}
      <directionalLight position={[-180, 260, 190]} intensity={1} color="#fff0dc" />
      {/* Subtle cool fill from the opposite side */}
      <directionalLight position={[210, 130, 150]} intensity={0.3} color="#eef4ff" />
      {/* Interior light inside the cavity so shelves and food read against the liner */}
      <pointLight position={[0, 0.8, 0.02]} intensity={0.18} distance={1.1} decay={2} color="#fff2df" />
    </>
  );
}
