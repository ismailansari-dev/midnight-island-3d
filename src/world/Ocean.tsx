import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { ISLAND_RADIUS_X, ISLAND_RADIUS_Z } from './layout';
import { MOON_WORLD_DIR } from './NightSky';
import { useWorldStore } from '../store/useWorldStore';

/**
 * Realistic Crystal Sapphire Moonlit Ocean with Physics Ripples:
 *  - Clean depth-based turquoise -> sapphire -> midnight indigo shading (zero murky swamp blotches!)
 *  - Multi-scale rotated scrolling wave normals with smooth Fresnel sky reflection
 *  - Shimmering moonlight specular reflection path aligned with MOON_WORLD_DIR
 *  - Soft lapping coastal shoreline foam + live interactive expanding ripple ring near player!
 */
export function Ocean() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const [normalA, normalB, foamMask] = useTexture([
    '/textures/water/swamp_water/swamp_water_normal_gl.jpg',
    '/textures/water/swamp_water/swamp_water_normal_gl.jpg',
    '/textures/anime/water/anime_shoreline_foam_mask_1k.png',
  ]);

  useMemo(() => {
    for (const t of [normalA, normalB, foamMask]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
    }
  }, [normalA, normalB, foamMask]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMoonDir: { value: MOON_WORLD_DIR.clone() },
      uIslandRx: { value: ISLAND_RADIUS_X },
      uIslandRz: { value: ISLAND_RADIUS_Z },
      uNormalA: { value: normalA },
      uNormalB: { value: normalB },
      uFoamMask: { value: foamMask },
      uRipplePos: { value: new THREE.Vector2(0, 62) },
    }),
    [normalA, normalB, foamMask],
  );

  const vertexShader = /* glsl */ `
    uniform float uTime;
    varying vec3 vWorldPos;
    void main() {
      vec3 p = position;
      float w =
        sin(p.x * 0.12 + p.z * 0.09 + uTime * 1.1) * 0.075 +
        cos(p.z * 0.17 - p.x * 0.10 + uTime * 1.35) * 0.05 +
        sin(p.x * 0.28 - p.z * 0.22 + uTime * 1.8) * 0.022;
      p.y += w;
      vec4 wp = modelMatrix * vec4(p, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform vec3 uMoonDir;
    uniform float uIslandRx;
    uniform float uIslandRz;
    uniform sampler2D uNormalA;
    uniform sampler2D uNormalB;
    uniform sampler2D uFoamMask;
    uniform vec2 uRipplePos;
    varying vec3 vWorldPos;

    float edgeDist(vec2 xz) {
      float angle = atan(xz.y, xz.x);
      float wobble =
        0.05 * sin(angle * 2.0 + 0.5) +
        0.04 * cos(angle * 3.0 - 0.8) +
        0.025 * sin(angle * 5.0 + 1.2);
      vec2 n = xz / vec2(uIslandRx, uIslandRz);
      return length(n) / (1.0 + wobble);
    }

    void main() {
      vec2 p = vWorldPos.xz;
      float d = edgeDist(p);
      float distFromCam = length(cameraPosition - vWorldPos);

      // Smooth multi-scale ocean wave normals (4 directions blended for realistic silk water)
      vec2 uvA = p * 0.042 + vec2(uTime * 0.028, -uTime * 0.018);
      vec2 uvB = mat2(0.80, -0.60, 0.60, 0.80) * (p * 0.068) + vec2(-uTime * 0.022, uTime * 0.031);
      vec2 uvC = mat2(0.35, 0.94, -0.94, 0.35) * (p * 0.115) + vec2(uTime * 0.015, uTime * 0.025);
      vec3 nA = texture2D(uNormalA, uvA).rgb * 2.0 - 1.0;
      vec3 nB = texture2D(uNormalB, uvB).rgb * 2.0 - 1.0;
      vec3 nC = texture2D(uNormalA, uvC).rgb * 2.0 - 1.0;
      vec3 n = normalize(vec3((nA.x + nB.x * 0.8 + nC.x * 0.4) * 0.36, 1.0, (nA.y + nB.y * 0.8 + nC.y * 0.4) * 0.36));

      // Live interactive water ripples radiating around player / active boat position
      float rDist = length(p - uRipplePos);
      float rippleMask = smoothstep(22.0, 2.0, rDist);
      float ripple = sin(rDist * 2.2 - uTime * 4.5) * rippleMask;
      n = normalize(n + vec3(ripple * 0.12, 0.0, ripple * 0.12));

      // Clean crystal depth gradient: turquoise shallow -> sapphire mid -> deep midnight indigo
      vec3 shallowCol = vec3(0.08, 0.39, 0.50);
      vec3 midCol     = vec3(0.03, 0.17, 0.38);
      vec3 deepCol    = vec3(0.015, 0.075, 0.21);
      vec3 col = mix(shallowCol, midCol, smoothstep(0.92, 1.24, d));
      col = mix(col, deepCol, smoothstep(1.22, 2.40, d));

      // Soft physical Fresnel sky reflection
      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.6);
      vec3 skyRefl = vec3(0.24, 0.36, 0.72);
      col = mix(col, skyRefl, fresnel * 0.56);

      // Gentle realistic coastal shoreline foam
      float foamTex = texture2D(uFoamMask, p * 0.08 + vec2(uTime * 0.018, -uTime * 0.014)).r;
      float df = d + (foamTex - 0.5) * 0.032;
      float foamEdge = smoothstep(1.015, 0.94, df);
      float lapWave = smoothstep(0.024, 0.0, abs(df - (1.035 + sin(uTime * 1.45 + p.x * 0.09) * 0.018))) * (0.35 + 0.65 * foamTex);
      float foam = clamp(foamEdge * 0.62 + lapWave * 0.38 + max(0.0, ripple) * 0.22, 0.0, 1.0);
      col = mix(col, vec3(0.84, 0.94, 1.0), foam * 0.68);

      // Shimmering silver moonlight path + crisp specular glints across ripples
      vec3 hvec = normalize(uMoonDir + viewDir);
      float specSharp = pow(max(dot(n, hvec), 0.0), 160.0);
      float specSoft  = pow(max(dot(n, hvec), 0.0), 22.0);
      col += vec3(0.92, 0.96, 1.0) * (specSharp * 1.15 + specSoft * 0.26);

      // Seamless horizon blend into starry twilight sky
      float fog = smoothstep(150.0, 490.0, distFromCam);
      col = mix(col, vec3(0.14, 0.20, 0.46), fog);

      col = pow(max(col, vec3(0.0)), vec3(2.2));
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  useFrame((_, dt) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += dt;
    const pp = useWorldStore.getState().playerPos;
    matRef.current.uniforms.uRipplePos.value.set(pp[0], pp[2]);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]} receiveShadow>
      <planeGeometry args={[1180, 1180, 160, 160]} />
      <shaderMaterial ref={matRef} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}
