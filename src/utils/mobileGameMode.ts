/**
 * Mobile Game Mode helpers — Fullscreen API + Screen Orientation API + real touch-device detection.
 * Safely handles unsupported browsers (e.g., iOS Safari) and rejected promises without loops.
 */

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait' | 'natural' | 'any') => Promise<void>;
  unlock?: () => void;
};

/** Detects phones, tablets, and touch-first devices (never relies on viewport width alone). */
export function isTouchMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || '');
  // Treat as mobile game device only when touch-capable AND (coarse pointer or mobile/tablet UA)
  return hasTouch && (coarse || uaMobile);
}

export function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const d = document as FullscreenDocument;
  return d.fullscreenElement || d.webkitFullscreenElement || null;
}

export function isFullscreenActive(): boolean {
  return Boolean(getFullscreenElement());
}

/**
 * Call strictly inside an explicit user tap/click handler.
 * Requests fullscreen on the game shell and attempts landscape orientation lock.
 */
export async function enterMobileGameMode(target?: HTMLElement | null): Promise<{
  fullscreen: boolean;
  orientationLocked: boolean;
}> {
  let fullscreen = false;
  let orientationLocked = false;

  const el = (target || document.querySelector('.app-shell') || document.documentElement) as FullscreenElement;

  try {
    if (!isFullscreenActive()) {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        fullscreen = true;
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        fullscreen = true;
      }
    } else {
      fullscreen = true;
    }
  } catch {
    fullscreen = false;
  }

  try {
    const orient = window.screen?.orientation as LockableOrientation | undefined;
    if (orient?.lock) {
      await orient.lock('landscape');
      orientationLocked = true;
    }
  } catch {
    orientationLocked = false;
  }

  // Trigger clean R3F / WebGL resize after transition
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 380);

  return { fullscreen, orientationLocked };
}

/** Exits fullscreen cleanly and releases orientation lock if supported. */
export async function exitMobileGameMode(): Promise<void> {
  const d = document as FullscreenDocument;
  try {
    if (d.fullscreenElement && d.exitFullscreen) {
      await d.exitFullscreen();
    } else if (d.webkitFullscreenElement && d.webkitExitFullscreen) {
      await d.webkitExitFullscreen();
    }
  } catch {
    /* ignore */
  }

  try {
    const orient = window.screen?.orientation as LockableOrientation | undefined;
    if (orient?.unlock) orient.unlock();
  } catch {
    /* ignore */
  }

  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
}
