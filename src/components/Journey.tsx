"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { achievements, timeline, type TimelineEntry } from "@/data/content";
import { inkSplash } from "@/lib/fx";
import { EASE_OUT } from "@/lib/intro";
import { SectionLabel, SplitReveal } from "./ui";

const stops = [...timeline].reverse(); // oldest first, left to right

/*
 * The sideways journey. Everything is driven by one smoothed scroll value:
 *  - panels tilt in 3D as they enter and leave, and lie flat when centred,
 *  - each big outline year fills with accent ink (a rising wave) as its
 *    panel reaches the centre,
 *  - a hand-drawn flight path winds through every stop, inks itself in, and
 *    a paper plane rides its tip, loop-the-loop included,
 *  - milestones on the path pop with an ink splash as the plane passes,
 *  - a huge faint "Delhi → Bengaluru" drifts behind it all for depth.
 *
 * Timings come from measuring where each panel really sits, so the moment a
 * panel is centred is exact at any screen size.
 */

/** Where a panel is centred, in scroll-progress units, and how far it travels from there to off-screen. */
type PanelTiming = { center: number; reach: number };
type Layout = {
  distance: number;
  height: number;
  trackWidth: number;
  intro: { left: number; width: number };
  stops: { left: number; width: number; timing: PanelTiming }[];
  card: { left: number };
};

function Stop({ entry, index, progress, timing }: { entry: TimelineEntry; index: number; progress: MotionValue<number>; timing: PanelTiming }) {
  const { center: c, reach: k } = timing;
  // The year drifts against the scroll so it reads as sitting deeper.
  const drift = useTransform(progress, [c - k, c + k], ["18%", "-18%"]);
  // Ink rises in the year as the panel comes to the centre.
  const fill = useTransform(progress, [c - k * 0.85, c - k * 0.05], ["0%", "100%"]);
  // Coverflow: tilted and dim at the edges, flat and bright in the middle.
  const rotateY = useTransform(progress, [c - k, c, c + k], [26, 0, -26]);
  const opacity = useTransform(progress, [c - k, c - k * 0.4, c + k * 0.4, c + k], [0.25, 1, 1, 0.25]);
  const [from, to] = entry.period.split(/\s*—\s*/);

  return (
    <motion.article
      data-panel="stop"
      style={{ rotateY, opacity, transformPerspective: 1400 }}
      className="relative flex h-full w-[70vw] shrink-0 flex-col justify-between overflow-hidden border-l border-line px-6 pb-20 pt-10 sm:w-[44vw] lg:w-[32vw] lg:px-10"
    >
      <span className="font-mono text-xs text-muted">{String(index + 1).padStart(2, "0")}</span>
      <motion.div aria-hidden style={{ x: drift }} className="pointer-events-none relative w-fit select-none">
        <p className="whitespace-nowrap font-serif text-[clamp(3rem,6.5vw,6.5rem)] leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_var(--muted)]">
          {from}
        </p>
        <motion.p
          style={{ "--fill": fill } as React.CSSProperties}
          className="ink-fill absolute inset-0 whitespace-nowrap font-serif text-[clamp(3rem,6.5vw,6.5rem)] leading-none tracking-[-0.04em] text-accent"
        >
          {from}
        </motion.p>
      </motion.div>
      <div>
        <p className="flex items-center gap-3 text-sm text-muted">
          {from} — {to}
          {entry.status === "active" && (
            <span className="flex items-center gap-2 text-fg">
              <span className="h-1.5 w-1.5 rounded-full bg-accent [animation:pulse-dot_2s_infinite]" />
              Now
            </span>
          )}
        </p>
        <h3 className="mt-2 font-serif text-xl leading-tight sm:text-2xl">{entry.title}</h3>
        <p className="mt-2 text-muted">{entry.place}</p>
      </div>
    </motion.article>
  );
}

/** A smooth wave between two points, leaving and arriving horizontally. */
const wave = (ax: number, ay: number, bx: number, by: number) => {
  const dx = (bx - ax) * 0.5;
  return ` C ${ax + dx} ${ay}, ${bx - dx} ${by}, ${bx} ${by}`;
};
/** A full loop above (x, y), entering and leaving heading right. */
const loop = (x: number, y: number, r: number) =>
  ` C ${x + r * 1.35} ${y}, ${x + r * 1.35} ${y - 2 * r}, ${x} ${y - 2 * r}` + ` C ${x - r * 1.35} ${y - 2 * r}, ${x - r * 1.35} ${y}, ${x} ${y}`;

