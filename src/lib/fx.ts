// Small, throwaway DOM effects. Each one builds a few elements, animates them
// with the Web Animations API and removes them when done, so nothing here
// touches React state.

import { prefersReducedMotion } from "./intro";

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** An ink blot ring with droplets flying out, centred on (x, y) in viewport px. */
export function inkSplash(x: number, y: number) {
  if (prefersReducedMotion()) return;
  const root = document.createElement("div");
  root.className = "fx-splash";
  root.style.left = `${x}px`;
  root.style.top = `${y}px`;

  const ring = document.createElement("span");
  ring.className = "fx-ring";
  root.append(ring);
  ring.animate(
    [
      { transform: "translate(-50%, -50%) scale(0.15)", opacity: 0.9 },
      { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
    ],
    { duration: 700, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
  );

  const n = 10;
  for (let i = 0; i < n; i++) {
    const d = document.createElement("span");
    d.className = "fx-drop";
    const size = rand(3, 8);
    d.style.width = d.style.height = `${size}px`;
    const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
    const dist = rand(26, 64);
    const dx = Math.cos(a) * dist;
    const dy = Math.sin(a) * dist + rand(6, 16); // a little gravity
    root.append(d);
    d.animate(
      [
        { transform: "translate(-50%, -50%) translate(0px, 0px) scale(1)", opacity: 1 },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0 },
      ],
      { duration: rand(520, 820), easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "forwards" }
    );
  }

  document.body.append(root);
  window.setTimeout(() => root.remove(), 950);
}

const PLANE_SVG = `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M2.5 11.5 21.5 3l-6.5 18-3.6-7.4z" fill="var(--bg)"/><path d="M21.5 3 11.4 13.6"/><path d="M11.4 13.6v5.2l2.3-2.6"/></svg>`;

/** A paper plane that takes off from (x, y) and flies off the top of the screen. */
export function launchPlane(x: number, y: number) {
  if (prefersReducedMotion()) return;
  const plane = document.createElement("div");
  plane.className = "fx-plane";
  plane.innerHTML = PLANE_SVG;
  plane.style.left = `${x}px`;
  plane.style.top = `${y}px`;
  document.body.append(plane);

  const up = -(y + 120);
  const drift = -Math.min(window.innerWidth * 0.35, x - 40);
  const anim = plane.animate(
    [
      { transform: "translate(-50%, -50%) translate(0px, 0px) rotate(0deg) scale(0.4)", opacity: 0 },
      { transform: "translate(-50%, -50%) translate(24px, -18px) rotate(-10deg) scale(1)", opacity: 1, offset: 0.12 },
      { transform: `translate(-50%, -50%) translate(${drift * 0.2 + 60}px, ${up * 0.35}px) rotate(-35deg) scale(1.1)`, offset: 0.45 },
      { transform: `translate(-50%, -50%) translate(${drift}px, ${up}px) rotate(-70deg) scale(1.3)`, opacity: 0.9 },
    ],
    { duration: 1700, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "forwards" }
  );
  anim.onfinish = () => plane.remove();
}
