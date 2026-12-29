import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { siteUrl } from '@/services/config';

interface Crumb {
  label: string;
  path: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useTranslation();
  const all = [{ label: t('nav.home'), path: '/' }, ...items];
  return (
    <nav aria-label={t('nav.breadcrumb')}>
      <ol className="flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-muted">
        {all.map((crumb, i) => {
          const last = i === all.length - 1;
          return (
            <li key={crumb.path} className="flex items-center gap-2">
              {last ? (
                <span aria-current="page">{crumb.label}</span>
              ) : (
                <>
                  <Link to={crumb.path} className="inline-flex min-h-8 items-center hover:text-ink hover:underline">
                    {crumb.label}
                  </Link>
                  <span aria-hidden>/</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
      {siteUrl && (
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: all.map((crumb, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: crumb.label,
              item: siteUrl + crumb.path,
            })),
          })}
        </script>
      )}
    </nav>
  );
}
