// The preloader announces when it has lifted, so the hero and smooth scroll
// can start in sync with it instead of animating underneath the curtain.

declare global {
  interface Window {
    __introDone?: boolean;
    /** Until this timestamp, a nav-triggered jump is in progress. */
    __navJumpUntil?: number;
  }
}

export const INTRO_EVENT = "intro:done";

export function markIntroDone() {
  window.__introDone = true;
  window.dispatchEvent(new Event(INTRO_EVENT));
}

export function onIntroDone(cb: () => void): () => void {
  if (window.__introDone) {
    cb();
    return () => {};
  }
  window.addEventListener(INTRO_EVENT, cb, { once: true });
  return () => window.removeEventListener(INTRO_EVENT, cb);
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN_OUT = [0.76, 0, 0.24, 1] as const;
