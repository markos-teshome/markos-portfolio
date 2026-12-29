/**
 * The full local source, including unpublished drafts. Only the build plugin may
 * import this file; the app receives published content through src/services/content.ts.
 */
import type { PortfolioContent } from '../types/content.ts';
import { awards } from './awards.ts';
import { certifications } from './certifications.ts';
import { education } from './education.ts';
import { experience } from './experience.ts';
import { leadership } from './leadership.ts';
import { contact, highlights, profile, resumes, settings } from './profile.ts';
import { categories, projects } from './projects.ts';
import { research } from './research.ts';
import { services } from './services.ts';
import { socialLinks } from './socialLinks.ts';
import { technologies, technologyGroups } from './technologies.ts';

export const source: PortfolioContent = {
  settings,
  profile,
  contact,
  highlights,
  categories,
  projects,
  experience,
  education,
  technologyGroups,
  technologies,
  awards,
  certifications,
  leadership,
  services,
  resumes,
  socialLinks,
  research,
};
