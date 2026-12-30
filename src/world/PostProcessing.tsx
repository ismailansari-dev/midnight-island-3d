import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import * as THREE from 'three';
import { useWorldStore } from '../store/useWorldStore';

/**
 * Selective HDR Bloom post-processing pipeline using Three.js EffectComposer:
 *  - RenderPass renders the linear HDR scene
 *  - UnrealBloomPass blooms ONLY highlights > threshold (2026 neon sign, streetlamps,
 *    sky lanterns, fairy bulbs, disco ball star, stars, campfire & fireworks)
 *  - OutputPass applies ACESFilmic tone mapping + sRGB encoding cleanly
 */
export function PostProcessing() {
  const { gl, scene, camera, size } = useThree();
  const quality = useWorldStore((s) => s.quality);

  const composer = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(Math.max(1, size.width), Math.max(1, size.height), {
      type: THREE.HalfFloatType,
      samples: quality === 'high' ? 4 : 0,
    });
    const comp = new EffectComposer(gl, rt);
    comp.setPixelRatio(Math.min(gl.getPixelRatio(), quality === 'high' ? 1.5 : 1));
    comp.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    comp.addPass(renderPass);

    const bloom = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      quality === 'low' ? 0.14 : 0.24, // delicate selective anime moonlight & lantern bloom
      0.46, // crisp soft halo radius
      1.04, // ONLY true emissives > 1.0 bloom (never washes out meadow or sky!)
    );
    comp.addPass(bloom);

    const outputPass = new OutputPass();
    comp.addPass(outputPass);
    return comp;
  }, [gl, scene, camera, quality]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
    composer.setPixelRatio(Math.min(gl.getPixelRatio(), quality === 'high' ? 1.5 : 1));
  }, [composer, size.width, size.height, gl, quality]);

  useEffect(() => {
    return () => {
      composer.dispose();
    };
  }, [composer]);

  useFrame(() => {
    composer.render();
  }, 1);

  return null;
}
