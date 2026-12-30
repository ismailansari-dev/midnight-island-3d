import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneRoot } from './world/SceneRoot';
import { PostProcessing } from './world/PostProcessing';
import { Hud } from './ui/Hud';
import { Modals } from './ui/Modals';
import { SkyWritePad } from './ui/SkyWritePad';
import { CinematicOverlay } from './ui/CinematicOverlay';
import { MobileGameOverlay } from './ui/MobileGameOverlay';
import { useWorldStore } from './store/useWorldStore';
import { mpClient } from './net/multiplayer';

export function App() {
  const mode = useWorldStore((s) => s.mode);
  const quality = useWorldStore((s) => s.quality);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room') || 'midnight-1';
    mpClient.connect(room);

    // Apply shared social category mode from ?mode=girlfriend|boyfriend|bestie&gender=female|male
    // Safely handles legacy URL values (couple, crush, bros) without silently mis-assigning gender!
    const modeParam = (params.get('mode') || '').toLowerCase();
    const genderParam = (params.get('gender') || '').toLowerCase();
    const stInit = useWorldStore.getState();
    if (modeParam === 'girlfriend' || modeParam === 'boyfriend' || modeParam === 'bestie') {
      stInit.setRelationshipMode(modeParam);
      if (modeParam === 'bestie' && (genderParam === 'female' || genderParam === 'male')) {
        stInit.setBestieGender(genderParam);
      }
    } else if (modeParam === 'bros') {
      stInit.setRelationshipMode('boyfriend');
    } else if (modeParam === 'couple' || modeParam === 'crush') {
      stInit.setRelationshipMode(genderParam === 'male' ? 'boyfriend' : 'girlfriend');
    } else {
      stInit.setRelationshipMode('girlfriend');
    }

    // Optional read-only scene jump query param for repeatable visual QA comparisons
    const view = params.get('view');
    if (view) {
      const st = useWorldStore.getState();
      if (view === 'explore') {
        st.setMode('explore');
        st.setSubtitle("It's the last night of 2026. I saved it for us.");
      } else if (view === 'pier') {
        st.setMode('pier_bench');
        st.setSubtitle('Somewhere between the old year and the new one, there was us.');
      } else if (view === 'campfire') {
        st.setMode('campfire');
        st.setSubtitle('Listen... the fire and the sea at the same time.');
      } else if (view === 'dance') {
        st.setMode('floor_dance');
        st.setSubtitle("Dance with the one who makes you forget who's watching.");
      } else if (view === 'booth') {
        st.setMode('photo_booth');
        st.setSubtitle('Say 2027!');
      } else if (view === 'quiz') {
        st.setMode('quiz');
      } else if (view === 'balloon') {
        st.setMode('balloon_ride');
        st.setSubtitle("We're flying! Look down — that's our whole little world.");
      } else if (view === 'clock') {
        st.setMode('plaza_dance');
        st.setSubtitle('Two lights, until you stood next to me.');
      } else if (view === 'chai') {
        st.setMode('explore');
        st.requestTeleport(15.84, -30.5, Math.PI);
        st.setSubtitle('Some conversations need nothing but two warm cups of coffee.');
      } else if (view === 'countdown') {
        st.setMode('explore');
        st.startCountdown();
        st.spawnFirework(-6, 13, -3, 'heart');
        st.spawnFirework(6, 14, -4, 'ring');
        useWorldStore.setState({ countdownElapsed: 10.6 });
      }
    }
    return () => mpClient.disconnect();
  }, []);

  const dpr: [number, number] = quality === 'high' ? [1, 1.5] : quality === 'balanced' ? [1, 1.25] : [0.8, 1];

  return (
    <div className="app-shell">
      <Canvas
        shadows={quality !== 'low'}
        dpr={dpr}
        camera={{ fov: 46, near: 0.2, far: 820, position: [0, 52.0, 128.0] }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.94,
        }}
      >
        <color attach="background" args={['#090f2e']} />
        <Suspense fallback={null}>
          <SceneRoot />
          <PostProcessing />
        </Suspense>
      </Canvas>

      {mode === 'cinematic' ? <CinematicOverlay /> : <Hud />}
      {mode === 'skywrite' && <SkyWritePad />}
      <MobileGameOverlay />
      <Modals />
    </div>
  );
}

export default App;
