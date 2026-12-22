"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useAnimationControls, useInView, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { socials } from "@/data/content";
import { EASE_IN_OUT, EASE_OUT, onIntroDone } from "@/lib/intro";
import { FaGithub, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { Magnetic, SectionLabel } from "./ui";
import { launchPlane } from "@/lib/fx";
import Inky from "./Inky";
import { ENVELOPE_SECONDS, EnvelopeSend, ScatterHeading, SignatureInk } from "./LetterFx";

// On hover each row fills with the app's own colour. GitHub and X are
// black-and-white marks, so they use the inverted ink of the current theme.
const links = [
  { label: "GitHub", handle: "Kush-8912", href: socials.github, Icon: FaGithub, fill: "var(--fg)", ink: "var(--bg)" },
  { label: "LinkedIn", handle: "kushagra-aggarwal", href: socials.linkedin, Icon: FaLinkedinIn, fill: "#0a66c2", ink: "#ffffff" },
  { label: "X", handle: "@Kushagra8912", href: socials.x, Icon: FaXTwitter, fill: "var(--fg)", ink: "var(--bg)" },
  {
    label: "Instagram",
    handle: "@kushagra_891200",
    href: socials.instagram,
    Icon: FaInstagram,
    fill: "linear-gradient(45deg, #feda75 0%, #fa7e1e 25%, #d62976 50%, #962fbf 75%, #4f5bd5 100%)",
    ink: "#ffffff",
  },
];

const topics = ["a new project", "an internship", "a collaboration", "nothing in particular"];

type FormState = "idle" | "submitting" | "success" | "error";
type Missing = { name?: boolean; email?: boolean; message?: boolean };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RULE = "2.125rem"; // line height of the ruled message area

const SHAKE = { x: [0, -7, 6, -4, 2, 0], transition: { duration: 0.45 } };

/** Shakes the element each time `trigger` changes while `active` is true. */
function useShake(trigger: number, active: boolean | undefined) {
  const controls = useAnimationControls();
  useEffect(() => {
    if (active && trigger > 0) controls.start(SHAKE);
  }, [trigger, active, controls]);
  return controls;
}

function subscribeClock(cb: () => void) {
  const id = window.setInterval(cb, 15_000);
  return () => window.clearInterval(id);
}
const fmt = (opts: Intl.DateTimeFormatOptions) => () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...opts }).format(new Date());
const bengaluruTime = fmt({ hour: "2-digit", minute: "2-digit", hour12: false });
const letterDate = fmt({ day: "numeric", month: "long", year: "numeric" });
const stampDate = fmt({ day: "2-digit", month: "2-digit", year: "2-digit" });

/**
 * A blank in the letter. The real input sits on top with transparent text
 * (so the caret, selection and autofill all still work); underneath, a copy
 * of the value is drawn one character at a time so each keystroke lands
 * like a drop of ink. The copy also sizes the blank to fit what you type.
 */
