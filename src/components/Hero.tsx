"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { EASE_OUT, onIntroDone, prefersReducedMotion } from "@/lib/intro";

const LiquidTitle = dynamic(() => import("./LiquidTitle"), { ssr: false });

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [liquid, setLiquid] = useState(false);
  const [useWebGL, setUseWebGL] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const off = onIntroDone(() => setIntroDone(true));
    const t = window.setTimeout(() => setUseWebGL(!prefersReducedMotion()), 0);
    return () => {
      off();
      window.clearTimeout(t);
    };
  }, []);

  const handleReady = useCallback(() => setLiquid(true), []);
  // If the GPU drops the context (common when a phone backgrounds the tab), fall back to plain text.
  const handleLost = useCallback(() => {
    setLiquid(false);
    setUseWebGL(false);
  }, []);

  const fade = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
    transition: { duration: 0.9, delay, ease: EASE_OUT },
  });

  return (
    <section
      id="home"
      ref={sectionRef}
      data-title="Index"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-20 sm:px-10 sm:pt-24"
    >
      {useWebGL && <LiquidTitle container={sectionRef} title={titleRef} onReady={handleReady} onLost={handleLost} />}

      <motion.div {...fade(0.5)} className="relative z-10 grid grid-cols-2 gap-6 text-xs text-muted sm:grid-cols-4 sm:text-sm">
        <p>
          <span className="text-fg">Developer</span>, student,
          <br />
          habitual builder
        </p>
        <p className="hidden sm:block">
          CS &amp; AI, Scaler School
          <br />
          of Technology, Bengaluru
        </p>
        <p className="hidden sm:block">
          BSc Computer Science,
          <br />
          BITS Pilani
        </p>
        <p className="text-right">
          Originally from
          <br />
          <span className="text-fg">Delhi</span>, India
        </p>
      </motion.div>

      {/*
        The real heading. Once the WebGL version is running it goes invisible
        but keeps its place, so the canvas (which copies its exact layout)
        and screen readers still have it.
      */}
      <h1
        ref={titleRef}
        className="relative z-0 -ml-[0.04em] select-none font-serif text-[clamp(3rem,16vw,8rem)] leading-[0.8] tracking-[-0.035em] transition-opacity duration-300 sm:text-[clamp(3.5rem,10.5vw,10.5rem)]"
        style={{ opacity: liquid ? 0 : 1 }}
      >
        <span className="block overflow-hidden pb-[0.06em]">
          <span
            data-run="fg"
            className="inline-block"
            style={useWebGL ? undefined : { animation: "rise 1.1s cubic-bezier(0.16,1,0.3,1) both" }}
          >
            Kushagra
          </span>
        </span>
        <span className="block overflow-hidden pb-[0.08em] pl-[0.55em] sm:pl-[1.5em]">
          <span
            className="inline-block"
            style={useWebGL ? undefined : { animation: "rise 1.1s 0.1s cubic-bezier(0.16,1,0.3,1) both" }}
          >
            <span data-run="fg" className="italic">
              Aggarwal
            </span>
            <span data-run="accent" className="text-accent">
              .
            </span>
          </span>
        </span>
      </h1>

      <div className="relative z-10 grid grid-cols-1 items-end gap-8 sm:grid-cols-4">
        <motion.p {...fade(0.65)} className="max-w-sm text-sm leading-relaxed text-fg/80 sm:col-span-2 sm:text-[0.95rem]">
          20, from Delhi. I build software where the hard part is invisible: seats that can&apos;t be
          double-sold, gestures that become sentences, tools that remember what you read.
        </motion.p>
        <motion.div {...fade(0.8)} className="hidden text-sm text-muted sm:block [@media(hover:none)]:invisible">
          Move your cursor
          <br />
          across the name
        </motion.div>
        <motion.div {...fade(0.9)} className="flex items-center justify-between gap-3 text-sm text-muted sm:justify-end">
          <span>Scroll</span>
          <span className="relative block h-10 w-px overflow-hidden bg-line">
            <motion.span
              className="absolute inset-x-0 top-0 h-1/2 bg-fg"
              animate={{ y: ["-100%", "200%"] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
            />
          </span>
        </motion.div>
      </div>
    </section>
  );
}