type Route = { d: string; marks: { x: number; y: number; len: number; at: number }[]; total: number; anchors: { len: number; at: number }[] };

/** Builds the flight path through the panels and measures where each milestone falls along it. */
function buildRoute(L: Layout): Route {
  const H = L.height;
  const start = { x: L.intro.left + L.intro.width * 0.62, y: H * 0.62 };
  const points = L.stops.map((s, i) => ({ x: s.left + s.width * 0.5, y: H * (i % 2 === 0 ? 0.7 : 0.6), at: s.timing.center }));
  const end = { x: L.card.left - 36, y: H * 0.64 };

  const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const lengthOf = (d: string) => {
    probe.setAttribute("d", d);
    return probe.getTotalLength();
  };

  let d = `M ${start.x} ${start.y}`;
  const anchors = [{ len: 0, at: 0 }];
  const marks: Route["marks"] = [];
  let prev = start;
  points.forEach((p, i) => {
    if (i === 2) {
      // Loop-the-loop halfway between the second and third stops.
      const mx = (prev.x + p.x) / 2;
      const my = H * 0.66;
      d += wave(prev.x, prev.y, mx, my) + loop(mx, my, H * 0.075) + wave(mx, my, p.x, p.y);
    } else {
      d += wave(prev.x, prev.y, p.x, p.y);
    }
    const len = lengthOf(d);
    anchors.push({ len, at: p.at });
    marks.push({ x: p.x, y: p.y, len, at: p.at });
    prev = p;
  });
  d += wave(prev.x, prev.y, end.x, end.y);
  const total = lengthOf(d);
  const endAt = Math.min(1, Math.max(points[points.length - 1].at + 0.01, (end.x - window.innerWidth * 0.5) / L.distance));
  anchors.push({ len: total, at: endAt });
  return { d, marks, total, anchors };
}

/** How far along the route the plane should be at scroll progress p. */
function lengthAt(route: Route, p: number) {
  const a = route.anchors;
  if (p <= a[0].at) return 0;
  for (let i = 1; i < a.length; i++) {
    if (p <= a[i].at) {
      const t = (p - a[i - 1].at) / Math.max(1e-6, a[i].at - a[i - 1].at);
      return a[i - 1].len + (a[i].len - a[i - 1].len) * t;
    }
  }
  return route.total;
}

