"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_IN_OUT, prefersReducedMotion } from "@/lib/intro";

const TransitionContext = createContext<(href: string) => void>(() => {});

export function useSectionTransition() {
  return useContext(TransitionContext);
}

// Nav clicks drop a curtain carrying the destination's name, jump while
// it's covered, then lift it off the top.
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const [title, setTitle] = useState<string | null>(null);
  const busy = useRef(false);

  const navigate = useCallback((href: string) => {
    const target = href === "body" ? document.body : document.querySelector<HTMLElement>(href);
    if (!target || busy.current) return;
    // Keep the nav on screen through the jump instead of reading it as a scroll down.
    window.__navJumpUntil = performance.now() + 1800;

    if (prefersReducedMotion()) {
      window.__lenis?.scrollTo(target, { immediate: true });
      return;
    }

    busy.current = true;
    setTitle(target.dataset.title ?? "Index");
    window.setTimeout(() => {
      window.__lenis?.scrollTo(target, { immediate: true, force: true });
    }, 650);
    window.setTimeout(() => setTitle(null), 950);
    window.setTimeout(() => {
      busy.current = false;
    }, 1700);
  }, []);

  return (
    <TransitionContext.Provider value={navigate}>
      {children}
      <AnimatePresence>
        {title !== null && (
          <motion.div
            key="curtain"
            aria-hidden
            initial={{ y: "100%", borderTopLeftRadius: "50% 14vh", borderTopRightRadius: "50% 14vh" }}
            animate={{ y: "0%", borderTopLeftRadius: "50% 0vh", borderTopRightRadius: "50% 0vh" }}
            exit={{ y: "-100%", borderBottomLeftRadius: "50% 14vh", borderBottomRightRadius: "50% 14vh" }}
            transition={{ duration: 0.65, ease: EASE_IN_OUT }}
            className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-fg text-bg"
          >
            <div className="overflow-hidden">
              <motion.p
                initial={{ y: "110%" }}
                animate={{ y: "0%" }}
                exit={{ y: "-110%" }}
                transition={{ duration: 0.5, delay: 0.2, ease: EASE_IN_OUT }}
                className="font-serif text-[13vw] italic leading-[0.95] sm:text-[6.5vw]"
              >
                {title}
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  );
}
