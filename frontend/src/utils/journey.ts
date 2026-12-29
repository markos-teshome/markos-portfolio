import type { PartialDate, PortfolioContent } from '@/types/content';
import { monthIndex } from './format';

export interface JourneyEvent {
  id: string;
  kind: 'study' | 'work' | 'leadership' | 'award';
  /** Set for the two study events, which are worded as started or graduated. */
  phase?: 'started' | 'graduated';
  date: PartialDate;
  title: string;
  detail: string;
}

/** One timeline, newest first, assembled from the other sections so nothing is entered twice. */
export function buildJourney(
  content: Pick<PortfolioContent, 'education' | 'experience' | 'leadership' | 'awards'>,
): JourneyEvent[] {
  const { education, experience, leadership, awards } = content;
  const study = { kind: 'study', title: education.shortDegree, detail: education.university } as const;
  const events: JourneyEvent[] = [
    { ...study, id: 'started', phase: 'started', date: education.start },
    { ...study, id: 'graduated', phase: 'graduated', date: education.end },
    ...experience.map((role) => ({
      id: `work-${role.id}`,
      kind: 'work' as const,
      date: role.start,
      title: role.role,
      detail: role.organisation,
    })),
    ...leadership
      .filter((role) => role.featured)
      .map((role) => ({
        id: `leadership-${role.id}`,
        kind: 'leadership' as const,
        date: role.start,
        title: role.title,
        detail: role.organisation,
      })),
    ...awards.map((award) => ({
      id: `award-${award.id}`,
      kind: 'award' as const,
      date: award.date,
      title: award.title,
      detail: award.organisation,
    })),
  ];
  return events.sort((a, b) => monthIndex(b.date) - monthIndex(a.date));
}
