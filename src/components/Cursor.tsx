"use client";

import { useEffect, useRef } from "react";
import { useFinePointer } from "@/lib/useFinePointer";

type Mode = "default" | "link" | "label" | "text" | "hidden";

/**
 * A precise dot that sits exactly on the pointer, plus a ring that trails
 * it. Over links the ring swells; over anything with data-cursor="Word" it
 * becomes an accent disc carrying that word; over text fields it gets out
 * of the way for the native caret.
 *
 * Everything runs through refs and CSS (no React re-renders per frame),
 * and it only exists on devices with a real mouse.
 */
export default function Cursor() {
  const enabled = useFinePointer();
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current!;
    const dot = dotRef.current!;
    const ring = ringRef.current!;
    const labelEl = labelRef.current!;
    const html = document.documentElement;
    html.classList.add("custom-cursor");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pos = { x: -100, y: -100 };
    const trail = { x: -100, y: -100 };
    let shown = false;
    let mode: Mode = "default";
    let last = performance.now();
    let raf = 0;

    function setMode(next: Mode, label = "") {
      if (next === "label" && labelEl.textContent !== label) labelEl.textContent = label;
      if (next !== mode) {
        mode = next;
        root.dataset.mode = next;
      }
    }

    function read(target: Element | null) {
      if (!target) return setMode("hidden");
      if (target.closest("[data-cursor-hidden]")) return setMode("hidden");
      if (target.closest("input, textarea, select, [contenteditable='true']")) return setMode("text");
      const labelled = target.closest<HTMLElement>("[data-cursor]");
      if (labelled) return setMode("label", labelled.dataset.cursor ?? "");
      if (target.closest("a, button, label, summary, [role='button']")) return setMode("link");
      setMode("default");
    }

    function show() {
      if (shown) return;
      shown = true;
      trail.x = pos.x;
      trail.y = pos.y;
      root.dataset.visible = "true";
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      show();
      read(e.target as Element);
    }
    // Content moves under a still mouse while scrolling, so re-check what's beneath it.
    function onScroll() {
      if (shown) read(document.elementFromPoint(pos.x, pos.y));
    }
    function onDown() {
      root.dataset.pressed = "true";
    }
    function onUp() {
      delete root.dataset.pressed;
      // Labels can change on click (Open -> Close); re-read once React has updated.
      requestAnimationFrame(() => read(document.elementFromPoint(pos.x, pos.y)));
    }
    function onLeave() {
      shown = false;
      root.dataset.visible = "false";
    }

    function tick(now: number) {
      const dt = Math.min((now - last) / 16.67, 4);
      last = now;
      const k = reduce ? 1 : 1 - Math.pow(1 - 0.2, dt);
      trail.x += (pos.x - trail.x) * k;
      trail.y += (pos.y - trail.y) * k;
      dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      ring.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0)`;
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", onLeave);
    html.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", onLeave);
      html.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={rootRef} aria-hidden data-mode="default" data-visible="false" className="cursor">
      <div ref={ringRef} className="cursor-ring">
        <span className="cursor-ring-shape" />
        <span ref={labelRef} className="cursor-label" />
      </div>
      <div ref={dotRef} className="cursor-dot">
        <span className="cursor-dot-shape" />
      </div>
    </div>
  );
}
