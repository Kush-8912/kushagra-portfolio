# Kushagra Aggarwal — Portfolio

Personal portfolio site, built with Next.js. Editorial design: warm ink and paper colours, Instrument Serif headlines, one accent colour, and a dark/light theme that switches with a circular wipe transition.

**Live:** [kushagra-aggarwal.vercel.app](https://kushagra-aggarwal.vercel.app/)

## Features

- **Liquid hero.** The name is redrawn into a WebGL shader (Three.js) driven by a small fluid simulation: letters ripple and smear behind the cursor, leave an accent-coloured trail when moved fast, rise out of noise on load, and melt upward as you scroll away. The real `<h1>` stays in the DOM for screen readers and SEO, and is shown as-is when WebGL or motion is unavailable.
- **Preloader.** A counter curtain that lifts with a curved edge.
- **About.** A statement that lights up word by word as you scroll.
- **Work.** An index of projects with a floating screenshot that follows the cursor and tilts with its speed. Click a row to expand details, highlights and links.
- **Journey.** A pinned section that scrolls sideways, with parallax outline years. It becomes a vertical list on small screens or with reduced motion.
- **Toolbox.** A typeset index of the stack, one row per group, with tools rising in as each row scrolls into view.
- **Contact form.** Written as a letter with inline blanks; sending stamps it "Received". Submissions are stored in Supabase and trigger a thank-you email to the sender plus a notification email (via Gmail SMTP).
- Curtain transitions between nav sections, an inverting custom cursor, magnetic buttons, a live Bengaluru clock, and smooth scrolling via Lenis.
- **Accessibility.** Respects `prefers-reduced-motion` throughout. The layout is fully responsive down to 320px.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · Framer Motion · Three.js (custom GLSL) · Lenis · Supabase · Nodemailer

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

The contact form needs Supabase and Gmail credentials to work. Copy `.env.example` to `.env.local` and fill in:

```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GMAIL_USER=
GMAIL_APP_PASSWORD=
```

See `supabase/contact_messages.sql` for the table schema — run it in your Supabase project's SQL editor before testing the form.

## Deployment

Deployed on [Vercel](https://vercel.com), auto-deploying from the `main` branch. The same four environment variables above need to be set in the Vercel project settings for the contact form to work in production.
