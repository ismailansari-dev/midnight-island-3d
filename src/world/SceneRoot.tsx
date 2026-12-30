import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { NightSky, MOON_WORLD_DIR } from './NightSky';
import { Ocean } from './Ocean';
import { IslandTerrain } from './IslandTerrain';
import { ClockTower } from './ClockTower';
import { LandmarksAndProps } from './LandmarksAndProps';
import { Vegetation } from './Vegetation';
import { InteractiveZones } from './InteractiveZones';
import { Rides } from './Rides';
import { WorldEffects } from './Effects';
import { EnvironmentIBL } from './EnvironmentIBL';
import { ChibiAvatar } from '../characters/ChibiAvatar';
import {
  ALL_COLLIDERS,
  getTerrainHeight,
  INTERACTABLES,
  isOnWalkableIsland,
  STAR_BADGES,
  STAR_MEMORIES,
  WORLD_LANDMARKS,
  ZONE_AREAS,
} from './layout';
import { useWorldStore } from '../store/useWorldStore';
import { mpClient } from '../net/multiplayer';
import { audio } from '../utils/audio';
import type { AnimState, RemotePlayer } from '../types';

/**
 * Main 3D Scene Orchestrator:
 *  - Lighting rig matching midnight reference atmosphere (moon key light w/ soft shadows + warm hemisphere + indigo fog)
 *  - Smooth responsive 3rd-person player controller (WASD/Arrows + Mobile Joystick + Jump + Obstacle sliding)
 *  - Companion partner avatar following closely when solo in room so couple island feels alive
 *  - Live interpolated multiplayer avatars
 *  - Smart camera system covering Title, Explore, Balloon Ride, Boat Ride, Campfire, Photo Booth, Quiz, SkyWrite & Full 30.8s Cinematic Reel!
 */
