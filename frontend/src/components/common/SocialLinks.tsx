import { Mail } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa6';
import { usePortfolio } from '@/context/portfolio-context';
import type { SocialLink } from '@/types/content';
import { cn } from '@/utils/cn';

const icons = { github: FaGithub, linkedin: FaLinkedin, email: Mail } satisfies Record<SocialLink['id'], unknown>;

/** Icon-only links by default; `detailed` shows the label and handle. */
export function SocialLinks({ detailed = false, className }: { detailed?: boolean; className?: string }) {
  const { socialLinks } = usePortfolio();
  return (
    <ul className={cn(detailed ? 'divide-y divide-line border-y border-line' : 'flex gap-1', className)}>
      {socialLinks.map(({ id, label, handle, url }) => {
        const Icon = icons[id];
        const external = id === 'email' ? {} : { target: '_blank', rel: 'noreferrer me' };
        return (
          <li key={id}>
            <a
              href={url}
              {...external}
              aria-label={detailed ? undefined : label}
              className={cn(
                'transition-colors',
                detailed
                  ? 'group flex min-h-14 items-center gap-4 py-3'
                  : 'grid size-11 place-items-center rounded-[10px] text-muted hover:bg-brand-faint hover:text-ink',
              )}
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              {detailed && (
                <span className="min-w-0">
                  <span className="block text-sm text-muted">{label}</span>
                  <span className="block break-words font-medium group-hover:text-brand-text">{handle}</span>
                </span>
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
