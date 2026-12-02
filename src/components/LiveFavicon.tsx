"use client";

import { useEffect } from "react";
import { K_PATH } from "@/lib/glyph";

const SIZE = 64;
const RADIUS = 12;
const AWAY_TITLE = "✳ Come back, the ink's still wet";

/** A rounded square traced clockwise from the middle of the top edge, so a dash can fill it like a clock. */
function ringPath(inset: number) {
  const a = inset;
  const b = SIZE - inset;
  const r = RADIUS - inset;
  const p = new Path2D();
  p.moveTo(SIZE / 2, a);
  p.arcTo(b, a, b, b, r);
  p.arcTo(b, b, a, b, r);
  p.arcTo(a, b, a, a, r);
  p.arcTo(a, a, b, a, r);
  p.closePath();
  const side = b - a - 2 * r;
  return { path: p, length: 4 * side + 2 * Math.PI * r };
}

/**
 * The tab icon, drawn live: the same ink "K." as the static icon, with an
 * accent ring that fills as you scroll down the page, colours that follow
 * the site theme, and a slowly turning asterisk while you're in another tab.
 */
export default function LiveFavicon() {
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const glyph = new Path2D(K_PATH);
    const ring = ringPath(2);
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/png";
    link.sizes = `${SIZE}x${SIZE}`;

    // Park the static icons while this one is in charge, so the browser can't
    // prefer them. Re-checked on every draw: Next can add its icon links again
    // after hydration.
    const parked = new Set<HTMLLinkElement>();
    const park = () => {
      document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']").forEach((l) => {
        if (l === link) return;
        l.setAttribute("rel", "parked-icon");
        parked.add(l);
      });
    };
    document.head.appendChild(link);

    let progress = -1;
    let away = false;
    let spin = 0;
    let homeTitle = document.title;
    let raf = 0;
    let spinner = 0;

    const colors = () => {
      const s = getComputedStyle(document.documentElement);
      const v = (n: string, f: string) => s.getPropertyValue(`--${n}`).trim() || f;
      return { bg: v("bg", "#0f0e0c"), fg: v("fg", "#ebe5d9"), accent: v("accent", "#ff5b23") };
    };

    const draw = () => {
      const { bg, fg, accent } = colors();
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(0, 0, SIZE, SIZE, RADIUS);
      ctx.fill();

      if (away) {
        // The site's asterisk, turning a notch every second while you're gone.
        ctx.save();
        ctx.translate(SIZE / 2, SIZE / 2);
        ctx.rotate(spin);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(0, -20);
          ctx.lineTo(0, 20);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Same placement as src/app/icon.svg, scaled from 512 to 64.
        ctx.save();
        ctx.translate(84 / 8, 436 / 8);
        ctx.scale(0.5 / 8, -0.5 / 8);
        ctx.fillStyle = fg;
        ctx.fill(glyph);
        ctx.restore();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(402 / 8, 408 / 8, 28 / 8, 0, Math.PI * 2);
        ctx.fill();

        if (progress > 0.005) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          ctx.setLineDash([ring.length * progress, ring.length]);
          ctx.stroke(ring.path);
          ctx.setLineDash([]);
        }
      }
      park();
      link.href = canvas.toDataURL("image/png");
    };

    const measure = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      // Round to 2% steps so scrolling doesn't re-encode the icon every frame.
      const p = max > 0 ? Math.round((window.scrollY / max) * 50) / 50 : 0;
      if (p !== progress) {
        progress = p;
        if (!away) draw();
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    const onVisibility = () => {
      if (document.hidden) {
        away = true;
        homeTitle = document.title;
        document.title = AWAY_TITLE;
        draw();
        // Background tabs only get about one timer tick a second, which suits a slow turn.
        spinner = window.setInterval(() => {
          spin += Math.PI / 8;
          draw();
        }, 1000);
      } else {
        away = false;
        window.clearInterval(spinner);
        if (document.title === AWAY_TITLE) document.title = homeTitle;
        draw();
      }
    };

    const themeWatch = new MutationObserver(draw);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    measure();
    draw();

    return () => {
      themeWatch.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      window.clearInterval(spinner);
      if (document.title === AWAY_TITLE) document.title = homeTitle;
      link.remove();
      parked.forEach((l) => l.setAttribute("rel", "icon"));
    };
  }, []);

  return null;
}
