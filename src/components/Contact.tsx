"use client";

import { useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { socials } from "@/data/content";
import { EASE_OUT } from "@/lib/intro";
import { Magnetic, SectionLabel, SplitReveal } from "./ui";

const links = [
  { label: "GitHub", href: socials.github },
  { label: "LinkedIn", href: socials.linkedin },
  { label: "X", href: socials.x },
  { label: "Instagram", href: socials.instagram },
];

type FormState = "idle" | "submitting" | "success" | "error";

const fieldClass =
  "peer w-full border-0 border-b border-line bg-transparent pb-3 pt-7 text-lg text-fg outline-none transition-colors placeholder:text-transparent focus:border-fg disabled:opacity-50";
const labelClass =
  "pointer-events-none absolute left-0 top-7 origin-left text-lg text-muted transition-all duration-300 peer-focus:top-0 peer-focus:text-xs peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs";

function subscribeClock(cb: () => void) {
  const id = window.setInterval(cb, 15_000);
  return () => window.clearInterval(id);
}
function bengaluruTime() {
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date());
}

function Field({
  id,
  label,
  textarea,
  ...props
}: { id: string; label: string; textarea?: boolean } & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="relative">
      {textarea ? (
        <textarea id={id} placeholder={label} className={`${fieldClass} resize-none`} {...props} />
      ) : (
        <input id={id} placeholder={label} className={fieldClass} {...props} />
      )}
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
    </div>
  );
}

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<FormState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const time = useSyncExternalStore(subscribeClock, bengaluruTime, () => "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("submitting");
    setErrorMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setState("success");
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setState("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  const busy = state === "submitting";

  return (
    <section id="contact" data-title="Contact" className="relative overflow-hidden border-t border-line px-5 pt-28 sm:px-10 sm:pt-36">
      <div className="grid gap-10 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <SectionLabel index="05">Contact</SectionLabel>
        </div>
        <div className="sm:col-span-9">
          <SplitReveal
            text="Let's build something *real.*"
            className="font-serif text-[clamp(3.5rem,10vw,10.5rem)] leading-[0.88] tracking-[-0.025em]"
          />
        </div>
      </div>

      <div className="mt-20 grid gap-x-6 gap-y-16 sm:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          className="sm:col-span-9 sm:col-start-4"
        >
          <p className="text-sm text-muted">Write to me</p>
          <a
            href={`mailto:${socials.email}`}
            className="link-draw mt-2 inline-block font-serif text-[clamp(1.35rem,4.4vw,4.25rem)] italic leading-tight [overflow-wrap:anywhere]"
          >
            {socials.email}
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          className="sm:col-span-3 sm:col-start-4"
        >
          <p className="text-sm text-muted">Elsewhere</p>
          <ul className="mt-3">
            {links.map((l) => (
              <li key={l.label} className="border-b border-line">
                <a href={l.href} target="_blank" rel="noreferrer" className="group flex items-center justify-between py-3 text-lg">
                  <span className="transition-transform duration-500 group-hover:translate-x-2">{l.label}</span>
                  <span className="text-muted transition-all duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent">
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE_OUT }}
          className="flex flex-col gap-6 sm:col-span-5 sm:col-start-8"
        >
          <p className="text-sm text-muted">Or leave a note here</p>
          <Field id="contact-name" label="Your name" type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
          <Field id="contact-email" label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
          <Field
            id="contact-message"
            label="What's on your mind?"
            textarea
            required
            maxLength={2000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={busy}
          />

          <div className="mt-4 flex items-center gap-6">
            <Magnetic strength={0.4}>
              <button
                type="submit"
                disabled={busy}
                className="group relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-fg/30 text-sm disabled:opacity-60"
              >
                <span className="absolute inset-0 translate-y-full rounded-full bg-accent transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-y-0" />
                <span className="relative transition-colors duration-500 group-hover:text-bg">{busy ? "Sending…" : "Send"}</span>
              </button>
            </Magnetic>
            <div aria-live="polite" className="text-sm">
              {state === "success" && <p className="text-fg">Sent. Check your inbox for a confirmation; I&apos;ll reply soon.</p>}
              {state === "error" && <p className="text-accent">{errorMsg}</p>}
            </div>
          </div>
        </motion.form>
      </div>

      <footer className="mt-32 border-t border-line pt-6">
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
            onClick={() => window.__lenis?.scrollTo(0, { duration: 2 })}
            className="link-draw w-fit justify-self-start text-fg sm:justify-self-end"
          >
            Back to top ↑
          </button>
        </div>

        {/* Signature: the name, set huge, rising letter by letter off the bottom edge */}
        <motion.p
          aria-hidden
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ staggerChildren: 0.05 }}
          className="-mx-[0.02em] mt-10 flex select-none overflow-hidden whitespace-nowrap font-serif text-[calc((100vw-2.5rem)/3.1)] leading-[0.78] sm:text-[calc((100vw-5rem)/3.1)] tracking-[-0.035em]"
        >
          {"Kushagra".split("").map((ch, i) => (
            <motion.span
              key={i}
              className="inline-block"
              variants={{ hidden: { y: "100%" }, shown: { y: "8%" } }}
              transition={{ duration: 1.1, ease: EASE_OUT }}
            >
              {ch}
            </motion.span>
          ))}
        </motion.p>
      </footer>
    </section>
  );
}