function InkBlank({
  value,
  placeholder,
  invalid,
  shake = 0,
  onValue,
  ...props
}: {
  value: string;
  placeholder: string;
  invalid?: boolean;
  shake?: number;
  onValue: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const reduce = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  // If the text outgrows the line, the input scrolls; the drawn copy can't
  // follow that, so the input shows its own text instead.
  const [overflowing, setOverflowing] = useState(false);
  const controls = useShake(shake, invalid);

  // Re-measured on every value change, including resets from outside
  // ("Write another"), so a cleared blank never stays in overflow mode
  // with its placeholder hidden.
  useLayoutEffect(() => {
    const el = input.current;
    if (el) setOverflowing(el.scrollWidth > el.clientWidth + 1);
  }, [value]);

  return (
    <motion.span
      animate={controls}
      className="group/blank relative inline-grid min-w-[3ch] max-w-full align-baseline [font-kerning:none] [font-variant-ligatures:none]"
    >
      <span
        aria-hidden
        className="pointer-events-none col-start-1 row-start-1 min-w-0 overflow-clip whitespace-pre px-[0.08em]"
        style={{ opacity: overflowing ? 0 : 1 }}
      >
        {value ? (
          Array.from(value).map((ch, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={reduce ? false : { y: "0.45em", opacity: 0, rotate: 10, filter: "blur(6px)" }}
              animate={{ y: 0, opacity: 1, rotate: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
            >
              {ch}
            </motion.span>
          ))
        ) : (
          <span className={`italic ${invalid ? "text-accent/70" : "text-muted/55"}`}>{placeholder}</span>
        )}
      </span>
      <input
        ref={input}
        size={1}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValue(e.target.value)}
        // Each animated letter in the drawn copy is its own layer and would
        // otherwise sit on top of the input and swallow clicks, so typed text
        // couldn't be clicked into and edited. Keep the input above it.
        className="relative z-[1] col-start-1 row-start-1 w-full min-w-0 bg-transparent p-0 px-[0.08em] caret-accent outline-none placeholder:text-transparent disabled:cursor-default"
        style={{ color: overflowing ? "var(--fg)" : "transparent" }}
        {...props}
      />
      <span aria-hidden className={`absolute inset-x-0 bottom-[0.06em] h-px ${invalid ? "bg-accent" : "bg-fg/25"}`} />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-[0.06em] h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-focus-within/blank:scale-x-100"
      />
    </motion.span>
  );
}

/** The topic in the second sentence; each click rolls to the next one. */
function TopicPicker({ value, onNext, disabled }: { value: string; onNext: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onNext}
      disabled={disabled}
      aria-label={`Topic: ${value}. Click to change.`}
      className="group/topic relative inline-grid align-baseline italic text-accent [clip-path:inset(0_-0.3em)]"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "100%", rotate: 4 }}
          animate={{ y: "0%", rotate: 0 }}
          exit={{ y: "-100%", rotate: -4 }}
          transition={{ duration: 0.55, ease: EASE_IN_OUT }}
          className="col-start-1 row-start-1 whitespace-nowrap px-[0.08em]"
        >
          {value}
        </motion.span>
      </AnimatePresence>
      <span aria-hidden className="absolute inset-x-0 bottom-[0.06em] border-b border-dashed border-accent/60 transition-colors group-hover/topic:border-accent" />
    </button>
  );
}

/** The email address; hovering rolls each letter up in turn, left to right. */
function RollingEmail() {
  const [user, domain] = socials.email.split("@");
  let n = 0;
  const roll = (part: string) =>
    Array.from(part).map((ch) => {
      const i = n++;
      const d = { transitionDelay: `${i * 14}ms` };
      return (
        // Room below the line for the g's descender, and a 150% roll so the
        // outgoing letter's descender doesn't linger at the top of the mask.
        <span key={i} className="relative -mb-[0.25em] inline-block overflow-y-clip pb-[0.25em]">
          <span className="block transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-[150%]" style={d}>
            {ch}
          </span>
          <span className="absolute inset-x-0 top-0 block translate-y-[150%] text-accent transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-y-0" style={d}>
            {ch}
          </span>
        </span>
      );
    });
  return (
    <a href={`mailto:${socials.email}`} aria-label={`Email ${socials.email}`} className="group block w-fit font-serif text-[clamp(1.35rem,1.8vw,1.8rem)] italic leading-[1.05]">
      <span aria-hidden className="block whitespace-nowrap">{roll(user)}</span>
      <span aria-hidden className="block whitespace-nowrap">{roll("@" + domain)}</span>
    </a>
  );
}

