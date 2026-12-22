import type { IconType } from "react-icons";
import { BiLogoVisualStudio } from "react-icons/bi";
import { FaJava } from "react-icons/fa";
import {
  SiClaude,
  SiCss,
  SiFirebase,
  SiGit,
  SiHtml5,
  SiJavascript,
  SiMediapipe,
  SiMysql,
  SiNumpy,
  SiPandas,
  SiPostman,
  SiPython,
  SiReact,
  SiSupabase,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
  SiVite,
} from "react-icons/si";
import { TbBrandVscode, TbChartDots, TbChartHistogram, TbSql } from "react-icons/tb";

/**
 * Logo and brand colour for each toolbox entry. `ink` is the colour that
 * reads on top of `color`. Vercel is black-and-white, so it follows the theme.
 */
export type SkillIcon = { Icon: IconType; color: string; ink: string };

const DARK = "#111111";
const LIGHT = "#ffffff";

export const skillIcons: Record<string, SkillIcon> = {
  Python: { Icon: SiPython, color: "#3776ab", ink: LIGHT },
  Java: { Icon: FaJava, color: "#e76f00", ink: LIGHT },
  JavaScript: { Icon: SiJavascript, color: "#f7df1e", ink: DARK },
  TypeScript: { Icon: SiTypescript, color: "#3178c6", ink: LIGHT },
  SQL: { Icon: TbSql, color: "#4479a1", ink: LIGHT },
  HTML: { Icon: SiHtml5, color: "#e34f26", ink: LIGHT },
  CSS: { Icon: SiCss, color: "#663399", ink: LIGHT },
  React: { Icon: SiReact, color: "#61dafb", ink: DARK },
  "Tailwind CSS": { Icon: SiTailwindcss, color: "#06b6d4", ink: DARK },
  NumPy: { Icon: SiNumpy, color: "#4dabcf", ink: DARK },
  Pandas: { Icon: SiPandas, color: "#e70488", ink: LIGHT },
  Matplotlib: { Icon: TbChartDots, color: "#11557c", ink: LIGHT },
  Seaborn: { Icon: TbChartHistogram, color: "#4c72b0", ink: LIGHT },
  Git: { Icon: SiGit, color: "#f05032", ink: LIGHT },
  Postman: { Icon: SiPostman, color: "#ff6c37", ink: LIGHT },
  Firebase: { Icon: SiFirebase, color: "#ffca28", ink: DARK },
  Firestore: { Icon: SiFirebase, color: "#ffa000", ink: DARK },
  Supabase: { Icon: SiSupabase, color: "#3ecf8e", ink: DARK },
  MediaPipe: { Icon: SiMediapipe, color: "#0097a7", ink: LIGHT },
  Vite: { Icon: SiVite, color: "#646cff", ink: LIGHT },
  Vercel: { Icon: SiVercel, color: "var(--fg)", ink: "var(--bg)" },
  Claude: { Icon: SiClaude, color: "#d97757", ink: LIGHT },
  "VS Code": { Icon: TbBrandVscode, color: "#007acc", ink: LIGHT },
  "Visual Studio": { Icon: BiLogoVisualStudio, color: "#5c2d91", ink: LIGHT },
  "MySQL Workbench": { Icon: SiMysql, color: "#00758f", ink: LIGHT },
};

export function iconFor(name: string): SkillIcon {
  return skillIcons[name] ?? { Icon: TbChartDots, color: "var(--fg)", ink: "var(--bg)" };
}
