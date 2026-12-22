"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, useVelocity } from "framer-motion";
import { projects, type Project } from "@/data/content";
import { EASE_OUT } from "@/lib/intro";
import { useFinePointer } from "@/lib/useFinePointer";
import { ScrambleText, SectionLabel, SplitReveal } from "./ui";

/**
 * A floating frame that trails the cursor over the list, tilting with the
 * pointer's speed. Each project's screenshot wipes in over the previous one.
 */
function FloatingPreview({ active, show }: { active: number; show: boolean }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 160, damping: 20, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 160, damping: 20, mass: 0.6 });
  const vx = useVelocity(sx);
  const rotate = useSpring(useTransform(vx, [-2500, 2500], [-14, 14], { clamp: true }), { stiffness: 220, damping: 24 });
  const skewX = useSpring(useTransform(vx, [-2500, 2500], [8, -8], { clamp: true }), { stiffness: 220, damping: 24 });

  useEffect(() => {
    function move(e: PointerEvent) {
      x.set(e.clientX);
      y.set(e.clientY);
    }
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);

  // Appear right under the pointer rather than flying in from wherever it last was.
  useEffect(() => {
    if (!show) return;
    sx.jump(x.get());
    sy.jump(y.get());
  }, [show, sx, sy, x, y]);

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-40 h-[13rem] w-[18.5rem]"
      style={{ x: sx, y: sy, rotate, skewX, translateX: "-50%", translateY: "-50%" }}
      animate={{ scale: show ? 1 : 0, opacity: show ? 1 : 0 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
    >
      <div className="relative h-full w-full overflow-hidden bg-bg-soft shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)]">
        {projects.map((p, i) => (
          <motion.div
            key={p.slug}
            className="absolute inset-0"
            initial={false}
            animate={{
              clipPath: i === active ? "inset(0% 0% 0% 0%)" : i < active ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)",
              scale: i === active ? 1 : 1.25,
            }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
          >
            <Image src={p.image} alt="" fill sizes="296px" className="object-cover object-top" />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function Row({
  project,
  index,
  open,
  dimmed,
  onToggle,
  onEnter,
}: {
  project: Project;
  index: number;
  open: boolean;
  dimmed: boolean;
  onToggle: () => void;
  onEnter: () => void;
}) {
  const [scramble, setScramble] = useState(0);
  return (
    <motion.li
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay: index * 0.08, ease: EASE_OUT }}
      className="relative border-b border-line"
    >
      <button
        type="button"
        onClick={onToggle}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          onEnter();
          setScramble((n) => n + 1);
        }}
        aria-expanded={open}
        aria-controls={`work-${project.slug}`}
        data-cursor={open ? "Close" : "Open"}
        className="group relative grid w-full grid-cols-12 items-baseline gap-x-4 py-5 text-left transition-opacity duration-500 sm:py-6"
        style={{ opacity: dimmed ? 0.28 : 1 }}
      >
        {/* Accent sweep along the bottom rule */}
        <span className="absolute -bottom-px left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:scale-x-100" />

        <span className="col-span-2 font-mono text-xs text-muted sm:col-span-1">{String(index + 1).padStart(2, "0")}</span>
        <span className="col-span-10 font-serif text-[clamp(1.6rem,2.8vw,2.75rem)] leading-[0.95] tracking-[-0.02em] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-3 sm:col-span-6">
          <ScrambleText text={project.name} trigger={scramble} />
          <motion.span
            className="ml-3 inline-block align-top font-sans text-[0.3em] text-muted"
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ duration: 0.4 }}
          >
            +
          </motion.span>
        </span>
        <span className="col-span-10 col-start-3 mt-3 text-sm text-muted sm:col-span-3 sm:col-start-auto sm:mt-0">{project.kind}</span>
        <span className="hidden text-right text-sm text-muted sm:col-span-2 sm:block">{project.stack.slice(0, 2).join(", ")}</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`work-${project.slug}`}
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-12 gap-x-4 gap-y-8 pb-10">
              <div className="col-span-12 sm:col-span-5 sm:col-start-2">
                <p className="font-serif text-lg leading-snug sm:text-xl">{project.tagline}.</p>
                <p className="mt-4 text-sm leading-relaxed text-fg/75">{project.description}</p>
                <div className="mt-8 flex flex-wrap gap-6 text-sm">
                  {project.link && (
                    <a href={project.link} target="_blank" rel="noreferrer" className="link-draw text-fg">
                      Visit live site ↗
                    </a>
                  )}
                  {project.repo && (
                    <a href={project.repo} target="_blank" rel="noreferrer" className="link-draw text-fg">
                      Source on GitHub ↗
                    </a>
                  )}
                </div>
              </div>
              <div className="col-span-12 sm:col-span-5 sm:col-start-8">
                <ul className="flex flex-col">
                  {project.highlights.map((h, i) => (
                    <motion.li
                      key={h}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.07, duration: 0.6, ease: EASE_OUT }}
                      className="flex gap-4 border-t border-line py-3 text-sm leading-relaxed text-fg/80"
                    >
                      <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                      {h}
                    </motion.li>
                  ))}
                </ul>
                <p className="mt-5 font-mono text-xs leading-relaxed text-muted">{project.stack.join(" / ")}</p>
                <div className="relative mt-8 aspect-[16/10] overflow-hidden bg-bg-soft [@media(hover:hover)_and_(pointer:fine)]:hidden">
                  <Image src={project.image} alt={`${project.name} screenshot`} fill sizes="100vw" className="object-cover object-top" />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function Work() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [lastHovered, setLastHovered] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const finePointer = useFinePointer();

  return (
    <section id="work" data-title="Work" className="relative border-t border-line px-5 py-20 sm:px-10 sm:py-28">
      <div className="mb-12 grid gap-6 sm:mb-16 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <SectionLabel index="02">Selected work</SectionLabel>
        </div>
        <div className="sm:col-span-9">
          <SplitReveal
            text="Things I've *built,* and shipped."
            className="font-serif text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[0.95] tracking-[-0.02em]"
          />
          <p className="mt-6 max-w-md text-muted">
            Hover for a look, click for the details. Every one of these is live or on GitHub.
          </p>
        </div>
      </div>

      <ul ref={listRef} className="border-t border-line" onPointerLeave={() => setHovered(null)}>
        {projects.map((p, i) => (
          <Row
            key={p.slug}
            project={p}
            index={i}
            open={open === p.slug}
            dimmed={hovered !== null && hovered !== i}
            onEnter={() => {
              setHovered(i);
              setLastHovered(i);
            }}
            onToggle={() => setOpen((o) => (o === p.slug ? null : p.slug))}
          />
        ))}
      </ul>

      {finePointer && <FloatingPreview active={hovered ?? lastHovered} show={hovered !== null && open === null} />}
    </section>
  );
}
