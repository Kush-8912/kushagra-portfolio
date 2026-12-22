"use client";

import dynamic from "next/dynamic";
import { skillGroups } from "@/data/content";
import { SectionLabel, SplitReveal } from "./ui";

const ToolboxPit = dynamic(() => import("./ToolboxPit"), { ssr: false });

/**
 * The toolbox is the physics pile: every skill as a badge you can grab and
 * throw. The pile is decorative to assistive tech, so the same list is kept
 * here as text for screen readers.
 */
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
            <p className="mt-6 max-w-md text-muted">The languages, frameworks and tools I work with.</p>
          </div>
        </div>

        <ul className="sr-only">
          {skillGroups.map((g) => (
            <li key={g.label}>
              {g.label}: {g.items.join(", ")}
            </li>
          ))}
        </ul>

        <ToolboxPit />
      </div>
    </section>
  );
}
