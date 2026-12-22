"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { SectionLabel } from "./ui";
import Inky from "./Inky";

const STATEMENT =
  "Curious by default, building by habit. Most of what I know I learned by *shipping* it: a ticketing system that can't double-sell a seat, a research workspace with *memory,* a trip planner, and an Android app that reads *hands.*";

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [8, 0]);
  const italic = word.includes("*");
  return (
    <motion.span style={{ opacity, y }} className={`inline-block ${italic ? "italic text-accent" : ""}`}>
      {word.replaceAll("*", "")}&nbsp;
    </motion.span>
  );
}

export default function About() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = STATEMENT.split(" ");

  return (
    <section id="about" data-title="About" className="relative border-t border-line px-5 py-20 sm:px-10 sm:py-28">
      <div className="grid gap-10 sm:grid-cols-12">
        <div className="flex items-start justify-between gap-6 sm:col-span-3 sm:flex-col sm:justify-start sm:gap-24">
          <SectionLabel index="01">About</SectionLabel>
          <Inky className="mt-10 sm:mt-0" />
        </div>
        <p
          ref={ref}
          className="font-serif text-[clamp(1.35rem,2.6vw,2.5rem)] leading-[1.08] tracking-[-0.015em] sm:col-span-9"
        >
          {words.map((w, i) => (
            <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          ))}
        </p>
      </div>
    </section>
  );
}
