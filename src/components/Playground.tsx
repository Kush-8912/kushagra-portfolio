"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT } from "@/lib/intro";
import { SectionLabel, SplitReveal } from "./ui";

/*
 * Bug Hunt: an ink-drawn click-to-squash game on a canvas.
 * Bugs crawl in from the edges and speed up as the clock runs down. Squash
 * them quickly to build a combo; hitting one of the orange stars
 * costs points. Everything lives in refs and is drawn each frame; React
 * state only drives the HUD and the overlays.
 */

const ROUND = 30; // seconds
const BEST_KEY = "bughunt-best";

type Kind = "bug" | "feature";
type Critter = {
  kind: Kind;
  x: number;
  y: number;
  angle: number;
  speed: number;
  size: number;
  legPhase: number;
  wobble: number;
  wobbleFreq: number;
  turn: number;
  spin: number;
  entered: boolean;
  age: number;
};
type Splat = { x: number; y: number; r: number; color: "fg" | "accent"; blobs: { dx: number; dy: number; r: number }[]; age: number; life: number };
type Pop = { x: number; y: number; text: string; color: "fg" | "accent"; age: number };
type Phase = "idle" | "playing" | "over";
type Result = { score: number; hits: number; clicks: number; best: number; newBest: boolean };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function verdict(score: number) {
  if (score < 10) return "Needs another round of code review.";
  if (score < 22) return "Ship it, with a hotfix on Monday.";
  if (score < 38) return "Clean release. Nice.";
  return "Zero-bug legend. Hire this person.";
}

function makeSplat(x: number, y: number, r: number, color: "fg" | "accent", life = 9): Splat {
  const blobs = Array.from({ length: 6 + Math.floor(Math.random() * 5) }, () => {
    const a = rand(0, Math.PI * 2);
    const d = r * rand(1.05, 1.9);
    return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: r * rand(0.1, 0.3) };
  });
  return { x, y, r, color, blobs, age: 0, life };
}

