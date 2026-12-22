"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { skillGroups } from "@/data/content";
import { inkSplash } from "@/lib/fx";
import { iconFor } from "./skillIcons";

/*
 * The toolbox, tipped out. Every skill becomes a brand-coloured badge that
 * rains into a box when it scrolls into view, piles up under gravity and can
 * be grabbed, flung, or swiped through with the cursor. Hard landings leave
 * an ink splash.
 *
 * A tiny circle-physics solver lives in a plain object (`Sim`) outside React
 * and writes transforms straight to the DOM; React only renders the badges
 * once and forwards pointer events.
 */

const GRAVITY = 2400;
const WALL_BOUNCE = 0.42;
const BODY_BOUNCE = 0.28;
const MAX_SPEED = 3200;
const SPLASH_SPEED = 1100;

const ALL = skillGroups.flatMap((g) => g.items);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type Body = { idx: number; x: number; y: number; vx: number; vy: number; r: number; angle: number; held: boolean };
type Point = { x: number; y: number };

class Sim {
  bodies: Body[] = [];
  els: (HTMLDivElement | null)[] = [];
  w = 0;
  h = 0;
  started = false;
  box: HTMLDivElement | null = null;
  private drag: { body: Body; dx: number; dy: number; lx: number; ly: number; lt: number } | null = null;
  private mouse: { x: number; y: number; t: number } | null = null;
  private lastSplash = 0;

  attach(box: HTMLDivElement) {
    this.box = box;
  }

  setEl(i: number, el: HTMLDivElement | null) {
    this.els[i] = el;
  }

  start() {
    this.started = true;
  }

  private radius(idx: number, base: number) {
    return base * (0.88 + Math.min(ALL[idx].length, 14) * 0.022);
  }

  /** Size bodies to the box. The first call stacks them above it, ready to fall. */
  layout(width: number, height: number) {
    const first = this.w === 0;
    this.w = width;
    this.h = height;
    const base = Math.max(30, Math.min(50, width / 21));
    if (first) {
      const order = ALL.map((_, i) => i).sort(() => Math.random() - 0.5);
      this.bodies = order.map((idx, k) => {
        const r = this.radius(idx, base);
        return { idx, r, x: rand(r, width - r), y: -r - k * base * 0.9 - rand(0, 40), vx: rand(-80, 80), vy: 0, angle: rand(-0.4, 0.4), held: false };
      });
    } else {
      for (const b of this.bodies) {
        b.r = this.radius(b.idx, base);
        b.x = Math.min(Math.max(b.x, b.r), width - b.r);
        b.y = Math.min(b.y, height - b.r);
      }
    }
    for (const b of this.bodies) {
      const el = this.els[b.idx];
      if (!el) continue;
      el.style.width = el.style.height = `${b.r * 2}px`;
      el.style.fontSize = `${Math.max(9, b.r * 0.21)}px`;
    }
  }

  private splash(x: number, y: number, speed: number) {
    const now = performance.now();
    if (!this.box || speed < SPLASH_SPEED || now - this.lastSplash < 110) return;
    this.lastSplash = now;
    const rect = this.box.getBoundingClientRect();
    inkSplash(rect.left + x, rect.top + y);
  }

