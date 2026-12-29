import type { Leadership } from '../types/content';

export const leadership: Leadership[] = [
  {
    id: 'eshe',
    title: 'Youth Advisory Group Ambassador',
    organisation: 'e-SHE, Ministry of Education, Ethiopia',
    start: '2023',
    end: '2026',
    description:
      'Encouraged students at Bahir Dar University to take part in AI, data science and other digital skills courses developed by the Ministry of Education and Arizona State University.',
    impact: { value: '12,000+', label: 'students reached across eight campuses' },
    activities: [
      'Outreach to more than 12,000 students',
      'Practical discussions across eight campuses',
      '20 promotional activities over three years',
    ],
    theme: 'youth',
    featured: true,
  },
  {
    id: 'special-needs-union',
    title: 'Volunteer Representative',
    organisation: 'BDU Special Needs Student Union',
    start: '2023',
    end: '2026',
    description:
      'Represented students with disabilities, advocated for accessible learning and equal participation, and raised awareness of barriers to inclusion.',
    theme: 'representation',
    featured: true,
  },
  {
    id: 'kefeta',
    title: 'Executive Leader',
    organisation: 'Kefeta Youth SACCO, Bahir Dar Branch',
    start: '2024',
    end: '2026',
    description:
      'Led committee activities on youth entrepreneurship and financial literacy, and coordinated member engagement.',
    theme: 'entrepreneurship',
    featured: true,
  },
  {
    id: 'ethio-telecom',
    title: 'Student Ambassador',
    organisation: 'Ethio Telecom',
    start: '2024-09',
    end: '2026-06',
    description: 'Represented Ethio Telecom among fellow students.',
    theme: 'youth',
    featured: true,
  },
  {
    id: 'ecdd-mobilizer',
    title: 'Program Mobilizer',
    organisation: 'Ethiopian Center for Disability and Development',
    start: '2023',
    end: '2026',
    description: 'Mobilized communities for disability inclusion and supported data collection for community programs.',
    theme: 'community',
  },
  {
    id: 'dream-more-founder',
    title: 'Co-Founder',
    organisation: 'Dream More Trading PLC',
    start: '2024',
    end: '2025',
    description:
      'Co-founded a digital services business and organized events promoting digital innovation at the university and in the city.',
    theme: 'entrepreneurship',
  },
];
