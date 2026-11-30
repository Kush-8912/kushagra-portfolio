"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { SectionLabel } from "./ui";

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
    <section id="about" data-title="About" className="relative border-t border-line px-5 py-28 sm:px-10 sm:py-40">
      <div className="grid gap-10 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <SectionLabel index="01">About</SectionLabel>
        </div>
        <p
          ref={ref}
          className="font-serif text-[clamp(2.1rem,5.4vw,5.6rem)] leading-[1.02] tracking-[-0.015em] sm:col-span-9"
        >
          {words.map((w, i) => (
            <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          ))}
        </p>
      </div>
    </section>
  );
}
