import type { Certification } from '../types/content';

/**
 * Certificate links stay private until Markos approves them, so `verifyUrl` is
 * not set. Entries without `issued` have no confirmed date.
 *
 * freeCodeCamp, Udacity, Kaggle and HP LIFE are named in settings only, until
 * the exact certificate titles are confirmed.
 */
export const certifications: Certification[] = [
  {
    id: 'ai-in-society',
    name: 'AI in Society: Ethics, Leadership, and the Road Ahead',
    issuer: 'edX',
    category: 'ai',
  },
  {
    id: 'addis-forum',
    name: 'ADDIS Forum Delegate',
    issuer: 'Ethiopian Youth Dialogue for Peace Association',
    category: 'leadership',
    issued: '2025-11',
  },
  {
    id: 'basic-jaws',
    name: 'Basic JAWS Training',
    issuer: 'Ethiopian Center for Disability and Development',
    category: 'accessibility',
    issued: '2025-05',
  },
  {
    id: 'digital-skills',
    name: 'Digital Skills Training',
    issuer: 'USAID',
    category: 'digital-skills',
    issued: '2024-12',
  },
  {
    id: 'peacebuilding',
    name: 'Peacebuilding and Education Training',
    issuer: 'European Union and British Council',
    category: 'leadership',
    issued: '2024-03',
  },
  {
    id: 'eshe-appreciation',
    name: 'Certificate of Appreciation, Youth Leadership and Disability Inclusion',
    issuer: 'e-SHE Project, Ministry of Education, Ethiopia',
    category: 'leadership',
  },
  {
    id: 'community-volunteer',
    name: 'University Community Volunteer Participation',
    issuer: 'Bahir Dar Institute of Technology, Women, Youth and Social Affairs',
    category: 'leadership',
  },
];
