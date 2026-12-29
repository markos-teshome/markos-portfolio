import type { IconType } from 'react-icons';
import { FaJava } from 'react-icons/fa6';
import {
  SiCplusplus, SiCss, SiDart, SiDjango, SiExpress, SiFlutter, SiGit, SiGithub, SiHtml5, SiJavascript,
  SiMariadb, SiMoodle, SiNextdotjs, SiNodedotjs, SiPostgresql, SiPostman, SiPrisma, SiPython, SiPytorch,
  SiReact, SiSqlite, SiTailwindcss, SiTensorflow, SiTypescript, SiVercel, SiVite, SiWordpress,
} from 'react-icons/si';
import { VscVscode } from 'react-icons/vsc';

/** Brand marks. Skills without one are shown as text only. */
export const skillIcons: Record<string, IconType | undefined> = {
  Python: SiPython,
  JavaScript: SiJavascript,
  TypeScript: SiTypescript,
  Java: FaJava,
  Dart: SiDart,
  'C++': SiCplusplus,
  React: SiReact,
  'Next.js': SiNextdotjs,
  'Tailwind CSS': SiTailwindcss,
  Vite: SiVite,
  HTML: SiHtml5,
  CSS: SiCss,
  Django: SiDjango,
  'Node.js': SiNodedotjs,
  'Express.js': SiExpress,
  Flutter: SiFlutter,
  PostgreSQL: SiPostgresql,
  SQLite: SiSqlite,
  MariaDB: SiMariadb,
  PyTorch: SiPytorch,
  TensorFlow: SiTensorflow,
  Git: SiGit,
  GitHub: SiGithub,
  'VS Code': VscVscode,
  Postman: SiPostman,
  Vercel: SiVercel,
  Moodle: SiMoodle,
  Prisma: SiPrisma,
  WordPress: SiWordpress,
};