/** A rubber stamp, slammed onto the letter when it's sent. */
function Stamp({ date, delay = 0 }: { date: string; delay?: number }) {
  return (
    <motion.div
      aria-hidden
      initial={{ scale: 2.8, rotate: -28, opacity: 0 }}
      animate={{ scale: 1, rotate: -11, opacity: 0.92 }}
      transition={{ duration: 0.42, delay, ease: [0.3, 1.35, 0.5, 1] }}
      className="pointer-events-none absolute right-[4%] top-[14%] z-10 grid h-40 w-40 place-items-center rounded-full border-[3px] border-accent text-accent sm:h-52 sm:w-52"
      style={{ filter: "url(#ink-stamp)" }}
    >
      <div className="absolute inset-2.5 rounded-full border border-accent" />
      <div className="text-center">
        <p className="font-mono text-[0.6rem] tracking-[0.3em] sm:text-xs">BENGALURU</p>
        <p className="my-1 font-serif text-4xl italic leading-none sm:text-5xl">Received</p>
        <p className="font-mono text-[0.6rem] tracking-[0.3em] sm:text-xs">{date}</p>
      </div>
    </motion.div>
  );
}

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [topic, setTopic] = useState(0);
  const [state, setState] = useState<FormState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [missing, setMissing] = useState<Missing>({});
  const [attempt, setAttempt] = useState(0);
  const [sentAs, setSentAs] = useState("");
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const time = useSyncExternalStore(subscribeClock, bengaluruTime, () => "");
  const today = useSyncExternalStore(subscribeClock, letterDate, () => "");
  const stamped = useSyncExternalStore(subscribeClock, stampDate, () => "");

  const busy = state === "submitting";
  const sent = state === "success";
  const reduceMotion = useReducedMotion();
  // The stamp, shake and thank-you wait for the envelope to fly off.
  const after = reduceMotion ? 0 : ENVELOPE_SECONDS;

  // The letter leans gently toward the cursor, and settles flat while you
  // write in it or once it's sent.
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 120, damping: 18 });
  const rotateY = useSpring(tiltY, { stiffness: 120, damping: 18 });
  function tilt(e: React.PointerEvent<HTMLElement>) {
    const writing = formRef.current?.contains(document.activeElement) && document.activeElement !== formRef.current;
    if (e.pointerType !== "mouse" || reduceMotion || sent || writing) {
      tiltX.set(0);
      tiltY.set(0);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    tiltX.set(-((e.clientY - r.top) / r.height - 0.5) * 4);
    tiltY.set(((e.clientX - r.left) / r.width - 0.5) * 5);
  }
  function untilt() {
    tiltX.set(0);
    tiltY.set(0);
  }
  const messageShake = useShake(attempt, missing.message);
  const buttonShake = useShake(attempt, state === "error");
  const rule = missing.message ? "var(--accent)" : "var(--line)";

  function grow() {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || sent) return;
    const m: Missing = { name: !name.trim(), email: !EMAIL_RE.test(email.trim()), message: !message.trim() };
    if (m.name || m.email || m.message) {
      setMissing(m);
      setAttempt((a) => a + 1);
      setState("idle");
      const first = m.name ? "contact-name" : m.email ? "contact-email" : "contact-message";
      document.getElementById(first)?.focus();
      return;
    }
    setMissing({});
    setState("submitting");
    setErrorMsg("");
    const t = topics[topic];
    const body = t === "nothing in particular" ? message.trim() : `Re: ${t}\n\n${message.trim()}`;
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message: body }),
      });
      // A gateway error or timeout can come back as HTML, not JSON.
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setSentAs(name.trim().split(/\s+/)[0]);
      setState("success");
    } catch (err) {
      setState("error");
      setAttempt((a) => a + 1);
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  function reset() {
    setName("");
    setEmail("");
    setMessage("");
    setTopic(0);
    setState("idle");
    requestAnimationFrame(grow);
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(socials.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the mailto link is still there */
    }
  }

  return (
    <section id="contact" data-title="Contact" className="relative overflow-hidden border-t border-line px-5 pt-20 sm:px-10 sm:pt-24">
      {/* Roughens the stamp's edges and knocks a few gaps into the ink. */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="ink-stamp" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.05" result="holes" />
          <feComposite in="rough" in2="holes" operator="in" />
        </filter>
      </svg>

      <div className="grid gap-6 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <SectionLabel index="06">Contact</SectionLabel>
        </div>
        <div className="sm:col-span-9">
          <ScatterHeading
            text="Let's build something *real.*"
            className="font-serif text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[0.92] tracking-[-0.025em]"
          />
        </div>
      </div>

      <div className="mt-12 grid gap-x-6 gap-y-14 sm:mt-12 lg:grid-cols-12">
        {/* Direct lines */}
        <motion.aside
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          className="grid content-start gap-12 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1"
        >
          <div>
            <p className="text-sm text-muted">Write to me</p>
            <div className="mt-3">
              <RollingEmail />
            </div>
            <button type="button" onClick={copyEmail} className="mt-4 flex items-center gap-2 font-mono text-xs text-muted transition-colors hover:text-fg">
              <span className="relative inline-grid overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={copied ? "y" : "n"}
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-100%" }}
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                    className={copied ? "text-accent" : ""}
                  >
                    {copied ? "Copied ✓" : "Copy address"}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>
          </div>

          <div>
            <p className="text-sm text-muted">Elsewhere</p>
            <ul className="mt-3 border-t border-line">
              {links.map((l) => (
                <li key={l.label} className="border-b border-line">
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${l.label}, ${l.handle}`}
                    style={{ "--fill": l.fill, "--ink": l.ink } as React.CSSProperties}
                    className="group relative flex items-center justify-between gap-3 overflow-hidden py-3"
                  >
                    <span className="absolute inset-0 translate-y-[101%] transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] [background:var(--fill)] group-hover:translate-y-0 group-focus-visible:translate-y-0" />
                    {/* The name rolls up and the icon + handle roll in beneath it. */}
                    <span className="relative min-w-0 flex-1 overflow-hidden transition-[color,transform] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-x-3 group-hover:text-[var(--ink)] group-focus-visible:translate-x-3 group-focus-visible:text-[var(--ink)]">
                      <span className="block transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-full group-focus-visible:-translate-y-full">
                        {l.label}
                      </span>
                      <span
                        aria-hidden
                        className="absolute inset-0 flex translate-y-full items-center gap-2 transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-y-0 group-focus-visible:translate-y-0"
                      >
                        <l.Icon className="shrink-0 text-[1.05em]" />
                        <span className="truncate">{l.handle}</span>
                      </span>
                    </span>
                    <span className="relative shrink-0 text-muted transition-[color,transform] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-x-3 group-hover:rotate-45 group-hover:text-[var(--ink)] group-focus-visible:-translate-x-3 group-focus-visible:rotate-45 group-focus-visible:text-[var(--ink)]">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </motion.aside>

        {/* The letter */}
        <motion.form
          ref={formRef}
          noValidate
          data-nav-fit
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 1, ease: EASE_OUT }}
          onPointerMove={tilt}
          onPointerLeave={untilt}
          onFocus={untilt}
          className="relative lg:col-span-9"
        >
          <motion.div
            animate={sent ? { x: [0, -6, 5, -3, 1, 0], rotate: [0, -0.4, 0.3, 0] } : { x: 0, rotate: 0 }}
            transition={{ duration: 0.45, delay: sent ? after + 0.36 : 0 }}
            style={{ rotateX, rotateY, transformPerspective: 1400 }}
            className="relative border-t border-line"
          >
            <div className="flex items-baseline justify-between gap-4 py-4 font-mono text-xs text-muted">
              <span>A note to Kushagra</span>
              <span>Bengaluru, {today || "today"}</span>
            </div>

            <motion.div
              animate={{ opacity: sent ? 0.28 : 1, filter: sent ? "blur(1.5px)" : "blur(0px)" }}
              transition={{ duration: 0.6, delay: sent ? 0.3 : 0 }}
              className="border-t border-line pt-8"
            >
              <div className="font-serif text-[clamp(1.3rem,2.1vw,1.95rem)] leading-[1.5] tracking-[-0.01em]">
                <p>Hi Kushagra,</p>
                <p>
                  I&apos;m{" "}
                  <InkBlank
                    shake={attempt}
                    id="contact-name"
                    aria-label="Your name"
                    placeholder="your name"
                    autoComplete="name"
                    maxLength={100}
                    value={name}
                    onValue={(v) => {
                      setName(v);
                      if (missing.name) setMissing((m) => ({ ...m, name: false }));
                    }}
                    invalid={missing.name}
                    disabled={busy || sent}
                  />
                  , and I&apos;m writing about{" "}
                  <TopicPicker value={topics[topic]} onNext={() => setTopic((t) => (t + 1) % topics.length)} disabled={busy || sent} />.
                </p>
                <p>
                  You can reach me at{" "}
                  <InkBlank
                    shake={attempt}
                    id="contact-email"
                    type="email"
                    aria-label="Your email"
                    placeholder="you@somewhere.com"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onValue={(v) => {
                      setEmail(v);
                      if (missing.email) setMissing((m) => ({ ...m, email: false }));
                    }}
                    invalid={missing.email}
                    disabled={busy || sent}
                  />
                  .
                </p>
              </div>

              <div className="relative mt-8">
                {/* Ruled lines, drawn across when the letter comes into view. */}
                <motion.div
                  aria-hidden
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.4, delay: 0.3, ease: EASE_IN_OUT }}
                  className="pointer-events-none absolute inset-0 origin-left transition-[background-image]"
                  style={{
                    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent calc(${RULE} - 1px), ${rule} calc(${RULE} - 1px), ${rule} ${RULE})`,
                  }}
                />
                <label htmlFor="contact-message" className="sr-only">
                  Your message
                </label>
                <motion.textarea
                  ref={textRef}
                  id="contact-message"
                  rows={2}
                  maxLength={1900}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    grow();
                    if (missing.message) setMissing((m) => ({ ...m, message: false }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) formRef.current?.requestSubmit();
                  }}
                  animate={messageShake}
                  disabled={busy || sent}
                  placeholder="Tell me a little more. What are you building, and where do I come in?"
                  className="relative block w-full resize-none overflow-hidden bg-transparent font-serif text-[clamp(1.05rem,1.3vw,1.25rem)] caret-accent outline-none placeholder:italic placeholder:text-muted/55"
                  style={{ lineHeight: RULE }}
                />
              </div>

              <div className="mt-8 font-serif text-[clamp(1.15rem,1.6vw,1.5rem)] leading-tight">
                <p className="text-muted">Thanks,</p>
                <div className="relative mt-1 w-fit min-w-[6ch]">
                  <SignatureInk name={name} />
                  {/* A pen flourish under the signature, drawn once there's a name to sign. */}
                  <svg aria-hidden viewBox="0 0 220 24" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-4 w-[110%] overflow-visible text-accent">
                    <motion.path
                      d="M2 16 C 40 4, 70 22, 110 12 S 180 2, 218 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      initial={false}
                      animate={{ pathLength: name.trim() ? 1 : 0, opacity: name.trim() ? 1 : 0 }}
                      transition={{ duration: 0.9, ease: EASE_IN_OUT }}
                    />
                  </svg>
                </div>
              </div>
            </motion.div>

            {sent && !reduceMotion && <EnvelopeSend name={sentAs} />}
            <AnimatePresence>{sent && <Stamp date={stamped} delay={after} />}</AnimatePresence>

            {/* Send sits beside the signature rather than in a row of its
                own, so the whole letter fits on one screen. */}
            <div className="absolute bottom-0 right-0">
              <Magnetic strength={0.4}>
                <motion.button
                  type="submit"
                  disabled={busy || sent}
                  animate={buttonShake}
                  className="group relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full border border-fg/30 text-sm disabled:cursor-default sm:h-24 sm:w-24"
                >
                  <span
                    className={`absolute inset-0 rounded-full bg-accent transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] ${
                      sent ? "translate-y-0" : "translate-y-full group-hover:translate-y-0"
                    }`}
                  />
                  {busy && (
                    <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 animate-spin [animation-duration:1.1s]">
                      <circle cx="50" cy="50" r="49" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="70 238" strokeLinecap="round" />
                    </svg>
                  )}
                  <span className={`relative transition-colors duration-500 ${sent ? "text-bg" : "group-hover:text-bg"}`}>
                    {busy ? "Sending" : sent ? "Sent ✓" : "Send it"}
                  </span>
                </motion.button>
              </Magnetic>
            </div>
          </motion.div>

          {/* Status line: empty until there's an error or a thank-you to show. */}
          <div className="mt-6">
            <div aria-live="polite" className="max-w-sm text-sm">
              <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                  <motion.div key="sent" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, delay: after + 0.6 }}>
                    <p className="text-fg">
                      Thanks{sentAs ? `, ${sentAs}` : ""}. It&apos;s on my desk, and a confirmation is in your inbox.
                    </p>
                    <button type="button" onClick={reset} className="link-draw mt-2 text-muted hover:text-fg">
                      Write another →
                    </button>
                  </motion.div>
                ) : state === "error" ? (
                  <motion.p key="err" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-accent">
                    {errorMsg}
                  </motion.p>
                ) : Object.values(missing).some(Boolean) ? (
                  <motion.p key="miss" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-accent">
                    {missing.email && email.trim() ? "That email doesn't look quite right." : "A few blanks still need filling in."}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>

          </div>
        </motion.form>
      </div>

      <footer className="relative mt-28 border-t border-line pb-8 pt-6 sm:pb-10">
        {/* Inky again, standing on the footer rule to wave goodbye */}
        <FooterInky />
        <div className="grid grid-cols-2 gap-6 text-sm text-muted sm:grid-cols-4">
          <p>© {new Date().getFullYear()} Kushagra Aggarwal</p>
          <p>
            Bengaluru <span className="font-mono text-fg">{time || "--:--"}</span> IST
          </p>
          <div className="flex flex-col gap-1">
            <a href="/resume.pdf" download className="link-draw w-fit text-fg">
              Download résumé
            </a>
            <a href={socials.buyMeACoffee} target="_blank" rel="noreferrer" className="link-draw w-fit text-fg">
              Buy me a coffee
            </a>
          </div>
          <button
            type="button"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              launchPlane(r.right + 8, r.top + r.height / 2);
              window.__lenis?.scrollTo(0, { duration: 2 });
            }}
            className="link-draw w-fit justify-self-start text-fg sm:justify-self-end"
          >
            Back to top ↑
          </button>
        </div>

        {/* Signature: the name, rising letter by letter */}
        <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <motion.p
            aria-hidden
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.5 }}
            transition={{ staggerChildren: 0.05 }}
            className="flex select-none overflow-hidden whitespace-nowrap pb-[0.18em] font-serif text-[calc((100vw-2.5rem)/3.2)] leading-none tracking-[-0.035em] sm:text-[10vw]"
          >
            {"Kushagra".split("").map((ch, i) => (
              <motion.span
                key={i}
                className="inline-block"
                variants={{ hidden: { y: "130%" }, shown: { y: "0%" } }}
                transition={{ duration: 1.1, ease: EASE_OUT }}
              >
                {ch}
              </motion.span>
            ))}
          </motion.p>
        </div>
      </footer>
    </section>
  );
}

const GOODBYES = [
  "Bye! Thanks for scrolling all the way.",
  "Send him a note. He replies fast.",
  "Psst: type “inky” anywhere.",
  "The game's back up there, by the way.",
];

function FooterInky() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 1 });
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => onIntroDone(() => setIntroDone(true)), []);
  // Wait for the preloader to lift, or the hello plays behind it.
  const greet = inView && introDone;
  return (
    <motion.div
      ref={ref}
      className="absolute bottom-full left-0"
      initial={{ y: 30, opacity: 0 }}
      animate={greet ? { y: 0, opacity: 1 } : { y: 30, opacity: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 14 }}
    >
      <Inky className="[&_button]:w-16 sm:[&_button]:w-20" lines={GOODBYES} greet={greet} bubble="right" />
    </motion.div>
  );
}