function FlightPath({ layout, progress }: { layout: Layout; progress: MotionValue<number> }) {
  const [route, setRoute] = useState<Route | null>(null);
  const [reached, setReached] = useState<boolean[]>([]);
  const routeRef = useRef<SVGPathElement>(null);
  const inkRef = useRef<SVGPathElement>(null);
  const planeRef = useRef<SVGGElement>(null);
  const markRefs = useRef<(SVGCircleElement | null)[]>([]);
  const lastLen = useRef(0);
  const reachedRef = useRef<boolean[]>([]);

  useLayoutEffect(() => {
    const t = window.setTimeout(() => setRoute(buildRoute(layout)), 0);
    return () => window.clearTimeout(t);
  }, [layout]);

  const draw = useCallback(
    (p: number) => {
      const path = routeRef.current;
      if (!route || !path) return;
      const len = lengthAt(route, p);
      inkRef.current?.setAttribute("stroke-dashoffset", String(route.total - len));
      // Plane sits on the tip, nose along the curve.
      const at = path.getPointAtLength(len);
      const ahead = path.getPointAtLength(Math.min(route.total, len + 2));
      const behind = path.getPointAtLength(Math.max(0, len - 2));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      planeRef.current?.setAttribute("transform", `translate(${at.x} ${at.y}) rotate(${angle})`);

      // Milestones pop (with a splash) when the plane passes them going forward,
      // and reset if you scroll back, so they can pop again.
      // (Side effects stay out of the state updater, which React may run twice.)
      const forward = len > lastLen.current;
      lastLen.current = len;
      const old = reachedRef.current;
      const next = route.marks.map((m) => len >= m.len - 1);
      if (next.some((hit, i) => hit !== !!old[i])) {
        next.forEach((hit, i) => {
          if (hit && !old[i] && forward) {
            const r = markRefs.current[i]?.getBoundingClientRect();
            if (r) inkSplash(r.left + r.width / 2, r.top + r.height / 2);
          }
        });
        reachedRef.current = next;
        setReached(next);
      }
    },
    [route]
  );

  useMotionValueEvent(progress, "change", draw);
  useLayoutEffect(() => {
    if (route) draw(progress.get());
  }, [route, draw, progress]);

  if (!route) return null;
  return (
    <svg aria-hidden className="pointer-events-none absolute left-0 top-0 overflow-visible" width={layout.trackWidth} height={layout.height}>
      {/* The whole route, faint and dashed, like a line on a map */}
      <path ref={routeRef} d={route.d} fill="none" stroke="var(--muted)" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />
      {/* The part already flown, in ink */}
      <path ref={inkRef} d={route.d} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeDasharray={route.total} strokeDashoffset={route.total} />

      {route.marks.map((m, i) => (
        <g key={i} transform={`translate(${m.x} ${m.y})`}>
          {reached[i] && (
            <motion.circle r="7" fill="none" stroke="var(--accent)" strokeWidth="1.5" initial={{ r: 7, opacity: 0.9 }} animate={{ r: 34, opacity: 0 }} transition={{ duration: 0.9, ease: "easeOut" }} />
          )}
          <circle
            ref={(el) => {
              markRefs.current[i] = el;
            }}
            r="7"
            fill="var(--bg)"
            stroke={reached[i] ? "var(--accent)" : "var(--muted)"}
            strokeWidth="1.5"
          />
          <motion.circle r="3.5" fill="var(--accent)" initial={false} animate={{ scale: reached[i] ? 1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 14 }} />
        </g>
      ))}

      {/* The paper plane, pointing along +x before it's rotated onto the curve */}
      <g ref={planeRef}>
        <g transform="scale(1.25)">
          <path d="M-13 -9 L15 0 L-13 9 L-6 0 Z" fill="var(--fg)" />
          <path d="M-6 0 L15 0" stroke="var(--bg)" strokeWidth="1.2" />
          <path d="M-13 9 L-6 0 L-9 5 Z" fill="var(--muted)" />
        </g>
      </g>
    </svg>
  );
}

