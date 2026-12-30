import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Shared directional moonlight / ocean-shimmer vector so `Ocean.tsx` and `SceneRoot.tsx`
 * remain mathematically locked to the cool moonlit sky atmosphere.
 */
export const MOON_WORLD_DIR = new THREE.Vector3(0.39, 0.29, -0.87).normalize();

/**
 * Complete 360° Sky Replacement — Dense, Moonlit, Star-Filled Visible-Spectrum Night Sky
 * (CC-BY-4.0 by commonfactory, from `night_sky_visible_spectrum_monochromatic (1).zip`).
 *
 * - Sole active visible sky (old purple Starry Galaxy background completely removed).
 * - Uses the exact supplied 4K equirectangular Milky Way emissive map
 *   (`public/sky/night_sky_visible_spectrum/night_sky_visible_spectrum_4k.jpg`),
 *   excluding `Material_baseColor.png` (red scientific exoplanet chart).
 * - Carefully boosted linear contrast + delicate cool moonlit horizon atmosphere
 *   (no purple neon, no oversized artificial moon disc!).
 * - Enhanced with a single lightweight, astronomically distributed 2,400-star micro-field
 *   (`THREE.Points` with natural size/brightness/color-temperature variation) so EVERY
 *   camera direction from horizon to zenith feels deeply dense & breathtaking.
 */
