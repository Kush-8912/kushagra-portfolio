import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Instrument_Serif, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/Cursor";
import LiveFavicon from "@/components/LiveFavicon";
import PageTransition from "@/components/PageTransition";
import Preloader from "@/components/Preloader";
import Effects from "@/components/Effects";

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kushagra Aggarwal",
  description: "20-year-old builder from Delhi, studying CS & AI at Scaler School of Technology.",
};

// Match the browser's toolbar (mobile Safari/Chrome) to the saved theme.
// ThemeToggle keeps it in sync after a toggle.
export async function generateViewport(): Promise<Viewport> {
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  return { themeColor: theme === "light" ? "#efe9dd" : "#0f0e0c" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const theme = cookieStore.get("theme")?.value === "light" ? "light" : "dark";
  const bg = theme === "light" ? "#efe9dd" : "#0f0e0c";
  const fg = theme === "light" ? "#161411" : "#ebe5d9";

  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${instrumentSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
      data-theme={theme === "light" ? "light" : undefined}
      style={{ backgroundColor: bg }}
    >
      <body className="min-h-full bg-bg text-[0.9375rem] text-fg" style={{ backgroundColor: bg, color: fg }}>
        <div className="noise-overlay" />
        <Preloader />
        <Cursor />
        <LiveFavicon />
        <Effects />
        <SmoothScroll>
          <PageTransition>{children}</PageTransition>
        </SmoothScroll>
      </body>
    </html>
  );
}
