import { useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight, islandEdgeFactor, PALM_POSITIONS } from './layout';
import { StreetNetwork } from './StreetNetwork';

/**
 * Iteration 20 — Complete Island Uncut Grass PBR Integration:
 *  - Replaces the underlying green land surface with the user's supplied Quixel Megascans
 *    `uncut_grass_ngsqv0_2k_ue_mid.zip` (DirectX→OpenGL normal + split AO/Roughness!).
 *  - World-space dual-scale rotated anti-tiling prevents square repetition from aerial & eye-level views.
 *  - Preserves separate surfaces cleanly: beach sand, wet shoreline, wildflowers, Big Ben Plaza,
 *    wooden piers, and curved mossy cobblestone `<StreetNetwork />`.
 */
const FLOWER_PATCHES: { x: number; z: number; scale: number; rotY: number }[] = [
  { x: -18.5, z: 24.5, scale: 7.4, rotY: 0.4 },
  { x: 18.2, z: 21.5, scale: 7.0, rotY: 1.9 },
  { x: -27.2, z: 32.5, scale: 6.6, rotY: 2.7 },
  { x: 28.0, z: 28.0, scale: 6.4, rotY: 0.9 },
  { x: -28.5, z: -12.0, scale: 7.6, rotY: 1.2 },
  { x: 25.5, z: -14.0, scale: 7.2, rotY: 2.4 },
  { x: -16.0, z: -38.0, scale: 6.8, rotY: 3.6 },
  { x: 25.0, z: -34.0, scale: 6.4, rotY: 4.1 },
  { x: -44.0, z: -30.5, scale: 6.8, rotY: 0.6 },
  { x: 43.0, z: -28.5, scale: 6.6, rotY: 2.1 },
  { x: -43.0, z: 28.5, scale: 6.4, rotY: 1.5 },
  { x: 41.0, z: 14.0, scale: 6.0, rotY: 3.2 },
  { x: -14.0, z: 42.0, scale: 5.8, rotY: 4.8 },
  { x: 15.0, z: 42.5, scale: 5.8, rotY: 5.3 },
  { x: -22.0, z: -4.0, scale: 6.4, rotY: 2.8 },
  { x: 21.5, z: -2.2, scale: 6.4, rotY: 0.3 },
];