export function SceneRoot() {
  const { camera, gl } = useThree();
  const balloonGroupRef = useRef<THREE.Group | null>(null);
  const boatGroupRef = useRef<THREE.Group | null>(null);

  const playerGroupRef = useRef<THREE.Group | null>(null);
  const companionGroupRef = useRef<THREE.Group | null>(null);

  const keysRef = useRef<Set<string>>(new Set());
  // Spawn cleanly on flush cobblestone avenue before the Balloon Arch!
  const posRef = useRef(new THREE.Vector3(-0.48, 0.34, 53.5));
  const moveVelRef = useRef(new THREE.Vector2(0, 0));
  const velYRef = useRef(0);
  const rotYRef = useRef(Math.PI);
  const animRef = useRef<AnimState>('idle');
  const lastJumpSeqRef = useRef(0);
  const lastTeleportSeqRef = useRef(0);
  const compPosRef = useRef(new THREE.Vector3(0.48, 0.34, 53.5));
  const compRotYRef = useRef(Math.PI);
  const compAnimRef = useRef<AnimState>('idle');
  const camTargetRef = useRef(new THREE.Vector3(0, 4.5, -2.0));
  const camPosRef = useRef(new THREE.Vector3(0, 52.0, 128.0));
  const lastCineFwRef = useRef(0);
  const lastBubbleClearRef = useRef(0);
  const lastZoneRef = useRef('');
  const zoneTimeoutRef = useRef<number | null>(null);

  const mode = useWorldStore((s) => s.mode);
  const avatar = useWorldStore((s) => s.avatar);
  const playerName = useWorldStore((s) => s.playerName);
  const partnerName = useWorldStore((s) => s.partnerName);
  const showCompanion = useWorldStore((s) => s.showCompanion);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const localBubble = useWorldStore((s) => s.localBubble);
  const localBubbleAt = useWorldStore((s) => s.localBubbleAt);
  const cinematicElapsed = useWorldStore((s) => s.cinematicElapsed);
  const quality = useWorldStore((s) => s.quality);
  const micActive = useWorldStore((s) => s.micActive);
  const micLevel = useWorldStore((s) => s.micLevel);

  const remoteList = Object.values(remotePlayers);
  const companionVisible = showCompanion && remoteList.length === 0;
  const partnerAvatar = avatar === 'alex' ? 'maya' : 'alex';

  // Keyboard listeners + orbit pointer drag + wheel zoom
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === ' ' && useWorldStore.getState().mode === 'explore') {
        useWorldStore.getState().requestJump();
      }
      if (k === 'e') {
        window.dispatchEvent(new CustomEvent('midnight-interact'));
      }
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const dom = gl.domElement;
    const onPtrDown = (e: PointerEvent) => {
      audio.unlock();
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPtrMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (useWorldStore.getState().mode === 'explore') {
        useWorldStore.getState().orbitCamera(-dx * 0.0055, dy * 0.004);
      }
    };
    const onPtrUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => {
      if (useWorldStore.getState().mode === 'explore') {
        useWorldStore.getState().zoomCamera(e.deltaY * 0.006);
      }
    };

    const onCapturePhoto = () => {
      try {
        const dataUrl = dom.toDataURL('image/png');
        useWorldStore.getState().setCapturedPhoto(dataUrl);
      } catch {
        /* ignore tainted */
      }
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('midnight-capture', onCapturePhoto);
    dom.addEventListener('pointerdown', onPtrDown);
    window.addEventListener('pointermove', onPtrMove);
    window.addEventListener('pointerup', onPtrUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('midnight-capture', onCapturePhoto);
      dom.removeEventListener('pointerdown', onPtrDown);
      window.removeEventListener('pointermove', onPtrMove);
      window.removeEventListener('pointerup', onPtrUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  const getGroundY = (x: number, z: number): number => {
    if (x >= 1.2 && x <= 6.2 && z <= -45.0 && z >= -87.8) return 0.34;
    if (Math.hypot(x - 3.68, z + 84.85) <= 3.5) return 0.34;
    if (x >= -46.5 && x <= -31.5 && z >= 46.0 && z <= 66.5) return 0.02;
    if (x >= -82.0 && x <= -60.0 && z >= 26.5 && z <= 40.5) return 0.06;
    if (Math.sqrt(x * x + z * z) < 16.0) return 0.39;
    return getTerrainHeight(x, z);
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const t = state.clock.elapsedTime;
    const store = useWorldStore.getState();

    // Clear expired speech bubble after 5 seconds
    if (store.localBubble && Date.now() - store.localBubbleAt > 5000 && t - lastBubbleClearRef.current > 0.5) {
      lastBubbleClearRef.current = t;
      useWorldStore.setState({ localBubble: '' });
    }

    // Handle external teleport requests (e.g., from minimap click)
    if (store.teleportRequest && store.teleportRequest.seq !== lastTeleportSeqRef.current) {
      lastTeleportSeqRef.current = store.teleportRequest.seq;
      posRef.current.set(store.teleportRequest.x, getGroundY(store.teleportRequest.x, store.teleportRequest.z), store.teleportRequest.z);
      if (typeof store.teleportRequest.rotY === 'number') rotYRef.current = store.teleportRequest.rotY;
      compPosRef.current.set(posRef.current.x + 1.35, posRef.current.y, posRef.current.z);
    }

    // --- MOVEMENT & PHYSICS (explore mode) ---
    if (store.mode === 'explore') {
      const k = keysRef.current;
      let moveX = store.joystickVec[0];
      let moveZ = store.joystickVec[1];
      if (k.has('w') || k.has('arrowup')) moveZ -= 1;
      if (k.has('s') || k.has('arrowdown')) moveZ += 1;
      if (k.has('a') || k.has('arrowleft')) moveX -= 1;
      if (k.has('d') || k.has('arrowright')) moveX += 1;

      const mag = Math.hypot(moveX, moveZ);
      const isRunning = k.has('shift');
      let targetVx = 0;
      let targetVz = 0;
      if (mag > 0.08) {
        moveX /= Math.max(1, mag);
        moveZ /= Math.max(1, mag);
        // Move relative to camera yaw with smooth inertia acceleration!
        const yaw = store.cameraYawOffset;
        const wx = moveX * Math.cos(yaw) + moveZ * Math.sin(yaw);
        const wz = -moveX * Math.sin(yaw) + moveZ * Math.cos(yaw);
        const maxSpeed = isRunning ? 7.4 : 4.85;
        targetVx = wx * maxSpeed;
        targetVz = wz * maxSpeed;
      }

      // Smooth exponential acceleration & natural deceleration (eliminates robotic snapping!)
      const accelRate = mag > 0.08 ? 13.5 : 15.5;
      const blend = 1 - Math.exp(-accelRate * dt);
      moveVelRef.current.x = THREE.MathUtils.lerp(moveVelRef.current.x, targetVx, blend);
      moveVelRef.current.y = THREE.MathUtils.lerp(moveVelRef.current.y, targetVz, blend);

      const speedNow = Math.hypot(moveVelRef.current.x, moveVelRef.current.y);
      if (speedNow > 0.06) {
        let nx = posRef.current.x + moveVelRef.current.x * dt;
        let nz = posRef.current.z + moveVelRef.current.y * dt;

        // Keep on walkable island / piers / inside bridge railings
        if (!isOnWalkableIsland(nx, nz)) {
          if (isOnWalkableIsland(nx, posRef.current.z)) nz = posRef.current.z;
          else if (isOnWalkableIsland(posRef.current.x, nz)) nx = posRef.current.x;
          else {
            nx = posRef.current.x;
            nz = posRef.current.z;
            moveVelRef.current.set(0, 0);
          }
        }
        // Slide smoothly around solid obstacle & palm trunk circles
        for (const c of ALL_COLLIDERS) {
          const dx = nx - c.x;
          const dz = nz - c.z;
          const dist = Math.hypot(dx, dz);
          const minDist = c.r + 0.42;
          if (dist < minDist && dist > 0.001) {
            nx = c.x + (dx / dist) * minDist;
            nz = c.z + (dz / dist) * minDist;
          }
        }

        posRef.current.x = nx;
        posRef.current.z = nz;
        const targetRot = Math.atan2(moveVelRef.current.x, moveVelRef.current.y);
        let diff = targetRot - rotYRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rotYRef.current += diff * (1 - Math.exp(-12 * dt));
        animRef.current = speedNow > 5.4 ? 'run' : 'walk';
      } else {
        moveVelRef.current.set(0, 0);
        if (animRef.current === 'walk' || animRef.current === 'run') {
          animRef.current = 'idle';
        }
      }

      // Jump & gravity
      const groundY = getGroundY(posRef.current.x, posRef.current.z);
      if (store.jumpRequested !== lastJumpSeqRef.current) {
        lastJumpSeqRef.current = store.jumpRequested;
        if (posRef.current.y <= groundY + 0.08) {
          velYRef.current = 5.6;
          animRef.current = 'jump';
        }
      }
      velYRef.current -= 15.0 * dt;
      posRef.current.y += velYRef.current * dt;
      if (posRef.current.y <= groundY) {
        posRef.current.y = groundY;
        velYRef.current = 0;
        if (animRef.current === 'jump') animRef.current = 'idle';
      }

      // Sync player transform to store & multiplayer backend
      store.setPlayerTransform(posRef.current.x, posRef.current.y, posRef.current.z, rotYRef.current, animRef.current);
      mpClient.sendState(posRef.current.x, posRef.current.y, posRef.current.z, rotYRef.current, animRef.current, micActive && micLevel > 0.14);

      // Check collectible golden stars
      for (const s of STAR_MEMORIES) {
        if (!store.foundStars.includes(s.id)) {
          const d = Math.hypot(posRef.current.x - s.x, posRef.current.z - s.z);
          if (d < 2.2) {
            const idx = store.foundStars.length;
            store.markStarFound(s.id);
            store.setStarBadge(STAR_BADGES[Math.min(STAR_BADGES.length - 1, idx)]);
            store.setOpenStar(s);
            store.spawnHeartBurst(s.x, 1.5, s.z, 6);
            audio.playChime(780);
          }
        }
      }

      // Automatic serif zone name fade-in matching video 00:30–01:48
      let insideZone = '';
      for (const z of ZONE_AREAS) {
        if (Math.hypot(posRef.current.x - z.x, posRef.current.z - z.z) < z.r) {
          insideZone = z.name;
          break;
        }
      }
      if (insideZone && insideZone !== lastZoneRef.current) {
        lastZoneRef.current = insideZone;
        store.setZoneBanner(insideZone);
        if (zoneTimeoutRef.current) clearTimeout(zoneTimeoutRef.current);
        zoneTimeoutRef.current = window.setTimeout(() => {
          useWorldStore.getState().setZoneBanner('');
        }, 3200);
      } else if (!insideZone) {
        lastZoneRef.current = '';
      }

      // Find nearest interactable prompt
      let best: typeof store.nearbyPrompt = null;
      let bestDist = Infinity;
      for (const it of INTERACTABLES) {
        const d = Math.hypot(posRef.current.x - it.x, posRef.current.z - it.z);
        if (d < it.radius && d < bestDist) {
          bestDist = d;
          best = { id: it.id, label: it.label, icon: it.icon, refId: it.refId };
        }
      }
      if (best?.id !== store.nearbyPrompt?.id) {
        store.setNearbyPrompt(best);
      }

      // Smooth companion follow logic (walks closely hand-in-hand on partner's right!)
      if (companionVisible) {
        const followX = posRef.current.x - Math.cos(rotYRef.current) * 0.86;
        const followZ = posRef.current.z + Math.sin(rotYRef.current) * 0.86;
        const dx = followX - compPosRef.current.x;
        const dz = followZ - compPosRef.current.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          const cspeed = Math.min(6.4, d * 2.8);
          compPosRef.current.x += (dx / d) * cspeed * dt;
          compPosRef.current.z += (dz / d) * cspeed * dt;
          compRotYRef.current = Math.atan2(dx, dz);
          compAnimRef.current = d > 3.2 ? 'run' : 'walk';
        } else {
          compAnimRef.current = animRef.current === 'dance' || animRef.current === 'hug' || animRef.current === 'wave' ? animRef.current : 'idle';
          let diff = rotYRef.current - compRotYRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          compRotYRef.current += diff * Math.min(1, dt * 6);
        }
        compPosRef.current.y = getGroundY(compPosRef.current.x, compPosRef.current.z);
      }
    }

    // Tick skywriting comet reveal & plaza dance
    store.tickSkyReveal(dt);
    store.tickPlazaDance(dt);

    // Apply transforms directly to avatar groups (zero React re-render overhead!)
    const hidingAvatars =
      store.mode === 'balloon_ride' ||
      store.mode === 'boat_ride' ||
      (store.mode === 'cinematic' && ((store.cinematicElapsed >= 6.5 && store.cinematicElapsed < 8.6) || (store.cinematicElapsed >= 24.5 && store.cinematicElapsed < 27.6)));

    if (playerGroupRef.current) {
      playerGroupRef.current.visible = !hidingAvatars;
      if (store.mode === 'campfire') {
        playerGroupRef.current.position.set(WORLD_LANDMARKS.campfire.x - 1.95, getGroundY(WORLD_LANDMARKS.campfire.x - 1.95, WORLD_LANDMARKS.campfire.z + 0.1), WORLD_LANDMARKS.campfire.z + 0.05);
        playerGroupRef.current.rotation.y = Math.PI * 0.45;
      } else if (store.mode === 'pier_bench') {
        playerGroupRef.current.position.set(3.2, 0.38, -85.1);
        playerGroupRef.current.rotation.y = 0;
      } else if (store.mode === 'plaza_dance') {
        const mergeP = Math.min(1, Math.max(0, (store.plazaDanceElapsed - 1.5) / 2.2));
        playerGroupRef.current.position.set(THREE.MathUtils.lerp(-4.53, -0.45, mergeP), 0.39, 11.6);
        playerGroupRef.current.rotation.y = mergeP > 0.3 ? Math.PI * 0.5 : 0.2;
      } else if (store.mode === 'floor_dance') {
        const ax = WORLD_LANDMARKS.danceFloor.audienceX;
        const az = WORLD_LANDMARKS.danceFloor.audienceZ;
        const ay = getGroundY(ax, az) + 0.34;
        playerGroupRef.current.position.set(ax - 0.32, ay, az + 0.72);
        playerGroupRef.current.rotation.y = Math.PI * 0.62;
      } else if (store.mode === 'photo_booth') {
        const pbx = WORLD_LANDMARKS.photoBooth.x;
        const pbz = WORLD_LANDMARKS.photoBooth.z;
        const pbYaw = Math.atan2(-pbx, -pbz);
        const rx = Math.cos(pbYaw);
        const rz = -Math.sin(pbYaw);
        playerGroupRef.current.position.set(pbx - rx * 0.62, getGroundY(pbx, pbz) + 0.12, pbz - rz * 0.62);
        playerGroupRef.current.rotation.y = pbYaw;
      } else if (store.mode === 'firework_show') {
        const fx = WORLD_LANDMARKS.fireworkRack.x;
        const fz = WORLD_LANDMARKS.fireworkRack.z;
        const yaw = Math.atan2(-fx, -fz);
        playerGroupRef.current.position.set(fx - Math.sin(yaw) * 3.4 - 0.55, getGroundY(fx, fz), fz - Math.cos(yaw) * 3.4);
        playerGroupRef.current.rotation.y = yaw;
      } else if (store.mode === 'quiz') {
        playerGroupRef.current.position.set(WORLD_LANDMARKS.quizStage.x - 1.15, getGroundY(WORLD_LANDMARKS.quizStage.x, WORLD_LANDMARKS.quizStage.z) + 0.36, WORLD_LANDMARKS.quizStage.z + 0.65);
        playerGroupRef.current.rotation.y = 0.4;
      } else if (store.mode === 'skywrite') {
        playerGroupRef.current.position.set(WORLD_LANDMARKS.skyWriteEasel.x - 1.25, getGroundY(WORLD_LANDMARKS.skyWriteEasel.x, WORLD_LANDMARKS.skyWriteEasel.z), WORLD_LANDMARKS.skyWriteEasel.z + 1.15);
        playerGroupRef.current.rotation.y = Math.PI * 0.72;
      } else if (store.mode === 'cinematic') {
        // Place couple cleanly for each cinematic beat!
        if (store.cinematicElapsed >= 8.6 && store.cinematicElapsed < 10.6) {
          playerGroupRef.current.position.set(WORLD_LANDMARKS.campfire.x - 1.95, getGroundY(WORLD_LANDMARKS.campfire.x - 2, WORLD_LANDMARKS.campfire.z), WORLD_LANDMARKS.campfire.z + 0.05);
          playerGroupRef.current.rotation.y = Math.PI * 0.45;
        } else if (store.cinematicElapsed >= 14.5 && store.cinematicElapsed < 15.6) {
          playerGroupRef.current.position.set(WORLD_LANDMARKS.skyWriteEasel.x - 1.25, getGroundY(WORLD_LANDMARKS.skyWriteEasel.x, WORLD_LANDMARKS.skyWriteEasel.z), WORLD_LANDMARKS.skyWriteEasel.z + 1.15);
          playerGroupRef.current.rotation.y = Math.PI * 0.72;
        } else if (store.cinematicElapsed >= 1.5 && store.cinematicElapsed < 2.6 || store.cinematicElapsed >= 27.6) {
          playerGroupRef.current.position.set(-0.42, 0.39, 5.4);
          playerGroupRef.current.rotation.y = Math.PI * 0.5;
        } else {
          playerGroupRef.current.position.set(-0.55, 0.39, 8.8);
          playerGroupRef.current.rotation.y = Math.PI;
        }
      } else if (store.mode === 'title' || store.mode === 'intro') {
        playerGroupRef.current.position.set(-0.62, 0.39, 42.5);
        playerGroupRef.current.rotation.y = Math.PI;
      } else if (store.mode === 'explore') {
        playerGroupRef.current.position.copy(posRef.current);
        playerGroupRef.current.rotation.y = rotYRef.current;
      }
    }

    if (companionGroupRef.current) {
      companionGroupRef.current.visible = !hidingAvatars && companionVisible;
      if (store.mode === 'campfire') {
        companionGroupRef.current.position.set(WORLD_LANDMARKS.campfire.x - 1.85, getGroundY(WORLD_LANDMARKS.campfire.x - 1.8, WORLD_LANDMARKS.campfire.z + 0.8), WORLD_LANDMARKS.campfire.z + 0.78);
        companionGroupRef.current.rotation.y = Math.PI * 0.52;
      } else if (store.mode === 'pier_bench') {
        companionGroupRef.current.position.set(4.15, 0.38, -85.1);
        companionGroupRef.current.rotation.y = 0;
      } else if (store.mode === 'plaza_dance') {
        const mergeP = Math.min(1, Math.max(0, (store.plazaDanceElapsed - 1.5) / 2.2));
        companionGroupRef.current.position.set(THREE.MathUtils.lerp(4.53, 0.45, mergeP), 0.39, 11.6);
        companionGroupRef.current.rotation.y = mergeP > 0.3 ? -Math.PI * 0.5 : -0.2;
      } else if (store.mode === 'floor_dance') {
        const ax = WORLD_LANDMARKS.danceFloor.audienceX;
        const az = WORLD_LANDMARKS.danceFloor.audienceZ;
        const ay = getGroundY(ax, az) + 0.34;
        companionGroupRef.current.position.set(ax + 0.32, ay, az - 0.72);
        companionGroupRef.current.rotation.y = Math.PI * 0.52;
      } else if (store.mode === 'photo_booth') {
        companionGroupRef.current.position.set(WORLD_LANDMARKS.photoBooth.x + 0.52, getGroundY(WORLD_LANDMARKS.photoBooth.x, WORLD_LANDMARKS.photoBooth.z) + 0.12, WORLD_LANDMARKS.photoBooth.z + 0.15);
        companionGroupRef.current.rotation.y = -0.5;
      } else if (store.mode === 'quiz') {
        companionGroupRef.current.position.set(WORLD_LANDMARKS.quizStage.x + 1.1, getGroundY(WORLD_LANDMARKS.quizStage.x, WORLD_LANDMARKS.quizStage.z) + 0.36, WORLD_LANDMARKS.quizStage.z - 0.3);
        companionGroupRef.current.rotation.y = 0.4;
      } else if (store.mode === 'skywrite') {
        companionGroupRef.current.position.set(WORLD_LANDMARKS.skyWriteEasel.x - 0.45, getGroundY(WORLD_LANDMARKS.skyWriteEasel.x, WORLD_LANDMARKS.skyWriteEasel.z), WORLD_LANDMARKS.skyWriteEasel.z + 1.75);
        companionGroupRef.current.rotation.y = Math.PI * 0.75;
      } else if (store.mode === 'cinematic') {
        if (store.cinematicElapsed >= 8.6 && store.cinematicElapsed < 10.6) {
          companionGroupRef.current.position.set(WORLD_LANDMARKS.campfire.x - 1.85, getGroundY(WORLD_LANDMARKS.campfire.x - 1.8, WORLD_LANDMARKS.campfire.z), WORLD_LANDMARKS.campfire.z + 0.78);
          companionGroupRef.current.rotation.y = Math.PI * 0.52;
        } else if (store.cinematicElapsed >= 14.5 && store.cinematicElapsed < 15.6) {
          companionGroupRef.current.position.set(WORLD_LANDMARKS.skyWriteEasel.x - 0.45, getGroundY(WORLD_LANDMARKS.skyWriteEasel.x, WORLD_LANDMARKS.skyWriteEasel.z), WORLD_LANDMARKS.skyWriteEasel.z + 1.75);
          companionGroupRef.current.rotation.y = Math.PI * 0.75;
        } else if (store.cinematicElapsed >= 1.5 && store.cinematicElapsed < 2.6 || store.cinematicElapsed >= 27.6) {
          companionGroupRef.current.position.set(0.42, 0.39, 5.4);
          companionGroupRef.current.rotation.y = -Math.PI * 0.5;
        } else {
          companionGroupRef.current.position.set(0.55, 0.39, 8.8);
          companionGroupRef.current.rotation.y = Math.PI;
        }
      } else if (store.mode === 'title' || store.mode === 'intro') {
        companionGroupRef.current.position.set(0.62, 0.39, 42.5);
        companionGroupRef.current.rotation.y = Math.PI;
      } else {
        companionGroupRef.current.position.copy(compPosRef.current);
        companionGroupRef.current.rotation.y = compRotYRef.current;
      }
    }

    // --- CAMERA DIRECTOR ---
    const desiredPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();

    if (store.mode === 'title') {
      // Wide aerial reveal framing the entire 2.00x doubled island (144×139 m) + Big Ben + ocean!
      desiredPos.set(Math.sin(t * 0.08) * 4.5, 52.0, 128.0);
      desiredTarget.set(0, 4.5, -2.0);
    } else if (store.mode === 'intro') {
      store.tickIntro(dt);
      const ie = store.introElapsed;
      if (ie < 2.8) {
        if (store.zoneBanner !== 'Big Ben Plaza') store.setZoneBanner('Big Ben Plaza');
        desiredPos.set(9.5 - ie * 1.4, 10.5, 28.0);
        desiredTarget.set(0, 12.0, 0);
      } else if (ie < 5.5) {
        if (store.zoneBanner !== 'The Midnight Balloon') store.setZoneBanner('The Midnight Balloon');
        desiredPos.set(-34.0, 8.2, -3.5);
        desiredTarget.set(WORLD_LANDMARKS.hotAirBalloon.x, 4.2, WORLD_LANDMARKS.hotAirBalloon.z);
      } else {
        if (store.zoneBanner !== 'The Farewell Fire') store.setZoneBanner('The Farewell Fire');
        desiredPos.set(36.0, 3.2, 34.0);
        desiredTarget.set(WORLD_LANDMARKS.campfire.x, 1.0, WORLD_LANDMARKS.campfire.z);
      }
    } else if (store.mode === 'plaza_dance') {
      const pe = store.plazaDanceElapsed;
      const a = Math.sin(pe * 0.35) * 0.45;
      desiredPos.set(Math.sin(a) * 9.0, 2.8, 11.6 + Math.cos(a) * 9.0);
      desiredTarget.set(0, 2.5, 8.5);
    } else if (store.mode === 'floor_dance') {
      // Frame the dancing couple on the illuminated floor ring with Kusi Stage filling the background!
      const sx = WORLD_LANDMARKS.danceFloor.x;
      const sz = WORLD_LANDMARKS.danceFloor.z;
      const ax = WORLD_LANDMARKS.danceFloor.audienceX;
      const az = WORLD_LANDMARKS.danceFloor.audienceZ;
      const a = Math.sin(t * 0.25) * 0.35;
      const dist = 10.6;
      const yaw = WORLD_LANDMARKS.danceFloor.rotY + a;
      desiredPos.set(ax + Math.sin(yaw) * dist, 3.65, az + Math.cos(yaw) * dist);
      desiredTarget.set((sx + ax) * 0.5, 2.25, (sz + az) * 0.5);
    } else if (store.mode === 'pier_bench' && !store.countdownActive) {
      desiredPos.set(3.68, 2.8, -90.5);
      desiredTarget.set(3.68, 3.8, -46.0);
    } else if (store.mode === 'balloon_ride' && balloonGroupRef.current) {
      // Every single shot keeps the glowing Hot Air Balloon + seated couple clearly IN FRAME
      // while orbiting dynamically to showcase sky, moon, stars, ocean, cottages & Big Ben!
      const bp = balloonGroupRef.current.position;
      const radialLen = Math.hypot(bp.x, bp.z) || 1;
      const outX = bp.x / radialLen;
      const outZ = bp.z / radialLen;
      const shot = Math.floor((t % 90) / 15);
      if (shot === 0) {
        // Low dramatic upward angle: whole balloon + couple against starry moonlit sky
        desiredPos.set(bp.x + outX * 10.2, Math.max(4.5, bp.y - 3.6), bp.z + outZ * 10.2);
        desiredTarget.set(bp.x, bp.y + 3.4, bp.z);
      } else if (shot === 1) {
        // Intimate side profile framing balloon + glowing island & houses beyond
        desiredPos.set(bp.x - outZ * 11.0, bp.y + 2.0, bp.z + outX * 11.0);
        desiredTarget.set(bp.x, bp.y + 2.4, bp.z);
      } else if (shot === 2) {
        // Over-the-shoulder behind gondola looking past the balloon straight at Big Ben & sky
        desiredPos.set(bp.x + outX * 8.8, bp.y + 1.8, bp.z + outZ * 8.8);
        desiredTarget.set(bp.x * 0.68, bp.y + 1.6, bp.z * 0.68);
      } else if (shot === 3) {
        // Cozy close-up right on Alex & Maya inside the glowing wicker basket
        desiredPos.set(bp.x + Math.sin(t * 0.35) * 4.4, bp.y + 2.1, bp.z + Math.cos(t * 0.35) * 4.4);
        desiredTarget.set(bp.x, bp.y + 1.3, bp.z);
      } else if (shot === 4) {
        // Elevated 3/4 hero shot showing balloon soaring above the sapphire sea & full island
        desiredPos.set(bp.x + outX * 12.2, bp.y + 6.5, bp.z + outZ * 12.2);
        desiredTarget.set(bp.x, bp.y + 1.0, bp.z);
      } else {
        // Opposite side glide framing balloon silhouette against the glowing horizon & stars
        desiredPos.set(bp.x + outZ * 10.8, bp.y - 1.2, bp.z - outX * 10.8);
        desiredTarget.set(bp.x, bp.y + 3.0, bp.z);
      }
    } else if (store.mode === 'boat_ride' && boatGroupRef.current) {
      // Every single shot keeps the fairy-lit Wooden Boat + seated couple clearly IN FRAME
      // while sweeping across shimmering moonlight water, starry sky & glowing island skyline!
      const bp = boatGroupRef.current.position;
      const radialLen = Math.hypot(bp.x, bp.z) || 1;
      const outX = bp.x / radialLen;
      const outZ = bp.z / radialLen;
      const shot = Math.floor((t % 90) / 15);
      if (shot === 0) {
        // Low water-level bow shot looking across rippling water + fairy-lit boat + sky!
        desiredPos.set(bp.x + outX * 6.4, 1.45, bp.z + outZ * 6.4);
        desiredTarget.set(bp.x, 1.65, bp.z);
      } else if (shot === 1) {
        // Wide rear 3/4 framing the boat in foreground + glowing island skyline reflecting on sea
        desiredPos.set(bp.x + outX * 9.8, 3.1, bp.z + outZ * 9.8);
        desiredTarget.set(bp.x * 0.88, 2.2, bp.z * 0.88);
      } else if (shot === 2) {
        // Intimate lantern-lit close-up right on Alex & Maya in the wooden boat
        desiredPos.set(bp.x - outZ * 4.8, 2.0, bp.z + outX * 4.8);
        desiredTarget.set(bp.x, 1.05, bp.z);
      } else if (shot === 3) {
        // Side profile glide showing moonlit sky + shimmering waves + boat & beach lanterns
        desiredPos.set(bp.x + outZ * 7.6, 2.2, bp.z - outX * 7.6);
        desiredTarget.set(bp.x, 1.35, bp.z);
      } else if (shot === 4) {
        // High 3/4 cruising angle showing boat ripples across crystal blue water & shoreline
        desiredPos.set(bp.x + outX * 10.5, 5.8, bp.z + outZ * 10.5);
        desiredTarget.set(bp.x, 1.1, bp.z);
      } else {
        // Front-side romantic horizon shot keeping boat + couple + stars together
        desiredPos.set(bp.x - outZ * 6.6, 1.75, bp.z + outX * 6.6);
        desiredTarget.set(bp.x, 1.85, bp.z);
      }
    } else if (store.mode === 'firework_show') {
      // Automatic cinematic skyward view from behind the player looking straight UP at the fireworks!
      const fx = WORLD_LANDMARKS.fireworkRack.x;
      const fz = WORLD_LANDMARKS.fireworkRack.z;
      const yaw = Math.atan2(-fx, -fz);
      desiredPos.set(fx - Math.sin(yaw) * 8.2, 1.85, fz - Math.cos(yaw) * 8.2);
      desiredTarget.set(fx * 0.35 + Math.sin(t * 0.3) * 2.0, 15.5, fz * 0.35);
    } else if (store.mode === 'campfire') {
      desiredPos.set(WORLD_LANDMARKS.campfire.x - 5.2, 2.2, WORLD_LANDMARKS.campfire.z + 3.4);
      desiredTarget.set(WORLD_LANDMARKS.campfire.x - 0.2, 1.0, WORLD_LANDMARKS.campfire.z + 0.1);
    } else if (store.mode === 'photo_booth') {
      // Dynamic front-facing camera aligned straight to the rotated Valentine Photo Studio entrance (zero obstructions!)
      const pbx = WORLD_LANDMARKS.photoBooth.x;
      const pbz = WORLD_LANDMARKS.photoBooth.z;
      const pbYaw = Math.atan2(-pbx, -pbz);
      desiredPos.set(pbx + Math.sin(pbYaw) * 7.8, 2.65, pbz + Math.cos(pbYaw) * 7.8);
      desiredTarget.set(pbx, 2.15, pbz);
    } else if (store.mode === 'quiz') {
      // Frame the ArchCraft Pavilion museum plinth & animated chandelier/door showcase!
      desiredPos.set(WORLD_LANDMARKS.quizStage.x + 2.8, 3.6, WORLD_LANDMARKS.quizStage.z + 8.6);
      desiredTarget.set(WORLD_LANDMARKS.quizStage.x, 1.8, WORLD_LANDMARKS.quizStage.z);
    } else if (store.mode === 'skywrite') {
      // Cinematic upward sweep framing the Copper Robot & big glowing sky drawing overhead!
      const sx = WORLD_LANDMARKS.skyWriteEasel.x;
      const sz = WORLD_LANDMARKS.skyWriteEasel.z;
      const yaw = Math.atan2(-sx, -sz);
      desiredPos.set(sx + Math.sin(yaw) * 8.4, 2.35, sz + Math.cos(yaw) * 8.4);
      desiredTarget.set(sx - Math.sin(yaw) * 4.5, 10.6, sz - Math.cos(yaw) * 4.5);
    } else if (store.mode === 'cinematic') {
      store.tickCinematic(dt);
      const ce = store.cinematicElapsed;
      // Fire occasional celebratory fireworks during finale & opening hook
      if (((ce < 2.2) || (ce >= 19.2 && ce < 24.5)) && t - lastCineFwRef.current > 0.85) {
        lastCineFwRef.current = t;
        store.spawnFirework((Math.random() - 0.5) * 14, 10 + Math.random() * 6, -3 + Math.random() * 5, Math.random() > 0.4 ? 'heart' : 'ring');
      }
      if (ce < 1.5) {
        desiredPos.set(0, 2.9, 14.5); desiredTarget.set(0, 8.2, 0);
      } else if (ce < 2.6) {
        desiredPos.set(0, 1.55, 8.9); desiredTarget.set(0, 1.05, 5.4);
      } else if (ce < 6.5) {
        const u = (ce - 2.6) / 3.9;
        desiredPos.set(Math.sin(u * 0.45) * 3.5, 11.5 - u * 2.5, 34.5 - u * 6.5);
        desiredTarget.set(0, 4.8, 0);
      } else if (ce < 8.6 && boatGroupRef.current) {
        const bp = boatGroupRef.current.position;
        desiredPos.set(bp.x - 0.8, bp.y + 2.4, bp.z + 4.4);
        desiredTarget.set(bp.x, bp.y + 1.0, bp.z);
      } else if (ce < 10.6) {
        desiredPos.set(WORLD_LANDMARKS.campfire.x - 5.2, 2.2, WORLD_LANDMARKS.campfire.z + 3.4);
        desiredTarget.set(WORLD_LANDMARKS.campfire.x - 0.1, 1.1, WORLD_LANDMARKS.campfire.z);
      } else if (ce < 14.5) {
        desiredPos.set(-1.5, 3.2, 16.5); desiredTarget.set(-3.8, 2.0, 10.5);
      } else if (ce < 15.6) {
        desiredPos.set(WORLD_LANDMARKS.skyWriteEasel.x - 4.2, 2.2, WORLD_LANDMARKS.skyWriteEasel.z + 4.6);
        desiredTarget.set(WORLD_LANDMARKS.skyWriteEasel.x + 1.2, 5.4, WORLD_LANDMARKS.skyWriteEasel.z - 2.2);
      } else if (ce < 24.5) {
        desiredPos.set(0, 3.0, 15.5); desiredTarget.set(0, 8.8, 0);
      } else if (ce < 27.6 && balloonGroupRef.current) {
        const bp = balloonGroupRef.current.position;
        desiredPos.set(bp.x + 4.8, bp.y + 2.4, bp.z + 6.2);
        desiredTarget.set(0, 5.5, 0);
      } else {
        desiredPos.set(0.3, 1.4, 8.4); desiredTarget.set(0, 1.05, 5.4);
      }
    } else {
      // Smooth third-person 360° free-look orbit camera with full upward sky viewing!
      const yaw = store.cameraYawOffset;
      const pitch = store.cameraPitchOffset;
      const dist = Math.min(store.cameraZoom, 14.0);
      if (store.countdownActive) {
        // Multi-angle zooming New Year Launch Party camera starting from Sunrise Pier straight into Big Ben & 2027 photo heart!
        const ce = store.countdownElapsed;
        if (ce < 3.2) {
          // Angle 1: Over-the-shoulder from the Sunrise Pier bench zooming down the glowing boardwalk toward Big Ben!
          const u = ce / 3.2;
          desiredPos.set(3.68, THREE.MathUtils.lerp(2.85, 4.6, u), THREE.MathUtils.lerp(-91.2, -56.0, u));
          desiredTarget.set(0, THREE.MathUtils.lerp(10.0, 15.5, u), 0);
        } else if (ce < 6.8) {
          // Angle 2: Dramatic zooming orbit rising around Big Ben's illuminated real-time watch & disco ball!
          const u = (ce - 3.2) / 3.6;
          const ang = THREE.MathUtils.lerp(-Math.PI, -Math.PI * 0.28, u);
          const dist = THREE.MathUtils.lerp(32.0, 18.5, u);
          desiredPos.set(Math.sin(ang) * dist, THREE.MathUtils.lerp(8.5, 16.5, u), Math.cos(ang) * dist);
          desiredTarget.set(0, THREE.MathUtils.lerp(15.0, 19.5, u), 0);
        } else if (ce < 10.0) {
          // Angle 3: Tight hero countdown zoom-in right onto the spinning photo disco ball & spire!
          const u = (ce - 6.8) / 3.2;
          desiredPos.set(THREE.MathUtils.lerp(12.0, 0.0, u), THREE.MathUtils.lerp(15.0, 5.2, u), THREE.MathUtils.lerp(16.0, 16.8, u));
          desiredTarget.set(0, THREE.MathUtils.lerp(21.0, 14.8, u), 0.5);
        } else {
          // Angle 4: Grand Finale frame — shattering Polaroid Photo Heart + glowing 2027 + couple names!
          const u = Math.min(1, (ce - 10.0) / 4.0);
          desiredPos.set(Math.sin(u * Math.PI * 0.5) * 3.2, THREE.MathUtils.lerp(5.2, 4.0, u), THREE.MathUtils.lerp(16.8, 22.0, u));
          desiredTarget.set(0, 14.5, 2.2);
        }
      } else {
        const pivotY = posRef.current.y + 1.55;
        const groundY = getTerrainHeight(posRef.current.x, posRef.current.z);
        if (pitch >= 0) {
          // Normal horizontal & downward orbit (stays cleanly above terrain)
          desiredTarget.set(posRef.current.x, pivotY, posRef.current.z);
          desiredPos.set(
            desiredTarget.x + Math.sin(yaw) * Math.cos(pitch) * dist,
            Math.max(groundY + 1.15, desiredTarget.y + Math.sin(pitch) * dist),
            desiredTarget.z + Math.cos(yaw) * Math.cos(pitch) * dist,
          );
        } else {
          // Smooth upward sky look (pitch < 0 -> camera stays above ground & tilts look target straight up into the starry sky!)
          const upAngle = -pitch; // 0 .. +1.38 rad (~79° straight overhead!)
          const camH = Math.max(groundY + 0.95, pivotY - Math.sin(upAngle) * 0.45);
          const backDist = Math.max(2.6, Math.cos(upAngle) * dist * 0.55);
          desiredPos.set(
            posRef.current.x + Math.sin(yaw) * backDist,
            camH,
            posRef.current.z + Math.cos(yaw) * backDist,
          );
          const lookDist = 42.0;
          desiredTarget.set(
            desiredPos.x - Math.sin(yaw) * Math.cos(upAngle) * lookDist,
            desiredPos.y + Math.sin(upAngle) * lookDist,
            desiredPos.z - Math.cos(yaw) * Math.cos(upAngle) * lookDist,
          );
        }
      }
    }

    // Frame-rate independent smooth exponential camera damping
    camPosRef.current.lerp(desiredPos, 1 - Math.exp(-5.2 * dt));
    camTargetRef.current.lerp(desiredTarget, 1 - Math.exp(-7.0 * dt));
    camera.position.copy(camPosRef.current);
    camera.lookAt(camTargetRef.current);
  });

  const currentAnim: AnimState =
    mode === 'campfire' || mode === 'pier_bench'
      ? 'sit'
      : mode === 'photo_booth'
      ? animRef.current === 'idle' ? 'wave' : animRef.current
      : mode === 'floor_dance'
      ? 'dance'
      : mode === 'plaza_dance'
      ? useWorldStore.getState().plazaDanceElapsed > 3.2 ? 'hug' : 'dance'
      : mode === 'cinematic'
      ? cinematicElapsed >= 8.6 && cinematicElapsed < 10.6
        ? 'sit'
        : cinematicElapsed >= 1.5 && cinematicElapsed < 2.6 || cinematicElapsed >= 27.6
        ? 'hug'
        : cinematicElapsed >= 19.5 && cinematicElapsed < 24.5
        ? 'wave'
        : 'idle'
      : animRef.current;

  const companionAnim: AnimState =
    mode === 'campfire' || mode === 'pier_bench'
      ? 'sit'
      : mode === 'photo_booth'
      ? currentAnim
      : mode === 'floor_dance' || mode === 'plaza_dance'
      ? currentAnim
      : mode === 'cinematic'
      ? currentAnim
      : compAnimRef.current;

  const activeBubble = Date.now() - localBubbleAt < 5000 ? localBubble : '';

  return (
    <>
      {/* Harmonized nocturnal moonlight rig locked to exact panorama moon direction */}
      <fog attach="fog" args={['#141F52', 140, 490]} />

      <hemisphereLight args={['#9ABEFF', '#2A6B47', 1.18]} />
      <ambientLight intensity={0.32} color="#C4DAFF" />
      <directionalLight
        position={[MOON_WORLD_DIR.x * 120, MOON_WORLD_DIR.y * 120 + 42, MOON_WORLD_DIR.z * 120]}
        intensity={1.82}
        color="#E8F1FF"
        castShadow={quality !== 'low'}
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-88}
        shadow-camera-right={88}
        shadow-camera-top={88}
        shadow-camera-bottom={-88}
        shadow-camera-near={6}
        shadow-camera-far={260}
        shadow-bias={-0.00035}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[-28, 18, 28]} intensity={0.36} color="#FFE0B8" />

      <EnvironmentIBL />
      <NightSky />
      <Ocean />
      <IslandTerrain />
      <ClockTower />
      <LandmarksAndProps />
      <Vegetation />
      <InteractiveZones />
      <Rides balloonGroupRef={balloonGroupRef} boatGroupRef={boatGroupRef} />
      <WorldEffects />

      {/* Local Player Avatar */}
      <group ref={playerGroupRef} position={[-0.85, 0.34, 13.8]}>
        <ChibiAvatar
          avatar={avatar}
          anim={currentAnim}
          name={playerName}
          bubble={activeBubble}
          speaking={micActive && micLevel > 0.14}
          hideTag={mode === 'title' || mode === 'intro' || mode === 'cinematic'}
        />
      </group>

      {/* Friendly Partner Companion Avatar (visible solo so the romantic island feels alive!) */}
      <group ref={companionGroupRef} position={[0.95, 0.34, 13.8]}>
        <ChibiAvatar
          avatar={partnerAvatar}
          anim={companionAnim}
          name={partnerName}
          hideTag={mode === 'title' || mode === 'intro' || mode === 'cinematic'}
        />
      </group>

      {/* Real Connected Multiplayer Players */}
      {remoteList.map((rp) => (
        <RemoteAvatarMesh key={rp.id} player={rp} />
      ))}
    </>
  );
}

function RemoteAvatarMesh({ player }: { player: RemotePlayer }) {
  const ref = useRef<THREE.Group>(null);
  const targetVec = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    if (!ref.current) return;
    targetVec.current.set(player.x, player.y, player.z);
    const k = 1 - Math.exp(-10 * Math.min(0.05, dt));
    ref.current.position.lerp(targetVec.current, k);
    let diff = player.rotY - ref.current.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ref.current.rotation.y += diff * k;
  });
  const showBubble = player.bubble && player.bubbleAt && Date.now() - player.bubbleAt < 5000 ? player.bubble : '';
  return (
    <group ref={ref} position={[player.x, player.y, player.z]}>
      <ChibiAvatar avatar={player.avatar} anim={player.anim} name={player.name} bubble={showBubble} speaking={player.speaking} />
    </group>
  );
}
