"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useSectionTransition } from "./PageTransition";
import { socials } from "@/data/content";
import { EASE_IN_OUT, EASE_OUT } from "@/lib/intro";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "#about", label: "About" },
  { href: "#work", label: "Work" },
  { href: "#journey", label: "Journey" },
  { href: "#play", label: "Play" },
  { href: "#contact", label: "Contact" },
];

function RollingLink({ label, active }: { label: string; active: boolean }) {
  // The label rolls up to reveal an italic copy of itself on hover. The mask
  // has extra room below the line (cancelled by the negative margin) so
  // descenders like the y in "Journey" aren't cut off, and both copies travel
  // 150% so their descenders clear that room too.
  return (
    <span className="relative -mb-[0.3em] block overflow-hidden pb-[0.3em]">
      <span className="block transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-[150%]">
        {label}
      </span>
      <span className="absolute inset-x-0 top-0 block translate-y-[150%] font-serif text-[1.1em] italic leading-none transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-y-0">
        {label}
      </span>
      {active && <motion.span layoutId="nav-dot" className="absolute -left-3 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-current" />}
    </span>
  );
}

export default function Nav({ initialTheme }: { initialTheme: "light" | "dark" }) {
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const navigate = useSectionTransition();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    // Tuck the bar away while scrolling down; bring it back on the way up.
    // Nav-triggered jumps don't count, or the bar would vanish right after a click.
    const jumping = performance.now() < (window.__navJumpUntil ?? 0);
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(!jumping && y > 200 && y > prev);

    // Active section = whichever one spans the middle of the screen. Looked
    // up fresh each time, since some sections swap their element after mount.
    const mid = window.innerHeight / 2;
    let active: string | null = null;
    for (const l of links) {
      const r = document.querySelector(l.href)?.getBoundingClientRect();
      if (r && r.top <= mid && r.bottom >= mid) active = l.href;
    }
    setActiveHref(active);
  });

  useEffect(() => {
    if (!menuOpen) return;
    window.__lenis?.stop();
    // The menu is mobile-only: if the window grows past the breakpoint it
    // disappears, which would otherwise leave scrolling locked.
    const wide = window.matchMedia("(min-width: 640px)");
    const close = () => setMenuOpen(false);
    const onWide = () => wide.matches && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    wide.addEventListener("change", onWide);
    window.addEventListener("keydown", onKey);
    return () => {
      wide.removeEventListener("change", onWide);
      window.removeEventListener("keydown", onKey);
      window.__lenis?.start();
    };
  }, [menuOpen]);

  function go(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    e.preventDefault();
    setMenuOpen(false);
    navigate(href);
  }

  return (
    <>
      <motion.nav
        animate={{ y: hidden && !menuOpen ? "-110%" : "0%" }}
        transition={{ duration: 0.5, ease: EASE_IN_OUT }}
        className="fixed top-0 z-50 grid w-full grid-cols-2 items-center px-5 py-5 text-sm text-white mix-blend-difference sm:grid-cols-4 sm:px-10"
      >
        <a href="#" onClick={(e) => go(e, "body")} className="w-fit">
          Kushagra Aggarwal
        </a>

        <div className="hidden gap-6 sm:col-span-2 sm:flex sm:justify-center">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={(e) => go(e, l.href)} className="group">
              <RollingLink label={l.label} active={activeHref === l.href} />
            </a>
          ))}
        </div>

        <div className="flex items-center justify-end gap-6">
          <a href="/resume.pdf" download className="group hidden sm:block">
            <RollingLink label="Résumé" active={false} />
          </a>
          <ThemeToggle initialTheme={initialTheme} />
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="sm:hidden"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.7, ease: EASE_IN_OUT }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-fg px-5 pb-8 pt-24 text-bg sm:hidden"
          >
            <ul>
              {links.map((l, i) => (
                <li key={l.href} className="overflow-hidden border-b border-bg/15">
                  <motion.a
                    href={l.href}
                    onClick={(e) => go(e, l.href)}
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    transition={{ delay: 0.25 + 0.07 * i, duration: 0.8, ease: EASE_OUT }}
                    className="flex items-baseline justify-between py-3 font-serif text-5xl"
                  >
                    {l.label}
                    <span className="font-mono text-xs text-bg/50">0{i + 1}</span>
                  </motion.a>
                </li>
              ))}
            </ul>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col gap-2 text-base"
            >
              <a href="/resume.pdf" download>
                Download résumé ↓
              </a>
              <a href={socials.buyMeACoffee} target="_blank" rel="noreferrer">
                Buy me a coffee ↗
              </a>
              <a href={socials.github} target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
