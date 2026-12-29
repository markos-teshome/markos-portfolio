import type { Service } from '../types/content';

export const services: Service[] = [
  {
    id: 'website',
    title: 'Website Development',
    description: 'A fast, accessible site for a business, organization or personal brand.',
    deliverables: ['Responsive pages', 'Accessible markup', 'Basic search optimization'],
    icon: 'globe',
  },
  {
    id: 'web-app',
    title: 'Full-Stack Web Applications',
    description: 'A web product with accounts, data and the workflows your users need.',
    deliverables: ['React or Next.js frontend', 'Django or Express.js backend', 'PostgreSQL database'],
    icon: 'layers',
  },
  {
    id: 'mobile',
    title: 'Mobile Applications',
    description: 'A Flutter app that runs on Android and iOS from a single codebase.',
    deliverables: ['Flutter application', 'API integration', 'Release build'],
    icon: 'smartphone',
  },
  {
    id: 'api',
    title: 'REST API Development',
    description: 'A documented API for your app, or an integration with a service you already use.',
    deliverables: ['REST endpoints', 'Authentication', 'API documentation'],
    icon: 'plug',
  },
  {
    id: 'lms',
    title: 'Learning Management Systems',
    description: 'Moodle setup and interactive content for schools and training providers.',
    deliverables: ['Moodle configuration', 'Interactive activities', 'Course structure'],
    icon: 'graduation',
  },
  {
    id: 'support',
    title: 'Support and Customization',
    description: 'Fixes, changes and ongoing help for an existing WordPress or web project.',
    deliverables: ['Site customization', 'Troubleshooting', 'Handover notes'],
    icon: 'wrench',
  },
];
