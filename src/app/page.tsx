import { cookies } from "next/headers";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Work from "@/components/Work";
import Journey from "@/components/Journey";
import Skills from "@/components/Skills";
import Playground from "@/components/Playground";
import Contact from "@/components/Contact";

export default async function Home() {
  const cookieStore = await cookies();
  const initialTheme = cookieStore.get("theme")?.value === "light" ? "light" : "dark";

  return (
    <>
      <Nav initialTheme={initialTheme} />
      <main>
        <Hero />
        <About />
        <Work />
        <Journey />
        <Skills />
        <Playground />
        <Contact />
      </main>
    </>
  );
}
