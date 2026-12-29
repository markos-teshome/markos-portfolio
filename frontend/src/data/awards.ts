import type { Award } from '../types/content';

/** To show a photo or certificate, add an approved copy to public/images/awards and set `image` or `certificate`. */
export const awards: Award[] = [
  {
    id: 'second-rank',
    title: 'Second Rank',
    organisation: 'Faculty of Computing, Bahir Dar University',
    date: '2026',
    description: 'Final Year Project Competition, among 114 projects.',
    relatedProject: 'road-traffic-control-system',
  },
  {
    id: 'top-nine',
    title: 'Top 9 Final Year Projects',
    organisation: 'Bahir Dar University',
    date: '2026',
  },
  {
    id: 'best-idea',
    title: 'Best Project Idea Award',
    organisation: 'Amhara Region Innovation and Technology',
    date: '2025-02',
  },
];
