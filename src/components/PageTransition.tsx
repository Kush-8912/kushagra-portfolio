"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_IN_OUT, prefersReducedMotion } from "@/lib/intro";

const TransitionContext = createContext<(href: string) => void>(() => {});

export function useSectionTransition() {
  return useContext(TransitionContext);
}

const NAV_BAR = 72; // height of the fixed nav, in px
const BREATHING_ROOM = 24;

const absTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;

/**
 * Where to scroll for a section. Normally its top. If the section marks its
 * main content with [data-nav-fit] (the game board, the contact letter) and
 * that content would run past the bottom of the screen, scroll just far
 * enough to show all of it, as long as the section's heading still clears
 * the nav. If it can't (a very short screen), land at the top as usual
 * rather than leave the heading half-hidden under the nav.
 */
function landingFor(target: HTMLElement) {
  const top = absTop(target);
  const fit = target.querySelector<HTMLElement>("[data-nav-fit]");
  if (!fit) return top;
  const needed = fit.getBoundingClientRect().bottom + window.scrollY + BREATHING_ROOM - window.innerHeight;
  if (needed <= top) return top;
  const heading = target.querySelector("h2");
  const limit = (heading ? absTop(heading) : absTop(fit)) - NAV_BAR;
  return needed <= limit ? needed : top;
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
      // force: the mobile menu may still have Lenis stopped at this point.
      window.__lenis?.scrollTo(landingFor(target), { immediate: true, force: true });
      return;
    }

    busy.current = true;
    setTitle(target.dataset.title ?? "Index");
    window.setTimeout(() => {
      window.__lenis?.scrollTo(landingFor(target), { immediate: true, force: true });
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
            {/* The mask has room above and below the line (cancelled out by the
                negative margin) so tall italic capitals and descenders, like
                the J and y of "Journey", aren't trimmed. The title travels
                far enough to clear that extra room on the way in and out. */}
            <div className="-my-[0.25em] overflow-hidden py-[0.25em]">
              <motion.p
                initial={{ y: "150%" }}
                animate={{ y: "0%" }}
                exit={{ y: "-150%" }}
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
