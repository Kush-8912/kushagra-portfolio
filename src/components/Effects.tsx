"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { inkSplash } from "@/lib/fx";
import { EASE_OUT, prefersReducedMotion } from "@/lib/intro";

/** Thin accent rule across the top that fills as you read down the page. */
function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden style={{ scaleX }} className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-accent" />;
}

// Clicking anything interactive does its own thing, so splashes only land on
// the page itself.
const INTERACTIVE = "a, button, input, textarea, select, label, summary, canvas, [role='button'], [contenteditable='true']";

function useClickInk() {
  useEffect(() => {
    function onDown(e: PointerEvent) {
      if (e.button !== 0) return;
      const t = e.target as Element | null;
      if (!t || t.closest(INTERACTIVE)) return;
      inkSplash(e.clientX, e.clientY);
    }
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);
}

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const WORD = "inky";

/** Listens for the Konami code, or "inky" typed anywhere outside a field. */
function useSecret(onUnlock: () => void) {
  const cb = useRef(onUnlock);
  useEffect(() => {
    cb.current = onUnlock;
  });
  useEffect(() => {
    let keys: string[] = [];
    function onKey(e: KeyboardEvent) {
      const t = e.target as Element | null;
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      keys = [...keys, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-KONAMI.length);
      const konami = KONAMI.every((k, i) => keys[i] === k);
      const word = keys.slice(-WORD.length).join("") === WORD;
      if (konami || word) {
        keys = [];
        cb.current();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

type Drop = { x: number; y: number; vy: number; r: number; wob: number; color: number; landed: number };

/** A few seconds of ink drops raining down and splatting on the bottom edge. */
function InkRain({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const cs = getComputedStyle(document.documentElement);
    const colors = [cs.getPropertyValue("--fg").trim() || "#ebe5d9", cs.getPropertyValue("--accent").trim() || "#ff5b23"];

    const drops: Drop[] = [];
    const DURATION = 4.2;
    let spawned = 0;
    let t = 0;
    let last = performance.now();
    let raf = 0;

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      // Spawn heavily at first, then taper off.
      const target = t < DURATION - 1.2 ? Math.floor(t * 70) : spawned;
      while (spawned < target) {
        drops.push({ x: Math.random() * w, y: -20 - Math.random() * 80, vy: 200 + Math.random() * 300, r: 3 + Math.random() * 5, wob: Math.random() * 10, color: Math.random() < 0.22 ? 1 : 0, landed: -1 });
        spawned++;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const fade = t > DURATION - 0.6 ? Math.max(0, (DURATION - t) / 0.6) : 1;

      for (const d of drops) {
        ctx.fillStyle = colors[d.color];
        if (d.landed < 0) {
          d.vy += 900 * dt;
          d.y += d.vy * dt;
          d.x += Math.sin(t * 3 + d.wob) * 12 * dt;
          if (d.y >= h - d.r) {
            d.y = h - d.r;
            d.landed = t;
          }
          // Teardrop, point up.
          ctx.globalAlpha = 0.9 * fade;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y - d.r * 3);
          ctx.quadraticCurveTo(d.x + d.r * 1.1, d.y - d.r * 0.6, d.x + d.r, d.y);
          ctx.arc(d.x, d.y, d.r, 0, Math.PI);
          ctx.quadraticCurveTo(d.x - d.r * 1.1, d.y - d.r * 0.6, d.x, d.y - d.r * 3);
          ctx.fill();
        } else {
          // Splat: spreads flat along the bottom edge.
          const k = Math.min(1, (t - d.landed) / 0.15);
          ctx.globalAlpha = 0.85 * fade;
          ctx.beginPath();
          ctx.ellipse(d.x, h - 1, d.r * (1 + 1.6 * k), d.r * (1 - 0.5 * k), 0, Math.PI, 0);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (t < DURATION) raf = requestAnimationFrame(frame);
      else onDone();
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[85] h-screen w-screen" />;
}

export default function Effects() {
  const [raining, setRaining] = useState(false);
  const stopRain = useCallback(() => setRaining(false), []);
  useClickInk();
  useSecret(() => {
    if (!prefersReducedMotion()) setRaining(true);
  });

  // A note for anyone poking around in devtools.
  useEffect(() => {
    console.log(
      "%cHey, you're reading the source.%c\nHand-built by Kushagra. Try ↑ ↑ ↓ ↓ ← → ← → B A on the page, or just type “inky”.",
      "font: italic 20px Georgia, serif; color: #ff5b23",
      "font: 12px ui-monospace, monospace; color: inherit"
    );
  }, []);

  return (
    <>
      <ScrollProgress />
      {raining && <InkRain onDone={stopRain} />}
      <AnimatePresence>
        {raining && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            className="pointer-events-none fixed left-1/2 top-1/2 z-[86] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-line bg-bg-soft/90 px-6 py-3 font-serif text-2xl italic text-fg backdrop-blur"
          >
            Ink rain unlocked<span className="text-accent">.</span>
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}