export default function Playground() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [timeLeft, setTimeLeft] = useState(ROUND);
  const [best, setBest] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  // Mutable game state, read by the animation loop.
  const g = useRef({
    phase: "idle" as Phase,
    w: 0,
    h: 0,
    critters: [] as Critter[],
    splats: [] as Splat[],
    pops: [] as Pop[],
    elapsed: 0,
    spawnIn: 0,
    score: 0,
    hits: 0,
    clicks: 0,
    streak: 0,
    lastHit: -10,
    shake: 0,
    pointer: null as { x: number; y: number } | null,
    colors: { fg: "#ebe5d9", bg: "#0f0e0c", accent: "#ff5b23", muted: "#8f897d" },
    serif: "serif",
    shownSecond: ROUND,
  });

  useEffect(() => {
    const t = window.setTimeout(() => setBest(Number(localStorage.getItem(BEST_KEY)) || 0), 0);
    return () => window.clearTimeout(t);
  }, []);

  const spawn = useCallback((kind: Kind, mode: "edge" | "inside") => {
    const s = g.current;
    const { w, h } = s;
    const big = w < 520 ? 1.2 : 1;
    let x: number, y: number;
    if (mode === "inside") {
      x = rand(40, w - 40);
      y = rand(40, h - 40);
    } else {
      const edge = Math.floor(Math.random() * 4);
      x = edge === 1 ? w + 24 : edge === 3 ? -24 : rand(0, w);
      y = edge === 0 ? -24 : edge === 2 ? h + 24 : rand(0, h);
    }
    const tx = rand(w * 0.2, w * 0.8);
    const ty = rand(h * 0.2, h * 0.8);
    const progress = Math.min(1, s.elapsed / ROUND);
    const speed =
      s.phase !== "playing"
        ? rand(28, 48)
        : kind === "feature"
          ? rand(35, 60)
          : lerp(50, 120, progress) * rand(0.85, 1.15);
    s.critters.push({
      kind,
      x,
      y,
      angle: mode === "inside" ? rand(0, Math.PI * 2) : Math.atan2(ty - y, tx - x),
      speed,
      size: (kind === "feature" ? rand(13, 16) : rand(11, 15)) * big,
      legPhase: rand(0, 10),
      wobble: rand(0, 10),
      wobbleFreq: rand(1.2, 2.6),
      turn: rand(0.5, 1.6),
      spin: rand(-1.5, 1.5),
      entered: mode === "inside",
      age: 0,
    });
  }, []);

  // Theme colours and the serif face, re-read whenever the theme flips.
  useEffect(() => {
    const html = document.documentElement;
    const read = () => {
      const cs = getComputedStyle(html);
      const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
      const s = g.current;
      s.colors = { fg: v("--fg", s.colors.fg), bg: v("--bg", s.colors.bg), accent: v("--accent", s.colors.accent), muted: v("--muted", s.colors.muted) };
      s.serif = v("--font-instrument-serif", "serif");
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(html, { attributes: true, attributeFilter: ["data-theme", "class"] });
    return () => mo.disconnect();
  }, []);

  // Canvas size follows its box, at device resolution.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const s = g.current;
      const first = s.w === 0;
      s.w = width;
      s.h = height;
      if (first) {
        for (let i = 0; i < 5; i++) spawn("bug", "inside");
        spawn("feature", "inside");
      }
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [spawn]);

  const finish = useCallback(() => {
    const s = g.current;
    s.phase = "over";
    const prev = Number(localStorage.getItem(BEST_KEY)) || 0;
    const newBest = s.score > prev;
    if (newBest) localStorage.setItem(BEST_KEY, String(s.score));
    const bestNow = Math.max(prev, s.score);
    setBest(bestNow);
    setResult({ score: s.score, hits: s.hits, clicks: s.clicks, best: bestNow, newBest: newBest && s.score > 0 });
    setPhase("over");
    // The survivors slow down and wander off.
    s.critters = s.critters
      .filter((c) => c.x > 0 && c.x < s.w && c.y > 0 && c.y < s.h)
      .slice(-6)
      .map((c) => ({ ...c, speed: Math.min(c.speed, rand(30, 50)) }));
  }, []);

  // The loop. Runs only while the board is on screen.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = 0;
    let visible = false;

    function update(dt: number) {
      const s = g.current;
      const { w, h } = s;
      const playing = s.phase === "playing";

      if (playing) {
        s.elapsed += dt;
        const left = Math.max(0, ROUND - s.elapsed);
        const sec = Math.ceil(left);
        if (sec !== s.shownSecond) {
          s.shownSecond = sec;
          setTimeLeft(sec);
        }
        if (left <= 0) {
          finish();
        } else {
          s.spawnIn -= dt;
          if (s.spawnIn <= 0) {
            const progress = s.elapsed / ROUND;
            spawn(Math.random() < 0.16 ? "feature" : "bug", "edge");
            s.spawnIn = lerp(0.95, 0.4, progress) * rand(0.7, 1.3);
          }
        }
        if (s.streak > 0 && s.elapsed - s.lastHit > 1.1) {
          s.streak = 0;
          setCombo(1);
        }
      } else if (s.critters.filter((c) => c.kind === "bug").length < 5 && w > 0) {
        spawn("bug", "edge");
      }

      for (const c of s.critters) {
        c.age += dt;
        c.wobble += dt * c.wobbleFreq;
        let speed = c.speed;
        // Bugs scurry away from a hovering pointer.
        if (playing && c.kind === "bug" && s.pointer) {
          const dx = c.x - s.pointer.x;
          const dy = c.y - s.pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 90) {
            const away = Math.atan2(dy, dx);
            const diff = Math.atan2(Math.sin(away - c.angle), Math.cos(away - c.angle));
            c.angle += diff * Math.min(1, dt * 3.2);
            speed *= 1.35;
          }
        }
        c.angle += Math.sin(c.wobble) * c.turn * dt;
        c.x += Math.cos(c.angle) * speed * dt;
        c.y += Math.sin(c.angle) * speed * dt;
        c.legPhase += dt * speed * 0.18;
        const inside = c.x > 0 && c.x < w && c.y > 0 && c.y < h;
        if (inside) c.entered = true;
        // Off-duty critters wrap around instead of leaving.
        if (!playing && c.entered) {
          if (c.x < -30) c.x = w + 30;
          if (c.x > w + 30) c.x = -30;
          if (c.y < -30) c.y = h + 30;
          if (c.y > h + 30) c.y = -30;
        }
      }
      if (playing) {
        s.critters = s.critters.filter((c) => {
          const out = c.x < -50 || c.x > w + 50 || c.y < -50 || c.y > h + 50;
          return !(out && (c.entered || c.age > 4)) && c.age < 16;
        });
      }

      for (const sp of s.splats) sp.age += dt;
      s.splats = s.splats.filter((sp) => sp.age < sp.life);
      for (const p of s.pops) p.age += dt;
      s.pops = s.pops.filter((p) => p.age < 0.9);
      s.shake = Math.max(0, s.shake - dt * 1.6);
    }

    function drawBug(c: Critter, fg: string, bg: string) {
      const z = c.size;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.strokeStyle = fg;
      ctx.fillStyle = fg;
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(1.4, z * 0.12);
      // Six legs, alternating gait.
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const swing = Math.sin(c.legPhase + i * 2.1 + (side > 0 ? Math.PI : 0)) * z * 0.28;
          ctx.beginPath();
          ctx.moveTo(i * z * 0.42, side * z * 0.3);
          ctx.quadraticCurveTo(i * z * 0.5 + swing * 0.5, side * z * 0.75, i * z * 0.62 + swing, side * z * 1.0);
          ctx.stroke();
        }
      }
      // Antennae
      ctx.lineWidth = Math.max(1, z * 0.08);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(z * 0.95, side * z * 0.12);
        ctx.quadraticCurveTo(z * 1.3, side * z * 0.2, z * 1.45, side * z * (0.5 + Math.sin(c.legPhase * 0.5) * 0.08));
        ctx.stroke();
      }
      // Body and head
      ctx.beginPath();
      ctx.ellipse(0, 0, z * 0.78, z * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(z * 0.82, 0, z * 0.32, 0, Math.PI * 2);
      ctx.fill();
      // Wing split
      ctx.strokeStyle = bg;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(1, z * 0.08);
      ctx.beginPath();
      ctx.moveTo(-z * 0.7, 0);
      ctx.lineTo(z * 0.5, 0);
      ctx.stroke();
      ctx.restore();
    }

    function drawFeature(c: Critter, accent: string) {
      const z = c.size;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.age * c.spin);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, z * 1.5 + Math.sin(c.age * 4) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? z : z * 0.32;
        const a = (i / 8) * Math.PI * 2;
        ctx[i === 0 ? "moveTo" : "lineTo"](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function draw() {
      const s = g.current;
      const { w, h, colors } = s;
      const dpr = canvas.width / (w || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (s.shake > 0) ctx.translate(rand(-1, 1) * s.shake * 14, rand(-1, 1) * s.shake * 14);

      // Faint ruled lines, like a notebook page.
      ctx.strokeStyle = colors.fg;
      ctx.globalAlpha = 0.05;
      ctx.lineWidth = 1;
      for (let y = 28; y < h; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const sp of s.splats) {
        const fadeIn = Math.min(1, sp.age / 0.08);
        const fadeOut = 1 - Math.max(0, (sp.age - sp.life * 0.6) / (sp.life * 0.4));
        ctx.globalAlpha = 0.82 * fadeIn * fadeOut;
        ctx.fillStyle = sp.color === "accent" ? colors.accent : colors.fg;
        const grow = Math.min(1, sp.age / 0.12);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * (0.6 + 0.4 * grow), 0, Math.PI * 2);
        ctx.fill();
        for (const b of sp.blobs) {
          ctx.beginPath();
          ctx.arc(sp.x + b.dx * grow, sp.y + b.dy * grow, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      for (const c of s.critters) {
        if (c.kind === "bug") drawBug(c, colors.fg, colors.bg);
        else drawFeature(c, colors.accent);
      }

      for (const p of s.pops) {
        const t = p.age / 0.9;
        ctx.globalAlpha = 1 - t * t;
        ctx.fillStyle = p.color === "accent" ? colors.accent : colors.fg;
        ctx.font = `italic ${22}px ${s.serif}`;
        ctx.textAlign = "center";
        ctx.fillText(p.text, p.x, p.y - 18 - t * 30);
      }
      ctx.globalAlpha = 1;

      // A drawn crosshair stands in for the site cursor while playing.
      if (s.phase === "playing" && s.pointer) {
        const { x, y } = s.pointer;
        ctx.strokeStyle = colors.fg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.stroke();
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x + dx * 9, y + dy * 9);
          ctx.lineTo(x + dx * 21, y + dy * 21);
          ctx.stroke();
        }
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      update(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !visible) {
        visible = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!entry.isIntersecting && visible) {
        visible = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [spawn, finish]);

  function start() {
    const s = g.current;
    s.phase = "playing";
    s.critters = [];
    s.splats = [];
    s.pops = [];
    s.elapsed = 0;
    s.spawnIn = 0.2;
    s.score = 0;
    s.hits = 0;
    s.clicks = 0;
    s.streak = 0;
    s.lastHit = -10;
    s.shownSecond = ROUND;
    for (let i = 0; i < 3; i++) spawn("bug", "edge");
    setScore(0);
    setCombo(1);
    setTimeLeft(ROUND);
    setResult(null);
    setPhase("playing");
  }

  function localPoint(e: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function onPointerDown(e: React.PointerEvent) {
    const s = g.current;
    if (s.phase !== "playing") return;
    const { x, y } = localPoint(e);
    const slack = e.pointerType === "mouse" ? 8 : 16;
    s.clicks += 1;

    // Topmost critter under the pointer wins.
    let hit = -1;
    for (let i = s.critters.length - 1; i >= 0; i--) {
      const c = s.critters[i];
      if (Math.hypot(c.x - x, c.y - y) < c.size + slack) {
        hit = i;
        break;
      }
    }

    if (hit === -1) {
      s.streak = 0;
      setCombo(1);
      s.splats.push(makeSplat(x, y, 2.5, "fg", 2.5));
      return;
    }

    const [c] = s.critters.splice(hit, 1);
    if (c.kind === "feature") {
      s.score = Math.max(0, s.score - 3);
      s.streak = 0;
      s.shake = 0.45;
      s.splats.push(makeSplat(c.x, c.y, c.size * 0.9, "accent"));
      s.pops.push({ x: c.x, y: c.y, text: "−3", color: "accent", age: 0 });
      setCombo(1);
      setScore(s.score);
      return;
    }

    s.hits += 1;
    s.streak = s.elapsed - s.lastHit < 1.1 ? s.streak + 1 : 1;
    s.lastHit = s.elapsed;
    const mult = Math.min(4, 1 + Math.floor((s.streak - 1) / 3));
    s.score += mult;
    s.splats.push(makeSplat(c.x, c.y, c.size * 0.95, "fg"));
    s.pops.push({ x: c.x, y: c.y, text: `+${mult}`, color: mult > 1 ? "accent" : "fg", age: 0 });
    setCombo(mult);
    setScore(s.score);
  }

  const accuracy = result && result.clicks > 0 ? Math.round((result.hits / result.clicks) * 100) : 0;

  return (
    <section id="play" data-title="Playground" className="relative border-t border-line px-5 py-20 sm:px-10 sm:py-28">
      <div className="mb-10 grid gap-6 sm:mb-14 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <SectionLabel index="05">Playground</SectionLabel>
        </div>
        <div className="sm:col-span-9">
          <SplitReveal
            text="Take a break. *Squash* some bugs."
            className="font-serif text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[0.95] tracking-[-0.02em]"
          />
          <p className="mt-6 max-w-md text-muted">
            Thirty seconds on the clock. Click or tap the bugs before they get away; quick hits build a combo. Avoid the
            orange stars.
          </p>
        </div>
      </div>

      <div className="sm:grid sm:grid-cols-12">
        <div data-nav-fit className="sm:col-span-9 sm:col-start-4">
          {/* HUD */}
          <div className="mb-3 flex items-end justify-between gap-4 font-mono text-xs text-muted">
            <div className="flex gap-5 sm:gap-8">
              <p>
                Score <span className="ml-1 text-sm text-fg tabular-nums">{String(score).padStart(2, "0")}</span>
              </p>
              <p>
                Combo{" "}
                <motion.span
                  key={combo}
                  initial={{ scale: 1.6 }}
                  animate={{ scale: 1 }}
                  className={`ml-1 inline-block text-sm tabular-nums ${combo > 1 ? "text-accent" : "text-fg"}`}
                >
                  ×{combo}
                </motion.span>
              </p>
            </div>
            <div className="flex gap-5 sm:gap-8">
              <p>
                Time <span className="ml-1 text-sm text-fg tabular-nums">0:{String(timeLeft).padStart(2, "0")}</span>
              </p>
              <p>
                Best <span className="ml-1 text-sm text-fg tabular-nums">{String(best).padStart(2, "0")}</span>
              </p>
            </div>
          </div>
          <div className="relative mb-3 h-px bg-line">
            <div
              className="absolute inset-0 origin-left bg-accent transition-transform duration-1000 ease-linear"
              style={{ transform: `scaleX(${phase === "playing" ? timeLeft / ROUND : phase === "over" ? 0 : 1})` }}
            />
          </div>

          {/* Board */}
          <div
            ref={wrapRef}
            data-cursor-hidden={phase === "playing" ? "" : undefined}
            // Capped to the room left under the heading and HUD, so the whole
            // board is on screen when you land here. The game sizes itself
            // to whatever box it gets.
            className="relative aspect-[4/5] max-h-[calc(100svh-23rem)] min-h-[16rem] w-full touch-manipulation overflow-hidden border border-line bg-bg-soft sm:aspect-[16/9]"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse") g.current.pointer = localPoint(e);
              }}
              onPointerLeave={() => (g.current.pointer = null)}
              aria-label="Bug Hunt game board"
              role="img"
              className="absolute inset-0 h-full w-full"
            />

            <AnimatePresence>
              {phase !== "playing" && (
                <motion.div
                  key={phase}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE_OUT }}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-bg-soft/70 px-6 text-center backdrop-blur-[2px]"
                >
                  {phase === "idle" || !result ? (
                    <>
                      <p className="font-mono text-xs text-muted">A quick game</p>
                      <h3 className="mt-3 font-serif text-[clamp(2.5rem,6vw,4.5rem)] leading-none tracking-[-0.03em]">
                        Bug <span className="italic">Hunt</span>
                        <span className="text-accent">.</span>
                      </h3>
                      <p className="mt-4 max-w-xs text-sm text-muted">Squash the bugs, dodge the stars, beat the clock.</p>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-xs text-muted">{result.newBest ? "New personal best" : "Shift over"}</p>
                      <p className="mt-3 font-serif text-[clamp(3rem,8vw,5.5rem)] leading-none tracking-[-0.03em]">
                        {result.score}
                        <span className="text-accent">.</span>
                      </p>
                      <p className="mt-3 font-serif text-xl italic">{verdict(result.score)}</p>
                      <p className="mt-4 font-mono text-xs text-muted">
                        {result.hits} squashed · {accuracy}% accuracy · best {result.best}
                      </p>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={start}
                    className="group mt-8 inline-flex items-center gap-3 rounded-full border border-fg px-6 py-3 text-sm transition-colors duration-300 hover:bg-fg hover:text-bg"
                  >
                    {phase === "idle" ? "Start the shift" : "Play again"}
                    <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