  step(dt: number) {
    if (!this.started) return;
    const { w, h, bodies } = this;
    const SUB = 3;
    const sdt = dt / SUB;
    const startX = bodies.map((b) => b.x);
    for (let s = 0; s < SUB; s++) {
      for (const b of bodies) {
        if (b.held) continue;
        b.vy += GRAVITY * sdt;
        b.vx *= 0.9995;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;
        if (b.x < b.r) {
          b.x = b.r;
          if (b.vx < 0) b.vx = -b.vx * WALL_BOUNCE;
        } else if (b.x > w - b.r) {
          b.x = w - b.r;
          if (b.vx > 0) b.vx = -b.vx * WALL_BOUNCE;
        }
        if (b.y > h - b.r) {
          b.y = h - b.r;
          if (b.vy > 0) {
            this.splash(b.x, h, b.vy);
            b.vy = -b.vy * WALL_BOUNCE;
            if (Math.abs(b.vy) < 60) b.vy = 0;
            b.vx *= 0.94; // floor friction
          }
        }
        if (b.y < -900) b.y = -900;
        // Let resting badges actually rest instead of buzzing in place.
        if (Math.abs(b.vx) < 25 && Math.abs(b.vy) < 25) b.vx *= 0.8;
      }

      // Circle contacts: push apart by inverse mass, then exchange momentum.
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const c = bodies[j];
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const min = a.r + c.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const ia = a.held ? 0 : 1 / (a.r * a.r);
          const ic = c.held ? 0 : 1 / (c.r * c.r);
          const sum = ia + ic;
          if (sum === 0) continue;
          const overlap = min - d;
          a.x -= nx * overlap * (ia / sum);
          a.y -= ny * overlap * (ia / sum);
          c.x += nx * overlap * (ic / sum);
          c.y += ny * overlap * (ic / sum);
          const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (rv >= 0) continue;
          this.splash(a.x + nx * a.r, a.y + ny * a.r, -rv);
          const jimp = (-(1 + BODY_BOUNCE) * rv) / sum;
          a.vx -= jimp * ia * nx;
          a.vy -= jimp * ia * ny;
          c.vx += jimp * ic * nx;
          c.vy += jimp * ic * ny;
          // A touch of tangential friction so piles settle instead of sliding.
          const tv = (c.vx - a.vx) * -ny + (c.vy - a.vy) * nx;
          const f = tv * 0.04;
          a.vx += f * -ny * (ia / sum);
          a.vy += f * nx * (ia / sum);
          c.vx -= f * -ny * (ic / sum);
          c.vy -= f * nx * (ic / sum);
        }
      }
    }
    bodies.forEach((b, i) => {
      // Roll by how far the badge really travelled this frame, so one wedged
      // against a wall (fast on paper, going nowhere) doesn't spin in place.
      if (!b.held) b.angle += (b.x - startX[i]) / b.r;
    });
    for (const b of bodies) {
      const el = this.els[b.idx];
      if (el) el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0) rotate(${b.angle}rad)`;
    }
  }

  grab(idx: number, p: Point) {
    const body = this.bodies.find((b) => b.idx === idx);
    if (!body) return false;
    body.held = true;
    body.vx = body.vy = 0;
    this.drag = { body, dx: body.x - p.x, dy: body.y - p.y, lx: p.x, ly: p.y, lt: performance.now() };
    return true;
  }

  move(p: Point, isMouse: boolean) {
    const now = performance.now();
    const d = this.drag;
    if (d) {
      const b = d.body;
      const dt = Math.max(1, now - d.lt) / 1000;
      // Recent pointer velocity, smoothed, becomes the throw.
      b.vx = b.vx * 0.5 + ((p.x - d.lx) / dt) * 0.5;
      b.vy = b.vy * 0.5 + ((p.y - d.ly) / dt) * 0.5;
      b.x = Math.min(Math.max(p.x + d.dx, b.r), this.w - b.r);
      b.y = Math.min(p.y + d.dy, this.h - b.r);
      d.lx = p.x;
      d.ly = p.y;
      d.lt = now;
      return;
    }
    if (!isMouse) return;
    // Swiping the mouse through the pile shoves whatever it passes.
    const m = this.mouse;
    if (m) {
      const dt = Math.max(1, now - m.t) / 1000;
      const pvx = Math.max(-900, Math.min(900, ((p.x - m.x) / dt) * 0.35));
      const pvy = Math.max(-900, Math.min(900, ((p.y - m.y) / dt) * 0.35));
      for (const b of this.bodies) {
        if (!b.held && Math.hypot(b.x - p.x, b.y - p.y) < b.r + 6) {
          b.vx += pvx;
          b.vy += pvy - 60;
        }
      }
    }
    this.mouse = { x: p.x, y: p.y, t: now };
  }

  leave() {
    this.mouse = null;
  }

  release() {
    const d = this.drag;
    if (!d) return false;
    const b = d.body;
    b.held = false;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) {
      b.vx *= MAX_SPEED / sp;
      b.vy *= MAX_SPEED / sp;
    }
    this.drag = null;
    return true;
  }

  shake() {
    this.started = true;
    for (const b of this.bodies) {
      if (b.held) continue;
      b.vy -= rand(1100, 1900);
      b.vx += rand(-650, 650);
    }
  }
}

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useReducedMotionPref() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
}

function Badge({ name, held = false }: { name: string; held?: boolean }) {
  const { Icon, color, ink } = iconFor(name);
  return (
    <span
      className="flex h-full w-full select-none flex-col items-center justify-center gap-[0.3em] rounded-full text-center transition-[box-shadow,filter] duration-200"
      style={{
        background: color,
        color: ink,
        filter: held ? "brightness(1.08)" : undefined,
        boxShadow: held ? "0 18px 40px -10px rgba(0,0,0,0.6), inset 0 -6px 0 rgba(0,0,0,0.12)" : "inset 0 -6px 0 rgba(0,0,0,0.12)",
      }}
    >
      <Icon className="h-[2.4em] w-[2.4em] shrink-0" aria-hidden />
      <span className="max-w-[80%] font-mono leading-[1.1]">{name}</span>
    </span>
  );
}

export default function ToolboxPit() {
  const reduced = useReducedMotionPref();
  const boxRef = useRef<HTMLDivElement>(null);
  const [sim] = useState(() => new Sim());
  const [heldIndex, setHeldIndex] = useState(-1);

  // Keep bodies sized to the box.
  useEffect(() => {
    if (reduced) return;
    const box = boxRef.current!;
    sim.attach(box);
    const ro = new ResizeObserver(([entry]) => sim.layout(entry.contentRect.width, entry.contentRect.height));
    ro.observe(box);
    return () => ro.disconnect();
  }, [reduced, sim]);

  // Drop the badges the first time the box is mostly on screen, and only
  // simulate while it's visible.
  useEffect(() => {
    if (reduced) return;
    const box = boxRef.current!;
    let raf = 0;
    let last = 0;
    let visible = false;
    function frame(now: number) {
      sim.step(Math.min(1 / 30, (now - (last || now)) / 1000));
      last = now;
      raf = requestAnimationFrame(frame);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          sim.start();
          if (!visible) {
            visible = true;
            last = 0;
            raf = requestAnimationFrame(frame);
          }
        } else if (visible) {
          visible = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0.35 }
    );
    io.observe(box);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduced, sim]);

  function local(e: React.PointerEvent): Point {
    const r = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  if (reduced) {
    return (
      <div className="flex flex-wrap gap-3 border border-line bg-bg-soft p-6 text-[10px]" aria-hidden>
        {ALL.map((n) => (
          <span key={n} className="block h-24 w-24">
            <Badge name={n} />
          </span>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-end justify-end gap-4 font-mono text-xs text-muted">
        <button type="button" onClick={() => sim.shake()} className="link-draw shrink-0 text-fg">
          Shake the box ↯
        </button>
      </div>
      <div
        ref={boxRef}
        aria-hidden
        onPointerMove={(e) => sim.move(local(e), e.pointerType === "mouse")}
        onPointerUp={() => sim.release() && setHeldIndex(-1)}
        onPointerCancel={() => sim.release() && setHeldIndex(-1)}
        onPointerLeave={() => sim.leave()}
        className="relative h-[26rem] overflow-hidden border border-line bg-bg-soft sm:h-[30rem]"
      >
        {/* Ruled paper, so the box reads as part of the page */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_27px,var(--fg)_27px,var(--fg)_28px)]" />
        {ALL.map((name, i) => (
          <div
            key={name}
            ref={(el) => {
              sim.setEl(i, el);
            }}
            data-cursor={heldIndex === i ? undefined : "Grab"}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              if (sim.grab(i, local(e))) setHeldIndex(i);
            }}
            className={`absolute left-0 top-0 touch-none will-change-transform ${heldIndex === i ? "z-10 cursor-grabbing" : "cursor-grab"}`}
            style={{ transform: "translate3d(-200px, -200px, 0)" }}
          >
            <Badge name={name} held={heldIndex === i} />
          </div>
        ))}
      </div>
    </div>
  );
}
