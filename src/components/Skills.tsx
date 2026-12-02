"use client";

import { motion } from "framer-motion";
import { skillGroups } from "@/data/content";
import { EASE_OUT } from "@/lib/intro";
import { SectionLabel, SplitReveal } from "./ui";

/**
 * One line of the index: a rule draws across, then the tools rise out of
 * their masks one by one. Hovering the row dims everything except the tool
 * under the pointer.
 */
function GroupRow({ label, items, index }: { label: string; items: string[]; index: number }) {
  return (
    <motion.li
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-60px" }}
      className="group/row relative grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-4 gap-y-3 py-6 sm:grid-cols-12 sm:gap-x-6 sm:py-7"
    >
      <motion.span
        aria-hidden
        variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
        transition={{ duration: 1.2, ease: EASE_OUT }}
        className="absolute inset-x-0 top-0 h-px origin-left bg-line"
      />

      <span className="font-mono text-xs text-muted transition-colors duration-500 group-hover/row:text-accent sm:col-span-1">
        {String(index + 1).padStart(2, "0")}
      </span>

      <h3 className="text-sm text-muted transition-colors duration-500 group-hover/row:text-fg sm:col-span-2">{label}</h3>

      <span className="justify-self-end font-mono text-xs text-muted sm:order-last sm:col-span-1">
        {String(items.length).padStart(2, "0")}
      </span>

      <ul className="col-span-3 flex flex-wrap gap-x-[0.3em] font-serif text-[clamp(1.3rem,2.3vw,2.1rem)] leading-[1.12] tracking-[-0.015em] sm:col-span-8">
        {items.map((s, i) => (
          <li key={s} className="overflow-hidden pb-[0.08em]">
            <motion.span
              variants={{ hidden: { y: "105%" }, shown: { y: "0%" } }}
              transition={{ duration: 0.9, delay: 0.15 + i * 0.05, ease: EASE_OUT }}
              className="inline-block transition-colors duration-300 group-hover/row:text-muted hover:text-fg!"
            >
              {s}
              {i < items.length - 1 && <span className="text-muted">,</span>}
            </motion.span>
          </li>
        ))}
      </ul>
    </motion.li>
  );
}

export default function Skills() {
  return (
    <section id="skills" data-title="Toolbox" className="relative overflow-hidden border-t border-line py-20 sm:py-28">
      <div className="px-5 sm:px-10">
        <div className="mb-12 grid gap-6 sm:mb-16 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <SectionLabel index="04">Toolbox</SectionLabel>
          </div>
          <div className="sm:col-span-9">
            <SplitReveal
              text="What I reach for *first.*"
              className="font-serif text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[0.95] tracking-[-0.02em]"
            />
            <p className="mt-6 max-w-md text-muted">
              The languages and tools behind the projects above, grouped by where they sit in the stack.
            </p>
          </div>
        </div>

        <ol className="border-b border-line">
          {skillGroups.map((g, i) => (
            <GroupRow key={g.label} label={g.label} items={g.items} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
}
