"use client";

import { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";

/*
 * Hand-drawn margin doodles around the hero title. Each one inks itself in
 * after the preloader lifts, then floats gently and drifts against the
 * pointer by its own depth, so they read as sitting at different distances.
 */

const DRAW = [0.65, 0, 0.35, 1] as const;

function Doodle({
  mx,
  my,
  depth,
  float = 8,
  floatDuration = 5,
  className,
  children,
}: {
  mx: MotionValue<number>;
  my: MotionValue<number>;
  depth: number;
  float?: number;
  floatDuration?: number;
  className: string;
  children: React.ReactNode;
}) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  return (
    <motion.div aria-hidden style={{ x, y }} className={`pointer-events-none absolute ${className}`}>
      <motion.div animate={{ y: [0, -float, 0] }} transition={{ duration: floatDuration, repeat: Infinity, ease: "easeInOut" }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

/** A stroke that draws itself in once `on` flips true. */
function Ink({ d, on, delay = 0, duration = 1.1, width = 1.8, color = "var(--fg)" }: { d: string; on: boolean; delay?: number; duration?: number; width?: number; color?: string }) {
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
      transition={{ pathLength: { duration, delay, ease: DRAW }, opacity: { duration: 0.01, delay } }}
    />
  );
}

export default function HeroDoodles({ on }: { on: boolean }) {
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 60, damping: 18 });
  const my = useSpring(py, { stiffness: 60, damping: 18 });

  useEffect(() => {
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      px.set((e.clientX / window.innerWidth) * 2 - 1);
      py.set((e.clientY / window.innerHeight) * 2 - 1);
    }
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [px, py]);

  return (
    <div className="pointer-events-none absolute inset-0 z-[1]">
      {/* Star, top right of the first line */}
      <Doodle mx={mx} my={my} depth={-22} float={10} floatDuration={6} className="right-[6%] top-[24%] w-14 sm:right-[9%] sm:top-[27%] sm:w-20">
        <motion.svg viewBox="0 0 60 60" className="w-full overflow-visible" animate={{ rotate: [0, 12, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}>
          <Ink on={on} delay={0.3} duration={1.2} width={2.2} color="var(--accent)" d="M30 4 L36 22 L56 23 L40 35 L46 55 L30 43 L13 55 L19 35 L4 23 L24 22 Z" />
        </motion.svg>
      </Doodle>

      {/* Little sparkle cluster */}
      <Doodle mx={mx} my={my} depth={14} float={6} floatDuration={4} className="right-[28%] top-[19%] hidden w-10 sm:block">
        <svg viewBox="0 0 40 40" className="w-full overflow-visible">
          <Ink on={on} delay={0.9} duration={0.5} d="M14 4 V24 M4 14 H24" />
          <Ink on={on} delay={1.1} duration={0.4} d="M31 24 V36 M25 30 H37" width={1.5} />
        </svg>
      </Doodle>

      {/* Curly arrow pointing at the name, with a handwritten note */}
      <Doodle mx={mx} my={my} depth={10} float={5} floatDuration={5.5} className="right-[4%] top-[47%] hidden w-[17rem] md:block lg:right-[15%]">
        <motion.p
          className="ml-24 font-serif text-2xl italic text-fg"
          initial={{ opacity: 0, rotate: -6, y: 8 }}
          animate={on ? { opacity: 1, rotate: -6, y: 0 } : { opacity: 0, rotate: -6, y: 8 }}
          transition={{ duration: 0.7, delay: 1.9 }}
        >
          that&apos;s me<span className="text-accent">!</span>
        </motion.p>
        <svg viewBox="0 0 200 90" className="-mt-1 w-[12rem] overflow-visible">
          <Ink on={on} delay={1.2} duration={1} d="M150 8 C 160 40, 120 62, 92 46 C 70 34, 92 14, 104 34 C 116 54, 70 82, 14 70" />
          <Ink on={on} delay={2.1} duration={0.3} d="M30 58 L12 70 L32 80" />
        </svg>
      </Doodle>

      {/* Spring squiggle, bottom left above the intro paragraph */}
      <Doodle mx={mx} my={my} depth={-12} float={7} floatDuration={7} className="left-[60%] top-[76%] hidden w-28 sm:block">
        <svg viewBox="0 0 120 30" className="w-full overflow-visible">
          <Ink on={on} delay={1.5} duration={1.3} width={1.6} color="var(--muted)" d="M4 18 C 12 2, 22 2, 22 14 C 22 26, 10 26, 16 14 C 22 2, 36 2, 38 14 C 40 26, 26 26, 32 14 C 38 2, 52 2, 54 14 C 56 26, 42 26, 48 14 C 54 2, 68 2, 70 14 C 72 26, 58 26, 64 14 C 70 4, 90 6, 116 16" />
        </svg>
      </Doodle>

      {/* Code brackets, top left under the info row */}
      <Doodle mx={mx} my={my} depth={18} float={6} floatDuration={6.5} className="left-[48%] top-[18%] hidden w-16 lg:block">
        <svg viewBox="0 0 70 40" className="w-full overflow-visible">
          <Ink on={on} delay={0.6} duration={0.5} d="M18 6 L4 20 L18 34" />
          <Ink on={on} delay={0.8} duration={0.5} d="M40 4 L30 36" color="var(--accent)" />
          <Ink on={on} delay={1} duration={0.5} d="M52 6 L66 20 L52 34" />
        </svg>
      </Doodle>
    </div>
  );
}
