"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { achievements, timeline, type TimelineEntry } from "@/data/content";
import { EASE_OUT } from "@/lib/intro";
import { SectionLabel, SplitReveal } from "./ui";

const stops = [...timeline].reverse(); // oldest first, left to right

function Stop({ entry, index, progress }: { entry: TimelineEntry; index: number; progress: MotionValue<number> }) {
  // The big year drifts against the scroll while its own panel crosses the
  // screen, so it reads as sitting deeper. Clipped to the panel.
  const span = stops.length + 1;
  const drift = useTransform(progress, [index / span, (index + 2) / span], ["18%", "-18%"]);
  const [from, to] = entry.period.split(/\s*—\s*/);
  return (
    <article className="relative flex h-full w-[70vw] shrink-0 flex-col justify-between overflow-hidden border-l border-line px-6 py-10 sm:w-[44vw] lg:w-[32vw] lg:px-10">
      <span className="font-mono text-xs text-muted">{String(index + 1).padStart(2, "0")}</span>
      <motion.p
        aria-hidden
        style={{ x: drift }}
        className="pointer-events-none select-none whitespace-nowrap font-serif text-[clamp(4rem,8.5vw,8.5rem)] leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_var(--muted)]"
      >
        {from}
      </motion.p>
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
        <h3 className="mt-2 font-serif text-2xl leading-tight sm:text-3xl">{entry.title}</h3>
        <p className="mt-2 text-muted">{entry.place}</p>
      </div>
    </article>
  );
}

function Horizontal() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const x = useTransform(smooth, [0, 1], [0, -distance]);

  return (
    <section
      id="journey"
      ref={sectionRef}
      data-title="Journey"
      className="relative border-t border-line"
      style={{ height: `calc(100vh + ${distance}px)` }}
    >
      <div className="sticky top-0 flex h-screen flex-col overflow-hidden">
        <motion.div ref={trackRef} style={{ x }} className="flex h-full w-max pt-20">
          <div className="flex h-full w-[80vw] shrink-0 flex-col justify-between px-5 py-10 sm:w-[48vw] sm:px-10">
            <SectionLabel index="03">Journey</SectionLabel>
            <div>
              <SplitReveal
                text="How I got *here.*"
                className="font-serif text-[clamp(2.5rem,5.5vw,5.5rem)] leading-[0.92] tracking-[-0.025em]"
              />
              <p className="mt-6 max-w-sm text-muted">Delhi to Bengaluru, 2016 to now. Keep scrolling, it moves sideways.</p>
            </div>
          </div>

          {stops.map((t, i) => (
            <Stop key={t.title} entry={t} index={i} progress={smooth} />
          ))}

          <article className="flex h-full w-[80vw] shrink-0 flex-col justify-end overflow-hidden border-l border-line bg-fg px-6 pb-20 pt-10 text-bg sm:w-[40vw] lg:px-10">
            <p className="text-sm text-bg/60">Along the way</p>
            <ul className="mt-6 flex flex-col">
              {achievements.map((a) => (
                <li key={a} className="border-t border-bg/20 py-4 font-serif text-xl leading-snug sm:text-2xl">
                  {a}
                </li>
              ))}
            </ul>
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
      <SplitReveal text="How I got *here.*" className="mt-8 font-serif text-[clamp(2.25rem,10vw,4rem)] leading-[0.95] tracking-[-0.025em]" />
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
            <span className="font-serif text-2xl italic text-muted">{t.period.slice(0, 4)}</span>
            <div>
              <h3 className="font-serif text-2xl leading-tight">{t.title}</h3>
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
          <p key={a} className="mt-3 font-serif text-xl leading-snug">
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
