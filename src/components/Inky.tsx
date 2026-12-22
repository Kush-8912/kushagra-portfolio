"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring } from "framer-motion";
import { EASE_OUT, prefersReducedMotion } from "@/lib/intro";

const LINES = [
  "Hi! I'm Inky.",
  "I'm 90% ink, 10% bugs.",
  "Kushagra drew me in SVG. Be nice.",
  "Psst. There's a game further down.",
  "Try the theme toggle. I like the dark.",
  "Click the projects. I'll wait here.",
  "No, I can't double-sell a seat either.",
];

// Eye centres in the SVG's own units.
const EYES = [
  { x: 47, y: 80 },
  { x: 73, y: 80 },
];
const PUPIL_TRAVEL = 4;

/**
 * A little ink-drop who lives in the About column. Its eyes follow the
 * pointer, it blinks now and then, and clicking it gets a hop and a line.
 */
export default function Inky({
  className = "",
  lines = LINES,
  greet = false,
  bubble = "auto",
}: {
  className?: string;
  lines?: string[];
  /** Say the first line on its own once this turns true. */
  greet?: boolean;
  /** Which way the speech bubble opens. "auto" = right on desktop, left on phones. */
  bubble?: "auto" | "right";
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 260, damping: 22 });
  const sy = useSpring(py, { stiffness: 260, damping: 22 });
  const body = useAnimationControls();
  const [blink, setBlink] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  const [waving, setWaving] = useState(false);
  const count = useRef(0);
  const hideTimer = useRef<number>(0);

  // Pupils look toward the pointer.
  useEffect(() => {
    function look(e: PointerEvent) {
      const svg = svgRef.current;
      if (!svg) return;
      const r = svg.getBoundingClientRect();
      const cx = r.left + (r.width * 60) / 120;
      const cy = r.top + (r.height * 80) / 140;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 220);
      px.set((dx / d) * PUPIL_TRAVEL * k);
      py.set((dy / d) * PUPIL_TRAVEL * k);
    }
    window.addEventListener("pointermove", look);
    return () => window.removeEventListener("pointermove", look);
  }, [px, py]);

  // Blink at random, sometimes twice.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let t = 0;
    const schedule = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        if (Math.random() < 0.25) {
          window.setTimeout(() => setBlink(true), 260);
          window.setTimeout(() => setBlink(false), 390);
        }
        schedule();
      }, 2200 + Math.random() * 3200);
    };
    schedule();
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  function poke() {
    const next = count.current % lines.length;
    count.current += 1;
    setLine(next);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setLine(null), 3200);
    if (!prefersReducedMotion()) {
      body.start({
        y: [0, -22, 0, -6, 0],
        scaleY: [1, 1.08, 0.86, 1.03, 1],
        scaleX: [1, 0.94, 1.12, 0.98, 1],
        transition: { duration: 0.75, ease: "easeOut" },
      });
    }
  }

  const sayHello = useEffectEvent(() => poke());
  useEffect(() => {
    if (!greet) return;
    const t = window.setTimeout(sayHello, 700);
    return () => window.clearTimeout(t);
  }, [greet]);

  return (
    <div className={`relative select-none ${className}`}>
      <AnimatePresence>
        {line !== null && (
          <motion.p
            key={line}
            role="status"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className={`absolute bottom-[calc(100%+0.25rem)] w-max max-w-[13rem] rounded-2xl ${
              bubble === "right"
                ? "left-0 origin-bottom-left rounded-bl-sm"
                : "right-0 origin-bottom-right rounded-br-sm sm:left-0 sm:right-auto sm:origin-bottom-left sm:rounded-br-2xl sm:rounded-bl-sm"
            } border border-line bg-bg-soft px-3.5 py-2 font-serif text-[1.05rem] italic leading-snug text-fg`}
          >
            {lines[line]}
          </motion.p>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={poke}
        onPointerEnter={() => setWaving(true)}
        onPointerLeave={() => setWaving(false)}
        aria-label="Inky, the ink-drop mascot. Click to say hi."
        className="block w-24 sm:w-28"
      >
        <motion.svg
          ref={svgRef}
          viewBox="0 0 120 140"
          className="block w-full overflow-visible"
          animate={body}
          style={{ originX: 0.5, originY: 1 }}
        >
          <defs>
            {/* Wobbles the outlines so it looks drawn rather than plotted. */}
            <filter id="inky-rough" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" />
            </filter>
          </defs>

          {/* Ground shadow */}
          <motion.ellipse
            cx="60"
            cy="134"
            rx="30"
            ry="4"
            fill="var(--fg)"
            opacity="0.12"
            animate={{ rx: [30, 27, 30] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />

          <motion.g
            filter="url(#inky-rough)"
            animate={{ scaleY: [1, 1.025, 1], scaleX: [1, 0.985, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "60px", originY: "128px" }}
          >
            {/* Feet */}
            <ellipse cx="47" cy="128" rx="8" ry="4" fill="var(--fg)" />
            <ellipse cx="73" cy="128" rx="8" ry="4" fill="var(--fg)" />

            {/* Left arm, resting */}
            <path d="M26 92 Q12 98 10 86" fill="none" stroke="var(--fg)" strokeWidth="4" strokeLinecap="round" />

            {/* Right arm, waves on hover */}
            <motion.path
              d="M94 92 Q108 88 111 74"
              fill="none"
              stroke="var(--fg)"
              strokeWidth="4"
              strokeLinecap="round"
              style={{ originX: "94px", originY: "92px" }}
              animate={waving ? { rotate: [0, -28, 6, -28, 0] } : { rotate: 0 }}
              transition={waving ? { duration: 1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
            />

            {/* The drop */}
            <path d="M60 6 C 58 20, 22 56, 22 88 A 38 38 0 0 0 98 88 C 98 56, 62 20, 60 6 Z" fill="var(--fg)" />
            {/* Shine */}
            <path d="M40 62 Q36 72 37 82" fill="none" stroke="var(--bg)" strokeOpacity="0.35" strokeWidth="3.5" strokeLinecap="round" />

            {/* Cheeks */}
            <circle cx="37" cy="96" r="4.5" fill="var(--accent)" opacity="0.7" />
            <circle cx="83" cy="96" r="4.5" fill="var(--accent)" opacity="0.7" />

            {/* Mouth: a grin, wider while it's talking */}
            <motion.path
              fill="none"
              stroke="var(--bg)"
              strokeWidth="3"
              strokeLinecap="round"
              initial={false}
              animate={{ d: line !== null ? "M50 100 Q60 112 70 100" : "M52 101 Q60 108 68 101" }}
              transition={{ duration: 0.25 }}
            />
          </motion.g>

          {/* Eyes sit outside the rough filter so they stay crisp. */}
          {EYES.map((e) => (
            <g key={e.x}>
              <motion.ellipse
                cx={e.x}
                cy={e.y}
                rx="9"
                ry="10"
                fill="var(--bg)"
                animate={{ scaleY: blink ? 0.1 : 1 }}
                transition={{ duration: 0.08 }}
                style={{ originX: `${e.x}px`, originY: `${e.y}px` }}
              />
              <motion.circle
                cx={e.x}
                cy={e.y}
                r="4.2"
                fill="var(--fg)"
                style={{ x: sx, y: sy }}
                animate={{ opacity: blink ? 0 : 1 }}
                transition={{ duration: 0.05 }}
              />
            </g>
          ))}
        </motion.svg>
      </button>
    </div>
  );
}