export function NightSky() {
  const skyTex = useTexture('/sky/night_sky_visible_spectrum/night_sky_visible_spectrum_4k.jpg');
  const starsFarRef = useRef<THREE.Points>(null);

  useMemo(() => {
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.wrapS = THREE.RepeatWrapping;
    skyTex.wrapT = THREE.ClampToEdgeWrapping;
    skyTex.minFilter = THREE.LinearMipmapLinearFilter;
    skyTex.magFilter = THREE.LinearFilter;
    skyTex.anisotropy = 4;
    skyTex.generateMipmaps = true;
    skyTex.needsUpdate = true;
  }, [skyTex]);

  const skyShader = useMemo(
    () => ({
      uniforms: {
        uSkyMap: { value: skyTex },
        uMoonDir: { value: MOON_WORLD_DIR },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSkyMap;
        uniform vec3 uMoonDir;
        varying vec3 vDir;

        void main() {
          vec3 d = normalize(vDir);
          // True seamless 2:1 equirectangular spherical mapping oriented so the Milky Way
          // sweeps dramatically above the North ocean horizon & Big Ben!
          float az = atan(d.x, -d.z);
          float u = fract(az / 6.2831853 + 0.34);
          float elev = asin(clamp(d.y, -1.0, 1.0)) / 3.14159265;
          float v = clamp(0.5 + elev * 1.0 + 0.08, 0.01, 0.99);

          vec3 rawSrgb = texture2D(uSkyMap, vec2(u, v)).rgb;
          // Crisp luminous visible-spectrum Milky Way & stars in linear space (cool natural tones!)
          vec3 milky = pow(max(rawSrgb, vec3(0.0)), vec3(1.65)) * 2.85;

          // Rich deep midnight-sapphire base with restrained cool moonlit horizon haze
          float h = clamp(d.y, 0.0, 1.0);
          vec3 zenith = vec3(0.008, 0.018, 0.058);
          vec3 midSky = vec3(0.018, 0.038, 0.112);
          vec3 horiz  = vec3(0.042, 0.082, 0.215);
          vec3 grad = mix(horiz, midSky, smoothstep(0.0, 0.22, h));
          grad = mix(grad, zenith, smoothstep(0.18, 0.65, h));

          // Subtle celestial moonlit glow along MOON_WORLD_DIR (no oversized fake moon disc!)
          float mDot = max(dot(d, normalize(uMoonDir)), 0.0);
          vec3 moonGlow = vec3(0.32, 0.48, 0.80) * (pow(mDot, 10.0) * 0.22 + pow(mDot, 72.0) * 0.38);

          vec3 col = grad + milky + moonGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
    [skyTex],
  );

  // Dense, astronomically varied 2,400-star micro-field complementing the 4K Milky Way panorama
  // (single lightweight Points draw call; seeded RNG for crisp deterministic star distribution)
  const starGeo = useMemo(() => {
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    let seed = 202701;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      // Uniform spherical sampling across upper sky hemisphere (horizon to straight up!)
      const theta = rand() * Math.PI * 2;
      const u = 0.02 + rand() * 0.98; // cos(phi) -> covers right above horizon up to zenith
      const phi = Math.acos(u);
      const r = 515 + rand() * 18;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      // Natural magnitude distribution: mostly tiny distant stars, fewer bright prominent stars
      const m = Math.pow(rand(), 2.8);
      const bri = 0.32 + m * 0.68;
      // Subtle realistic star color temperatures (ice-blue, pure white, soft ivory)
      const temp = rand();
      if (temp < 0.30) {
        col[i * 3] = bri * 0.78;
        col[i * 3 + 1] = bri * 0.88;
        col[i * 3 + 2] = bri * 1.00;
      } else if (temp < 0.82) {
        col[i * 3] = bri * 0.96;
        col[i * 3 + 1] = bri * 0.97;
        col[i * 3 + 2] = bri * 1.00;
      } else {
        col[i * 3] = bri * 1.00;
        col[i * 3 + 1] = bri * 0.93;
        col[i * 3 + 2] = bri * 0.80;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);

  // Gentle distant twinkling
  useFrame((state) => {
    if (!starsFarRef.current) return;
    const mat = starsFarRef.current.material as THREE.PointsMaterial;
    mat.opacity = 0.82 + Math.sin(state.clock.elapsedTime * 1.4) * 0.1;
  });

  const makeHillLayer = (radius: number, baseAmp: number, phase: number) => {
    const segs = 160;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const h = Math.max(
        0.2,
        baseAmp * 0.55 +
          baseAmp * 0.35 * Math.sin(a * 4 + phase) +
          baseAmp * 0.25 * Math.cos(a * 7 - phase * 0.8) +
          baseAmp * 0.14 * Math.sin(a * 13 + phase * 1.4),
      );
      positions.push(Math.cos(a) * radius, -2.5, Math.sin(a) * radius);
      positions.push(Math.cos(a) * radius, h, Math.sin(a) * radius);
    }
    for (let i = 0; i < segs; i++) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const hillFarGeo = useMemo(() => makeHillLayer(435, 30.0, 0.8), []);
  const hillNearGeo = useMemo(() => makeHillLayer(390, 18.0, 2.3), []);

  const shoreLights = useMemo(() => {
    const count = 220;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.04;
      const r = 386.0;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.random() * 1.4;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, []);

  return (
    <group name="moonlit_starry_night_sky">
      {/* Sole active 360° equirectangular visible-spectrum Milky Way dome */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[560, 64, 40]} />
        <shaderMaterial {...skyShader} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>

      {/* Dense astronomical micro-starfield filling the entire sky dome seamlessly */}
      <points ref={starsFarRef} geometry={starGeo} renderOrder={-9}>
        <pointsMaterial
          vertexColors
          size={1.65}
          sizeAttenuation
          transparent
          opacity={0.86}
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* Rolling deep-indigo mountain silhouettes framing the horizon */}
      <mesh geometry={hillFarGeo}>
        <meshBasicMaterial color="#0e1938" transparent opacity={0.78} side={THREE.DoubleSide} fog={false} />
      </mesh>
      <mesh geometry={hillNearGeo}>
        <meshBasicMaterial color="#091128" transparent opacity={0.88} side={THREE.DoubleSide} fog={false} />
      </mesh>

      {/* Sparkling distant harbor lights */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[shoreLights, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#FFE9B5" size={1.2} sizeAttenuation transparent opacity={0.82} fog={false} />
      </points>
    </group>
  );
}
