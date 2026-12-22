"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { EASE_OUT } from "@/lib/intro";

/**
 * Words rise out of their own masks, one after another. Wrap a word in
 * *asterisks* to set it in italic.
 */
export function SplitReveal({
  text,
  className = "",
  delay = 0,
  stagger = 0.06,
  as: Tag = "h2",
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: "h2" | "h3" | "p";
}) {
  const MotionTag = motion[Tag];
  const words = text.split(" ");
  return (
    <MotionTag
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
      aria-label={text.replaceAll("*", "")}
    >
      {words.map((raw, i) => {
        const italic = raw.startsWith("*");
        const word = raw.replaceAll("*", "");
        const masked = (
          <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span
              className={`inline-block ${italic ? "italic" : ""}`}
              variants={{ hidden: { y: "110%", rotate: 4 }, shown: { y: "0%", rotate: 0 } }}
              transition={{ duration: 1, ease: EASE_OUT }}
            >
              {word}
              {i < words.length - 1 ? " " : ""}
            </motion.span>
          </span>
        );
        if (!italic) return masked;
        // Italic words get a hand-drawn accent squiggle that inks itself in
        // once the word has risen. It sits outside the mask so it isn't clipped.
        return (
          <span key={i} aria-hidden className="relative inline-block align-bottom">
            {masked}
            <svg
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-[0.06em] left-0 h-[0.22em] w-[calc(100%-0.25em)] overflow-visible text-accent"
            >
              <motion.path
                d="M2 7 C 14 3, 24 10, 38 6 S 62 2, 76 7 S 92 9, 98 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                variants={{ hidden: { pathLength: 0, opacity: 0 }, shown: { pathLength: 1, opacity: 1 } }}
                transition={{ pathLength: { duration: 0.9, delay: 0.75, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.01, delay: 0.75 } }}
              />
            </svg>
          </span>
        );
      })}
    </MotionTag>
  );
}

/** Small "(02) Work" style section marker. */
export function SectionLabel({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <motion.p
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8 }}
      className="flex items-baseline gap-3 text-sm text-muted"
    >
      <span className="relative font-mono text-xs">
        ({index})
        {/* A quick pen loop drawn around the number */}
        <svg aria-hidden viewBox="0 0 100 44" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-2.5 -inset-y-2 h-[calc(100%+1rem)] w-[calc(100%+1.25rem)] overflow-visible">
          <motion.path
            d="M62 6 C 40 1, 8 6, 5 22 C 2 38, 46 42, 74 38 C 98 34, 100 14, 82 7 C 70 3, 52 4, 40 6"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ pathLength: { duration: 0.9, delay: 0.35, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.01, delay: 0.35 } }}
          />
        </svg>
      </span>
      <span>{children}</span>
    </motion.p>
  );
}

/** Pulls its child toward the cursor while hovered. */
export function Magnetic({ children, strength = 0.35, className = "" }: { children: React.ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 14, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 200, damping: 14, mass: 0.4 });

  function move(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const r = ref.current!.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  }
  function reset() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div ref={ref} onPointerMove={move} onPointerLeave={reset} style={{ x: sx, y: sy }} className={`inline-block ${className}`}>
      {children}
    </motion.div>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#%&*+=?/<>";

/**
 * Text that briefly scrambles into random glyphs and resolves left to right
 * each time `trigger` changes.
 */
export function ScrambleText({ text, trigger }: { text: string; trigger: number }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (trigger === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const total = 14;
    const id = window.setInterval(() => {
      frame += 1;
      const solved = Math.floor((frame / total) * text.length);
      setShown(
        text
          .split("")
          .map((ch, i) => (ch === " " || i < solved ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join("")
      );
      if (frame >= total) {
        window.clearInterval(id);
        setShown(text);
      }
    }, 32);
    return () => window.clearInterval(id);
  }, [trigger, text]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{shown}</span>
    </>
  );
}