export function IslandTerrain() {
  const [
    grassDiff, grassNor, grassRough, grassAo,
    sandDiff, sandRough,
    flowerTex,
  ] = useTexture([
    '/textures/land/uncut_grass_2k/uncut_grass_albedo.jpg',
    '/textures/land/uncut_grass_2k/uncut_grass_normal_gl.jpg',
    '/textures/land/uncut_grass_2k/uncut_grass_roughness.jpg',
    '/textures/land/uncut_grass_2k/uncut_grass_ao.jpg',
    '/textures/anime/land/anime_beach_sand_albedo_1k.png',
    '/textures/anime/land/anime_beach_sand_roughness_1k.png',
    '/textures/anime/land/anime_wildflower_overlay_1k.png',
  ]);

  useMemo(() => {
    for (const t of [grassDiff, grassNor, grassRough, grassAo, sandDiff, sandRough]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
    }
    grassDiff.colorSpace = THREE.SRGBColorSpace;
    sandDiff.colorSpace = THREE.SRGBColorSpace;
    flowerTex.colorSpace = THREE.SRGBColorSpace;
    flowerTex.anisotropy = 4;
  }, [grassDiff, grassNor, grassRough, grassAo, sandDiff, sandRough, flowerTex]);

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(204, 196, 160, 152);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const splat = new Float32Array(pos.count * 3); // x=shadeUnderTree, y=sand, z=wetSand

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
      const d = islandEdgeFactor(x, z);

      let minPalmDist = 999;
      for (let p = 0; p < PALM_POSITIONS.length; p++) {
        const pd = Math.hypot(x - PALM_POSITIONS[p].x, z - PALM_POSITIONS[p].z);
        if (pd < minPalmDist) minPalmDist = pd;
      }
      const treeShade = Math.max(0, Math.min(1, (7.5 - minPalmDist) / 5.0)) * (d < 0.7 ? 1 : 0);

      let sandW = 0;
      let wetW = 0;
      if (d >= 0.65) {
        const t = Math.min(1, (d - 0.65) / 0.14);
        sandW = t * t * (3 - 2 * t);
      }
      if (d >= 0.86) {
        const t = Math.min(1, (d - 0.86) / 0.16);
        wetW = t * t * (3 - 2 * t);
      }
      splat[i * 3] = treeShade;
      splat[i * 3 + 1] = sandW;
      splat[i * 3 + 2] = wetW;
    }
    geo.setAttribute('aSplat', new THREE.BufferAttribute(splat, 3));
    geo.setAttribute('uv2', geo.attributes.uv.clone());
    geo.computeVertexNormals();
    return geo;
  }, []);

  const terrainMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: grassDiff,
      normalMap: grassNor,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: grassRough,
      roughness: 1.0,
      metalness: 0.0,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uGrassDiff = { value: grassDiff };
      shader.uniforms.uGrassRough = { value: grassRough };
      shader.uniforms.uGrassAo = { value: grassAo };
      shader.uniforms.uSandDiff = { value: sandDiff };
      shader.uniforms.uSandRough = { value: sandRough };

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 aSplat;\nvarying vec3 vSplat;\nvarying vec3 vTerrainWorld;`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvSplat = aSplat;\nvTerrainWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`);

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uGrassDiff;
          uniform sampler2D uGrassRough;
          uniform sampler2D uGrassAo;
          uniform sampler2D uSandDiff;
          uniform sampler2D uSandRough;
          varying vec3 vSplat;
          varying vec3 vTerrainWorld;`,
        )
        .replace(
          '#include <map_fragment>',
          `
          // World-space dual-scale rotated sampling of Quixel Uncut Grass 2K eliminates square tiling!
          mat2 rotG = mat2(0.80, -0.60, 0.60, 0.80);
          vec2 uvA = vTerrainWorld.xz * 0.165;
          vec2 uvB = (rotG * vTerrainWorld.xz) * 0.062 + vec2(0.37, 0.61);

          vec3 gA = texture2D(uGrassDiff, uvA).rgb;
          vec3 gB = texture2D(uGrassDiff, uvB).rgb;
          float aoG = mix(texture2D(uGrassAo, uvA).r, texture2D(uGrassAo, uvB).r, 0.35);
          vec3 uncutCol = mix(gA, gB, 0.38) * (0.72 + 0.28 * aoG);

          // Gentle lush moonlight-green lift so the island reads rich & vibrant under cool night sky
          float hillTint = 0.5 + 0.5 * sin(vTerrainWorld.x * 0.065 + 0.5) * cos(vTerrainWorld.z * 0.06);
          uncutCol *= mix(vec3(1.10, 1.30, 1.06), vec3(1.26, 1.44, 1.12), hillTint);
          // Subtle rich canopy darkening beneath palm trees
          uncutCol *= mix(1.0, 0.78, clamp(vSplat.x, 0.0, 1.0));

          vec3 sandCol = mix(texture2D(uSandDiff, uvA * 0.48).rgb, texture2D(uSandDiff, uvB * 0.85).rgb, 0.35) * vec3(0.86, 0.84, 0.86);
          vec3 wetSandCol = sandCol * vec3(0.46, 0.50, 0.58);
          vec3 seaFloorCol = vec3(0.05, 0.16, 0.30);

          vec3 blended = mix(uncutCol, sandCol, clamp(vSplat.y, 0.0, 1.0));
          blended = mix(blended, wetSandCol, clamp(vSplat.z, 0.0, 1.0));
          float submerge = smoothstep(-0.35, -1.65, vTerrainWorld.y);
          blended = mix(blended, seaFloorCol, submerge * 0.85);
          diffuseColor.rgb *= blended;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          float roughnessFactor = roughness;
          vec2 uvR = vTerrainWorld.xz * 0.165;
          float rGrass = texture2D(uGrassRough, uvR).g;
          float rSand = texture2D(uSandRough, uvR * 0.48).g;
          float rMix = mix(rGrass, rSand, clamp(vSplat.y, 0.0, 1.0));
          rMix = mix(rMix, 0.34, clamp(vSplat.z, 0.0, 1.0));
          roughnessFactor *= clamp(rMix, 0.30, 1.0);`,
        );
    };
    return mat;
  }, [grassDiff, grassNor, grassRough, grassAo, sandDiff, sandRough]);

  return (
    <group>
      <mesh geometry={terrainGeo} material={terrainMat} receiveShadow />

      {FLOWER_PATCHES.map((fp, i) => (
        <mesh key={`fl_${i}`} position={[fp.x, getTerrainHeight(fp.x, fp.z) + 0.032, fp.z]} rotation={[-Math.PI / 2, 0, fp.rotY]} receiveShadow>
          <planeGeometry args={[fp.scale, fp.scale]} />
          <meshStandardMaterial map={flowerTex} emissive="#FFF8E8" emissiveMap={flowerTex} emissiveIntensity={0.14} transparent opacity={0.96} alphaTest={0.04} roughness={0.85} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}

      {/* Curved Terrain-Conforming Mossy Cobblestone Street Network */}
      <StreetNetwork />

      {/* Subtle golden glowing waypoint ring flush above main avenue */}
      <mesh position={[0, getTerrainHeight(0, 49.5) + 0.068, 49.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.86, 32]} />
        <meshBasicMaterial color="#FFE28F" transparent opacity={0.82} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}
