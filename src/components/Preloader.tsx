"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_IN_OUT, markIntroDone, prefersReducedMotion } from "@/lib/intro";

const DURATION = 1600;

export default function Preloader() {
  const [count, setCount] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion()) {
      const t = window.setTimeout(() => {
        setVisible(false);
        markIntroDone();
      }, 0);
      return () => window.clearTimeout(t);
    }

    const start = performance.now();
    let raf = 0;
    let lift = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      // Stalls a little near the end, like a real load does.
      const eased = p < 0.7 ? (p / 0.7) * 0.82 : 0.82 + (1 - Math.pow(1 - (p - 0.7) / 0.3, 3)) * 0.18;
      setCount(Math.round(eased * 100));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        lift = window.setTimeout(() => setVisible(false), 180);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(lift);
    };
  }, []);

  return (
    <AnimatePresence onExitComplete={markIntroDone}>
      {visible && (
        <motion.div
          key="preloader"
          aria-hidden
          exit={{ y: "-100%", borderBottomLeftRadius: "50% 12vh", borderBottomRightRadius: "50% 12vh" }}
          transition={{ duration: 0.9, ease: EASE_IN_OUT }}
          className="preloader-failsafe fixed inset-0 z-[95] flex flex-col justify-between bg-fg px-5 py-6 text-bg sm:px-10"
        >
          <div className="flex justify-between text-sm">
            <span>Kushagra Aggarwal</span>
            <span className="text-bg/60">Portfolio, {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-end justify-between gap-6">
            <p className="max-w-[16rem] text-sm leading-snug text-bg/60">
              Developer and student in Bengaluru. Loading the good parts.
            </p>
            <div className="overflow-hidden">
              <motion.span
                exit={{ y: "-40%", opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE_IN_OUT }}
                className="block font-serif text-[22vw] leading-[0.78] tabular-nums tracking-tight sm:text-[10vw]"
              >
                {count.toString().padStart(2, "0")}
              </motion.span>
            </div>
          </div>

          <motion.div
            className="absolute bottom-0 left-0 h-[3px] origin-left bg-accent"
            style={{ width: "100%", scaleX: count / 100 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
