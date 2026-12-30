import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import * as THREE from 'three';

/**
 * Clean nocturnal twilight IBL (`public/hdri/night_sky.hdr` via PMREMGenerator)
 * providing subtle moonlit reflections & fill across PBR surfaces.
 *
 * The previous purple `starry_galaxy_sky.png` `scene.background` is completely removed
 * so `NightSky.tsx` (the dense moonlit star-filled visible-spectrum Milky Way sky)
 * is the sole active visible sky across all 360 degrees.
 */
export function EnvironmentIBL() {
  const { gl, scene } = useThree();

  useEffect(() => {
    let disposed = false;
    let envRT: THREE.WebGLRenderTarget | null = null;
    const prevEnv = scene.environment;
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    // Ensure no stale background texture overrides the visible NightSky dome
    scene.background = new THREE.Color('#060c1f');

    const loader = new RGBELoader();
    loader.load(
      '/hdri/night_sky.hdr',
      (hdr) => {
        if (disposed) {
          hdr.dispose();
          pmrem.dispose();
          return;
        }
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        envRT = pmrem.fromEquirectangular(hdr);
        scene.environment = envRT.texture;
        if ('environmentIntensity' in scene) {
          (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.42;
        }
        hdr.dispose();
        pmrem.dispose();
      },
      undefined,
      () => {
        pmrem.dispose();
      },
    );

    return () => {
      disposed = true;
      scene.environment = prevEnv;
      if (envRT) envRT.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}
