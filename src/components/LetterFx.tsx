"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { inkSplash } from "@/lib/fx";

/* Effects for the contact letter: the scattered heading, the pen-written
   signature, and the envelope send sequence. */

const noop = () => () => {};
/** False during server render and hydration, true once running in the browser. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

// Deterministic "random", so every visit scatters the letters the same way.
const seeded = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function ScatterChar({ ch, i, total, progress }: { ch: string; i: number; total: number; progress: MotionValue<number> }) {
  const start = (i / total) * 0.35;
  const end = start + 0.65;
  const range = [start, end];
  const x = useTransform(progress, range, [(seeded(i) * 2 - 1) * 320, 0]);
  const y = useTransform(progress, range, [(seeded(i + 31) * 2 - 1) * 200 - 40, 0]);
  const rotate = useTransform(progress, range, [(seeded(i + 57) * 2 - 1) * 120, 0]);
  const scale = useTransform(progress, range, [0.3 + seeded(i + 83) * 1.8, 1]);
  const opacity = useTransform(progress, [start, start + 0.25], [0, 1]);
  const blur = useTransform(progress, range, [10, 0]);
  const filter = useTransform(blur, (b) => `blur(${b}px)`);
  return (
    <motion.span aria-hidden className="inline-block will-change-transform" style={{ x, y, rotate, scale, opacity, filter }}>
      {ch === " " ? " " : ch}
    </motion.span>
  );
}

/**
 * A heading whose letters start scattered, spun and blurred across the
 * section and fly into place as it scrolls into view. Wrap a word in
 * *asterisks* to set it in italic with an accent squiggle.
 */
export function ScatterHeading({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  // The scattered styles are written slightly differently by the server and
  // the browser (e.g. 0 vs "0"), which React reports as a hydration
  // mismatch, so the server sends plain letters and the scatter starts once
  // the page is running. The heading sits far down the page, so the swap is
  // never seen.
  const hydrated = useHydrated();
  const reduce = useReducedMotion() || !hydrated;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 1.05", "start 0.45"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.4 });
  const squiggle = useTransform(progress, [0.85, 1], [0, 1]);
  const words = text.split(" ");
  const total = text.replaceAll("*", "").length;
  let n = 0;

  return (
    <h2 ref={ref} className={className} aria-label={text.replaceAll("*", "")}>
      {words.map((raw, w) => {
        const italic = raw.startsWith("*");
        const word = raw.replaceAll("*", "");
        const chars = Array.from(word + (w < words.length - 1 ? " " : ""));
        return (
          <span key={w} aria-hidden className={`relative inline-block whitespace-nowrap ${italic ? "italic" : ""}`}>
            {chars.map((ch) => {
              const i = n++;
              return reduce ? (
                <span key={i}>{ch === " " ? " " : ch}</span>
              ) : (
                <ScatterChar key={i} ch={ch} i={i} total={total} progress={progress} />
              );
            })}
            {italic && (
              <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.06em] left-0 h-[0.22em] w-[calc(100%-0.25em)] overflow-visible text-accent">
                <motion.path
                  d="M2 7 C 14 3, 24 10, 38 6 S 62 2, 76 7 S 92 9, 98 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  style={{ pathLength: reduce ? 1 : squiggle, opacity: reduce ? 1 : squiggle }}
                />
              </svg>
            )}
          </span>
        );
      })}
    </h2>
  );
}

const NIB = (
  <svg viewBox="0 0 24 40" className="h-full w-full" fill="none">
    <path d="M12 39 L4 20 Q4 8 12 1 Q20 8 20 20 Z" fill="var(--fg)" />
    <path d="M12 39 V22" stroke="var(--bg)" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="12" cy="20" r="2.2" fill="var(--bg)" />
  </svg>
);

/**
 * The signature, written out left to right by a fountain-pen nib each time
 * the name settles (a moment after the last keystroke).
 */
