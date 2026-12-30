import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useWorldStore } from '../store/useWorldStore';
import { isPortraitViewport, isTouchMobileDevice } from '../utils/mobileGameMode';

/**
 * Mobile Landscape Instruction Overlay:
 *  - Shown ONLY on real touch/mobile devices held in portrait during active gameplay.
 *  - Automatically hides the instant the device rotates to landscape (smooth transition).
 *  - Also nudges Three.js / R3F to recalculate viewport & camera aspect cleanly on rotation.
 */
export function MobileGameOverlay() {
  const mode = useWorldStore((s) => s.mode);
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const update = () => {
      setIsMobile(isTouchMobileDevice());
      setIsPortrait(isPortraitViewport());
    };
    update();

    const onResizeOrOrient = () => {
      update();
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 150);
    };

    window.addEventListener('orientationchange', onResizeOrOrient);
    window.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', onResizeOrOrient);
    document.addEventListener('webkitfullscreenchange', onResizeOrOrient);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.removeEventListener('orientationchange', onResizeOrOrient);
      window.removeEventListener('resize', update);
      document.removeEventListener('fullscreenchange', onResizeOrOrient);
      document.removeEventListener('webkitfullscreenchange', onResizeOrOrient);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  if (!isMobile || !isPortrait || mode === 'title') return null;

  return (
    <div className="rotate-overlay" role="dialog" aria-label="Rotate device to landscape">
      <div className="rotate-card">
        <div className="rotate-icon-wrap">
          <RotateCw size={36} />
        </div>
        <h2>Rotate Your Device</h2>
        <p>Midnight Island plays best in landscape fullscreen mode for comfortable joystick and camera controls.</p>
      </div>
    </div>
  );
}
