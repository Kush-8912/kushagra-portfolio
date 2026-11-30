"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

// A small inverting dot. Grows over links; shows a word over anything with
// data-cursor="Word".
export default function Cursor() {
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<"idle" | "link" | "label">("idle");
  const [label, setLabel] = useState("");
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { damping: 28, stiffness: 420, mass: 0.35 });
  const sy = useSpring(y, { damping: 28, stiffness: 420, mass: 0.35 });

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    function move(e: PointerEvent) {
      setVisible(true);
      x.set(e.clientX);
      y.set(e.clientY);
    }
    function over(e: Event) {
      const target = e.target as HTMLElement;
      const labelled = target.closest<HTMLElement>("[data-cursor]");
      if (labelled) {
        setMode("label");
        setLabel(labelled.dataset.cursor ?? "");
        return;
      }
      setMode(target.closest("a, button, label, [data-cursor-hover]") ? "link" : "idle");
    }
    function leave() {
      setVisible(false);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    // Labels can change on click (Open -> Close), so re-read after React updates.
    const afterClick = (e: Event) => requestAnimationFrame(() => over(e));
    window.addEventListener("click", afterClick);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("click", afterClick);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [x, y]);

  const size = mode === "label" ? 88 : mode === "link" ? 44 : 12;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] flex items-center justify-center rounded-full bg-white mix-blend-difference"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: size, height: size, opacity: visible ? 1 : 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
    >
      <motion.span
        animate={{ opacity: mode === "label" ? 1 : 0, scale: mode === "label" ? 1 : 0.6 }}
        className="font-serif text-lg italic text-black"
      >
        {label}
      </motion.span>
    </motion.div>
  );
}