export function SignatureInk({ name }: { name: string }) {
  const reduce = useReducedMotion();
  const clean = name.trim();
  const [signed, setSigned] = useState(clean);
  useEffect(() => {
    // Wait for typing to settle before re-signing; clearing the name
    // un-signs a beat later so it doesn't flicker mid-backspace.
    const t = window.setTimeout(() => setSigned(clean), clean ? 550 : 250);
    return () => window.clearTimeout(t);
  }, [clean]);

  const text = signed || "you";
  const duration = Math.min(2.2, 0.35 + text.length * 0.09);
  const ease = [0.45, 0.05, 0.55, 0.95] as const;

  return (
    <span className="relative inline-block">
      {/* "wait": the old signature fades away completely before the next
          one (a new name, or the "you" placeholder) comes in. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text}
          className="relative block"
          initial={reduce ? { opacity: 0 } : signed ? { clipPath: "inset(-20% 100% -20% 0)", opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 6, filter: "blur(3px)" }}
          animate={{ clipPath: "inset(-20% -6% -20% 0)", opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.2 } } : { opacity: 0, y: -8, filter: "blur(5px)", transition: { duration: 0.45, ease: "easeOut" } }}
          transition={signed ? { duration, ease } : { duration: 0.5, ease: "easeOut" }}
        >
          <span className={`block text-[1.6em] italic ${signed ? "" : "text-muted/40"}`}>{text}</span>
          {signed && !reduce && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute -top-[0.9em] h-[1.5em] w-[0.9em] origin-bottom"
              initial={{ left: "0%", opacity: 1, rotate: 28 }}
              animate={{ left: "100%", opacity: [1, 1, 0], rotate: [28, 22, 30, 24, 28], y: [0, -3, 2, -2, 0] }}
              transition={{ duration, ease, opacity: { duration: duration + 0.35, times: [0, 0.85, 1] } }}
            >
              {NIB}
            </motion.span>
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export const ENVELOPE_SECONDS = 2.9;

/**
 * Plays when the letter is sent: a mini letter slides into an envelope, the
 * flap folds shut in 3D, a wax seal lands with an ink burst, and the
 * envelope lifts and flies off the top right.
 */
export function EnvelopeSend({ name }: { name: string }) {
  const sealRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const r = sealRef.current?.getBoundingClientRect();
      if (r) inkSplash(r.left + r.width / 2, r.top + r.height / 2);
    }, 2080);
    return () => window.clearTimeout(t);
  }, []);

  const T = ENVELOPE_SECONDS;
  return (
    // Anchored low in the letter, next to the signature and the send button,
    // because that's where the reader is looking when they hit send.
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center pb-[4%] [perspective:900px]">
      <motion.div
        className="relative aspect-[16/10] w-[min(78%,23rem)]"
        initial={{ y: 80, opacity: 0, scale: 0.9 }}
        animate={{
          y: [80, 0, 0, -30, -600],
          x: [0, 0, 0, -12, 520],
          opacity: [0, 1, 1, 1, 0],
          scale: [0.9, 1, 1, 1.05, 0.4],
          rotate: [0, 0, 0, -5, 22],
        }}
        transition={{ duration: T, times: [0, 0.155, 0.81, 0.85, 1], ease: ["easeOut", "linear", "easeOut", "easeIn"] }}
      >
        {/* Back of the envelope */}
        <div className="absolute inset-0 rounded-[3px] border border-line bg-bg-soft shadow-[0_30px_70px_-20px_rgba(0,0,0,0.65)]" />

        {/* The letter, sliding down into the envelope */}
        <motion.div
          className="absolute inset-x-[7%] top-[6%] h-[88%] rounded-[2px] bg-fg px-[8%] pt-[7%] text-bg"
          initial={{ y: "-118%" }}
          animate={{ y: "0%" }}
          transition={{ duration: 1.1, delay: 0.4, ease: [0.65, 0, 0.35, 1] }}
        >
          <p className="font-serif text-[0.95rem] leading-none">Hi Kushagra,</p>
          <div className="mt-3 space-y-2">
            {[92, 80, 86, 54].map((w, i) => (
              <div key={i} className="h-px bg-bg/30" style={{ width: `${w}%` }} />
            ))}
          </div>
          <p className="mt-3 font-serif text-sm italic">{name || "you"}</p>
        </motion.div>

        {/* Front pocket, in front of the letter */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path d="M0 38 L50 64 L100 38 L100 100 L0 100 Z" fill="var(--bg-soft)" stroke="var(--line)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
          <path d="M0 100 L50 60 L100 100" fill="none" stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* The flap: open (folded up behind) until the letter is in, then it folds shut on top */}
        <motion.div
          className="absolute inset-x-0 top-0 h-[62%] origin-top [transform-style:preserve-3d]"
          initial={{ rotateX: 180, zIndex: 0 }}
          animate={{ rotateX: 0, zIndex: 30 }}
          transition={{ rotateX: { duration: 0.45, delay: 1.55, ease: [0.5, 0, 0.3, 1.2] }, zIndex: { delay: 1.72, duration: 0 } }}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <path d="M0 0 L100 0 L50 100 Z" fill="var(--bg-soft)" stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
        </motion.div>

        {/* Wax seal */}
        <motion.div
          ref={sealRef}
          className="absolute left-1/2 top-[56%] z-40 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent font-serif text-2xl italic text-bg shadow-[0_4px_0_rgba(0,0,0,0.25)] sm:h-14 sm:w-14"
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: [0, 1.45, 0.92, 1], rotate: [-30, 8, -4, 0] }}
          transition={{ duration: 0.45, delay: 2.0, ease: "easeOut" }}
        >
          K
        </motion.div>
      </motion.div>
    </div>
  );
}