function Horizontal() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const vw = window.innerWidth;
      const distance = Math.max(1, track.scrollWidth - vw);
      const kids = Array.from(track.children) as HTMLElement[];
      const intro = kids.find((k) => k.dataset.panel === "intro")!;
      const card = kids.find((k) => k.dataset.panel === "card")!;
      const stopEls = kids.filter((k) => k.dataset.panel === "stop");
      setLayout({
        distance,
        height: track.clientHeight,
        trackWidth: track.scrollWidth,
        intro: { left: intro.offsetLeft, width: intro.offsetWidth },
        card: { left: card.offsetLeft },
        stops: stopEls.map((s) => ({
          left: s.offsetLeft,
          width: s.offsetWidth,
          timing: {
            center: Math.min(1, Math.max(0, (s.offsetLeft + s.offsetWidth / 2 - vw / 2) / distance)),
            reach: Math.max(0.02, (vw / 2 + s.offsetWidth / 2) / distance),
          },
        })),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const distance = layout?.distance ?? 0;
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const x = useTransform(smooth, [0, 1], [0, -distance]);
  const farX = useTransform(smooth, [0, 1], [0, -distance * 0.35]);

  return (
    <section
      id="journey"
      ref={sectionRef}
      data-title="Journey"
      className="relative border-t border-line"
      style={{ height: `calc(100vh + ${distance}px)` }}
    >
      <div className="sticky top-0 flex h-screen flex-col overflow-hidden">
        {/* Far layer: drifts at a third of the speed, so it reads as distance */}
        <motion.p
          aria-hidden
          style={{ x: farX }}
          className="pointer-events-none absolute left-[6vw] top-[30%] select-none whitespace-nowrap font-serif text-[17vw] italic leading-none tracking-[-0.04em] text-fg/[0.028]"
        >
          Delhi → Bengaluru
        </motion.p>

        <motion.div ref={trackRef} style={{ x }} className="relative flex h-full w-max pt-20">
          {layout && <FlightPath layout={layout} progress={smooth} />}

          <div data-panel="intro" className="flex h-full w-[80vw] shrink-0 flex-col justify-between px-5 pb-20 pt-10 sm:w-[48vw] sm:px-10">
            <SectionLabel index="03">Journey</SectionLabel>
            <div>
              <SplitReveal
                text="How I got *here.*"
                className="font-serif text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[0.92] tracking-[-0.025em]"
              />
              <p className="mt-6 max-w-sm text-muted">Delhi to Bengaluru, 2016 to now. Keep scrolling, it moves sideways.</p>
            </div>
          </div>

          {stops.map((t, i) => (
            <Stop key={t.title} entry={t} index={i} progress={smooth} timing={layout?.stops[i]?.timing ?? { center: 0.5, reach: 1 }} />
          ))}

          <article data-panel="card" className="relative flex h-full w-[80vw] shrink-0 flex-col justify-end overflow-hidden border-l border-line bg-fg px-6 pb-20 pt-10 text-bg sm:w-[40vw] lg:px-10">
            <p className="text-sm text-bg/60">Along the way</p>
            {/* Each line is stamped onto the card when it arrives. The list
                watches the viewport, not the lines: a line starts scaled up
                1.7x, wider than the screen, so it could never be 60% "in view". */}
            <motion.ul
              className="mt-6 flex flex-col"
              initial="hidden"
              whileInView="stamped"
              viewport={{ once: true, amount: 0.6 }}
              transition={{ staggerChildren: 0.22, delayChildren: 0.15 }}
            >
              {achievements.map((a) => (
                <motion.li
                  key={a}
                  variants={{ hidden: { opacity: 0, scale: 1.7, rotate: -8 }, stamped: { opacity: 1, scale: 1, rotate: 0 } }}
                  transition={{ duration: 0.5, ease: [0.3, 1.35, 0.5, 1] }}
                  className="origin-left border-t border-bg/20 py-4 font-serif text-lg leading-snug sm:text-xl"
                >
                  {a}
                </motion.li>
              ))}
            </motion.ul>
          </article>
        </motion.div>

        <div className="absolute inset-x-5 bottom-6 flex items-center gap-4 text-xs text-muted sm:inset-x-10">
          <span className="font-mono">2016</span>
          <div className="relative h-px flex-1 bg-line">
            <motion.div style={{ scaleX: smooth }} className="absolute inset-0 origin-left bg-accent" />
          </div>
          <span className="font-mono">Now</span>
        </div>
      </div>
    </section>
  );
}

function Vertical() {
  return (
    <section id="journey" data-title="Journey" className="relative border-t border-line px-5 py-20 sm:px-10">
      <SectionLabel index="03">Journey</SectionLabel>
      <SplitReveal text="How I got *here.*" className="mt-8 font-serif text-[clamp(1.9rem,8vw,3rem)] leading-[0.95] tracking-[-0.025em]" />
      <ol className="mt-12 border-t border-line">
        {stops.map((t, i) => (
          <motion.li
            key={t.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.8, delay: i * 0.05, ease: EASE_OUT }}
            className="grid grid-cols-[4.5rem_1fr] gap-4 border-b border-line py-8"
          >
            <span className="font-serif text-xl italic text-muted">{t.period.slice(0, 4)}</span>
            <div>
              <h3 className="font-serif text-xl leading-tight">{t.title}</h3>
              <p className="mt-1 text-sm text-muted">
                {t.place} · {t.period}
                {t.status === "active" && <span className="ml-2 text-accent">Now</span>}
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
      <div className="mt-12">
        <p className="text-sm text-muted">Along the way</p>
        {achievements.map((a) => (
          <p key={a} className="mt-3 font-serif text-lg leading-snug">
            {a}
          </p>
        ))}
      </div>
    </section>
  );
}

export default function Journey() {
  // Sideways scrolling on wide screens with motion allowed; a plain list otherwise.
  const [horizontal, setHorizontal] = useState(false);
  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const update = () => setHorizontal(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return horizontal ? <Horizontal /> : <Vertical />;
}
