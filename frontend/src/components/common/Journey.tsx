import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/utils/cn';
import { buildJourney, type JourneyEvent } from '@/utils/journey';

const SHORT = 6;
const markers: Record<JourneyEvent['kind'], string> = {
  study: 'bg-indigo',
  work: 'bg-brand',
  leadership: 'bg-accent',
  award: 'bg-award',
};

/** Study, work, leadership and awards on one line. Shows the latest events until expanded. */
export function Journey() {
  const { t } = useTranslation();
  const { month } = useFormat();
  const events = buildJourney(usePortfolio());
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? events : events.slice(0, SHORT);

  const titleOf = (event: JourneyEvent) => {
    if (event.phase === 'started') return t('pages.about.journeyStarted', { title: event.title });
    if (event.phase === 'graduated') return t('pages.about.journeyGraduated', { title: event.title });
    return event.title;
  };

  return (
    <div>
      <ol id="journey-list" className="grid gap-x-8 md:grid-cols-2">
        {shown.map((event) => (
          <li key={event.id} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-t border-line py-4">
            <p className="text-[0.9375rem] text-muted">{month(event.date)}</p>
            <div>
              <p className="font-medium leading-snug">{titleOf(event)}</p>
              <p className="mt-0.5 text-[0.9375rem] text-muted">{event.detail}</p>
              <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                <span aria-hidden className={cn('size-2 rotate-45', markers[event.kind])} />
                {t(`pages.about.journeyKinds.${event.kind}`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {events.length > SHORT && (
        <Button
          variant="secondary"
          aria-expanded={expanded}
          aria-controls="journey-list"
          onClick={() => setExpanded((value) => !value)}
          className="mt-6"
        >
          {t(expanded ? 'pages.about.journeyLess' : 'pages.about.journeyMore')}
        </Button>
      )}
    </div>
  );
}
