import type { Technology, TechnologyGroup } from '../types/content';

export const technologyGroups: TechnologyGroup[] = [
  { id: 'languages', name: 'Programming Languages' },
  { id: 'frontend', name: 'Frontend Development' },
  { id: 'backend', name: 'Backend Development' },
  { id: 'mobile', name: 'Mobile Development' },
  { id: 'databases', name: 'Databases' },
  { id: 'ai', name: 'Artificial Intelligence' },
  { id: 'machine-learning', name: 'Machine Learning' },
  { id: 'tools', name: 'Tools and Platforms' },
];

/**
 * Whether a technology counts as professional or project experience is worked
 * out from the roles and projects that list it, so it is not written here.
 */
export const technologies: Technology[] = [
  { name: 'Python', group: 'languages', impliedBy: ['Django', 'Django REST Framework'] },
  { name: 'TypeScript', group: 'languages', impliedBy: ['NestJS'] },
  { name: 'JavaScript', group: 'languages', impliedBy: ['React', 'Express.js', 'Node.js'] },
  { name: 'Dart', group: 'languages', impliedBy: ['Flutter'] },
  { name: 'SQL', group: 'languages', impliedBy: ['PostgreSQL'] },
  { name: 'Java', group: 'languages' },
  { name: 'C++', group: 'languages' },
  { name: 'PHP', group: 'languages' },

  { name: 'React', group: 'frontend', impliedBy: ['Next.js'] },
  { name: 'Next.js', group: 'frontend' },
  { name: 'Tailwind CSS', group: 'frontend' },
  { name: 'Vite', group: 'frontend' },
  { name: 'HTML', group: 'frontend' },
  { name: 'CSS', group: 'frontend', impliedBy: ['Tailwind CSS'] },

  { name: 'Django', group: 'backend', impliedBy: ['Django REST Framework'] },
  { name: 'Django REST Framework', group: 'backend' },
  { name: 'Node.js', group: 'backend', impliedBy: ['Express.js', 'NestJS'] },
  { name: 'Express.js', group: 'backend' },
  { name: 'NestJS', group: 'backend' },
  { name: 'REST APIs', group: 'backend', impliedBy: ['Django REST Framework'] },

  { name: 'Flutter', group: 'mobile' },

  { name: 'PostgreSQL', group: 'databases' },
  { name: 'MySQL', group: 'databases' },
  { name: 'SQLite', group: 'databases' },
  { name: 'MariaDB', group: 'databases' },
  { name: 'Prisma', group: 'databases' },

  { name: 'Machine Learning', group: 'machine-learning', exploring: true },
  { name: 'Deep Learning', group: 'ai', exploring: true },
  { name: 'Natural Language Processing', group: 'ai', exploring: true },
  { name: 'Computer Vision', group: 'ai', exploring: true },
  { name: 'PyTorch', group: 'machine-learning', exploring: true },
  { name: 'TensorFlow', group: 'machine-learning', exploring: true },

  { name: 'Git', group: 'tools' },
  { name: 'GitHub', group: 'tools' },
  { name: 'VS Code', group: 'tools' },
  { name: 'Postman', group: 'tools' },
  { name: 'Vercel', group: 'tools' },
  { name: 'Figma', group: 'tools' },
  { name: 'Moodle', group: 'tools' },
  { name: 'WordPress', group: 'tools' },
  { name: 'FusionPBX', group: 'tools' },
  { name: 'FreeSWITCH', group: 'tools' },
  { name: 'KoboToolbox', group: 'tools' },
];
