"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { motion } from "framer-motion";

type Theme = "dark" | "light";

type ViewTransition = { finished: Promise<void> };
type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => ViewTransition;
};

const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export default function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const transitioning = useRef(false);

  function toggleTheme(e: React.MouseEvent<HTMLButtonElement>) {
    if (transitioning.current) return;

    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--wipe-x", `${x}px`);
    root.style.setProperty("--wipe-y", `${y}px`);
    root.style.setProperty("--wipe-r", `${maxRadius}px`);

    function apply() {
      if (next === "light") {
        root.setAttribute("data-theme", "light");
      } else {
        root.removeAttribute("data-theme");
      }
      // The server renders an inline bg/color matching the theme cookie at
      // request time, for a flash-free first paint. That's now stale, so
      // clear it and let the CSS variables (updated via data-theme) drive
      // the color from here on.
      root.style.removeProperty("background-color");
      document.body.style.removeProperty("background-color");
      document.body.style.removeProperty("color");
      document.cookie = `theme=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax`;
      // Keep the mobile browser toolbar in step with the page.
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", next === "light" ? "#efe9dd" : "#0f0e0c");
      flushSync(() => setTheme(next));
    }

    const doc = document as ViewTransitionDocument;
    const canAnimate =
      typeof doc.startViewTransition === "function" &&
      doc.visibilityState === "visible" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (canAnimate) {
      transitioning.current = true;
      try {
        const transition = doc.startViewTransition(apply);
        transition.finished
          .catch(() => {})
          .finally(() => {
            transitioning.current = false;
          });
      } catch {
        transitioning.current = false;
        apply();
      }
    } else {
      apply();
    }
  }

  return (
    <button
      type="button"
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
      className="group flex items-center gap-2 text-sm"
    >
      <span className="relative block h-4 w-4 overflow-hidden rounded-full border border-current">
        <motion.span
          className="absolute inset-y-0 left-1/2 w-1/2 bg-current"
          initial={false}
          animate={{ rotate: theme === "dark" ? 0 : 180 }}
          style={{ originX: 0 }}
          transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
        />
      </span>
      <span className="hidden lg:inline">{theme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}
