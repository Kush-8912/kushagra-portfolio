"use client";

import { Fragment, useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "framer-motion";
import { skillGroups, skills } from "@/data/content";
import { EASE_OUT } from "@/lib/intro";
import { SectionLabel } from "./ui";

/**
 * A band of giant type that drifts on its own, speeds up with your scroll,
 * flips direction when you scroll back up, and leans into the motion.
 */
function VelocityBand({ items, baseSpeed, italic = false }: { items: string[]; baseSpeed: number; italic?: boolean }) {
  const reduce = useReducedMotion();
  const offset = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const boost = useTransform(velocity, [-3000, 0, 3000], [-6, 0, 6], { clamp: false });
  const skewX = useTransform(velocity, [-3000, 3000], [12, -12], { clamp: true });
  const direction = useRef(1);
  const x = useTransform(offset, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const b = boost.get();
    if (b < -0.05) direction.current = -1;
    else if (b > 0.05) direction.current = 1;
    const move = direction.current * baseSpeed * (delta / 1000) * (1 + Math.abs(b));
    offset.set(offset.get() - move);
  });

  const run = (
    <span className="flex shrink-0 items-center">
      {items.map((s) => (
        <Fragment key={s}>
          <span className={`px-[0.25em] ${italic ? "italic" : ""}`}>{s}</span>
          <span className="text-[0.5em] text-accent">✳</span>
        </Fragment>
      ))}
    </span>
  );

  return (
    <div className="flex overflow-hidden whitespace-nowrap" aria-hidden>
      <motion.div style={{ x, skewX }} className="flex font-serif text-[clamp(2.25rem,5.5vw,5.5rem)] leading-[1.1] tracking-[-0.02em]">
        {run}
        {run}
      </motion.div>
    </div>
  );
}

export default function Skills() {
  const half = Math.ceil(skills.length / 2);

  return (
    <section id="skills" data-title="Toolbox" className="relative overflow-hidden border-t border-line py-20 sm:py-28">
      <div className="mb-10 px-5 sm:px-10">
        <SectionLabel index="04">Toolbox</SectionLabel>
      </div>

      <div className="flex flex-col gap-1 border-y border-line py-4">
        <VelocityBand items={skills.slice(0, half)} baseSpeed={2.2} />
        <div className="text-muted">
          <VelocityBand items={skills.slice(half)} baseSpeed={-1.8} italic />
        </div>
      </div>

      <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 px-5 sm:px-10 md:grid-cols-4">
        {skillGroups.map((g, gi) => (
          <motion.div
            key={g.label}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.9, delay: gi * 0.08, ease: EASE_OUT }}
          >
            <p className="border-b border-line pb-3 text-sm text-muted">{g.label}</p>
            <ul className="mt-4 flex flex-col gap-1.5">
              {g.items.map((s) => (
                <li key={s} className="group flex items-center gap-2 text-base">
                  <span className="h-px w-0 bg-accent transition-all duration-500 group-hover:w-5" />
                  <span className="transition-transform duration-500 group-hover:translate-x-1">{s}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
