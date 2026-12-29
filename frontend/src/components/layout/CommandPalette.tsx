import { BookOpen, FileText, FolderOpen, Languages, Search, SunMoon, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { languages } from '@/config/languages';
import { useLanguage, usePortfolio } from '@/context/portfolio-context';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/utils/cn';
import { mainLinks, moreLinks } from './navigation';

interface Command {
  id: string;
  label: string;
  /** Extra words to match, such as technologies or the English name. */
  keywords?: string;
  group: string;
  icon: LucideIcon;
  run: () => void;
}

const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.userAgent);

/**
 * Search and commands, opened with Ctrl+K or Cmd+K. Built on a native modal
 * dialog, which handles focus trapping, Escape and returning focus on close.
 */
export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projects, resumes } = usePortfolio();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();

  const open = () => {
    if (dialog.current?.open) return;
    setQuery('');
    setActive(0);
    dialog.current?.showModal();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      // Another dialog, such as the image viewer, keeps priority.
      else if (!document.querySelector('dialog[open]')) open();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => void navigate(to);
    return [
      ...[...mainLinks, ...moreLinks].map((link) => ({
        id: link.to,
        label: t(`nav.${link.key}`),
        keywords: link.key,
        group: t('palette.pages'),
        icon: BookOpen,
        run: go(link.to),
      })),
      ...projects.map((project) => ({
        id: project.slug,
        label: project.title,
        keywords: `${project.slug.replaceAll('-', ' ')} ${project.technologies.join(' ')}`,
        group: t('palette.projects'),
        icon: FolderOpen,
        run: go(`/projects/${project.slug}`),
      })),
      ...resumes.map((resume) => ({
        id: resume.path,
        label: resume.title,
        keywords: `resume cv ${resume.id}`,
        group: t('palette.documents'),
        icon: FileText,
        run: go(resume.path),
      })),
      {
        id: 'theme',
        label: t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark'),
        keywords: 'theme dark light',
        group: t('palette.preferences'),
        icon: SunMoon,
        run: toggleTheme,
      },
      ...languages
        .filter((item) => item.code !== language)
        .map((item) => ({
          id: `language-${item.code}`,
          label: t('palette.switchLanguage', { language: item.name }),
          keywords: `language english amharic ${item.name}`,
          group: t('palette.preferences'),
          icon: Languages,
          run: () => setLanguage(item.code),
        })),
    ];
  }, [t, navigate, projects, resumes, theme, toggleTheme, language, setLanguage]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = commands.filter((command) => {
    const text = `${command.label} ${command.keywords ?? ''}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const groups = [...new Set(shown.map((command) => command.group))];
  const optionId = (index: number) => `${listId}-${index}`;

  const choose = (command: Command | undefined) => {
    if (!command) return;
    dialog.current?.close();
    command.run();
  };

  const move = (index: number) => {
    if (shown.length === 0) return;
    const next = (index + shown.length) % shown.length;
    setActive(next);
    document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowDown: () => move(active + 1),
      ArrowUp: () => move(active - 1),
      Home: () => move(0),
      End: () => move(shown.length - 1),
      Enter: () => choose(shown[active]),
    };
    const action = actions[event.key];
    if (!action || event.nativeEvent.isComposing) return;
    event.preventDefault();
    action();
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={t('palette.open')}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        title={`${t('palette.open')} (${isMac ? '⌘' : 'Ctrl'} K)`}
        className="grid size-11 place-items-center rounded-[10px] text-muted transition-colors hover:bg-bg-alt hover:text-ink"
      >
        <Search aria-hidden className="size-5" />
      </button>
      <dialog
        ref={dialog}
        aria-label={t('palette.title')}
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
        className="modal mx-auto mb-auto mt-[12vh] max-h-[70dvh] w-[min(40rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-lift open:flex open:flex-col"
      >
        <div className="flex items-center gap-3 border-b border-line pl-4 pr-2">
          <Search aria-hidden className="size-5 shrink-0 text-muted" />
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={shown.length > 0 ? optionId(active) : undefined}
            aria-autocomplete="list"
            aria-label={t('palette.placeholder')}
            placeholder={t('palette.placeholder')}
            autoComplete="off"
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
              list.current?.scrollTo({ top: 0 });
            }}
            onKeyDown={onKeyDown}
            className="min-h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <button
            type="button"
            aria-label={t('palette.close')}
            onClick={() => dialog.current?.close()}
            className="grid size-11 shrink-0 place-items-center rounded-[10px] text-muted hover:bg-bg-alt hover:text-ink"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <ul ref={list} id={listId} role="listbox" aria-label={t('palette.results')} className="min-h-0 flex-1 overflow-y-auto p-2">
          {groups.map((group) => (
            <li key={group} role="presentation">
              <p role="presentation" className="px-3 pb-1 pt-3 text-sm text-muted">
                {group}
              </p>
              <ul role="group" aria-label={group}>
                {shown.map((command, index) => {
                  if (command.group !== group) return null;
                  const Icon = command.icon;
                  return (
                    <li
                      key={command.id}
                      id={optionId(index)}
                      role="option"
                      aria-selected={index === active}
                      onClick={() => choose(command)}
                      onPointerMove={() => setActive(index)}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 leading-snug',
                        index === active && 'bg-brand-faint',
                      )}
                    >
                      <Icon aria-hidden className="size-[1.125rem] shrink-0 text-brand-text" />
                      {command.label}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        {shown.length === 0 && (
          <p role="status" className="px-5 pb-8 pt-4 text-center text-muted">
            {t('palette.empty')}
          </p>
        )}
        <p aria-hidden className="hidden gap-5 border-t border-line px-5 py-2.5 text-sm text-muted md:flex">
          <span>
            <kbd className="font-mono">↑↓</kbd> {t('palette.move')}
          </span>
          <span>
            <kbd className="font-mono">Enter</kbd> {t('palette.select')}
          </span>
          <span>
            <kbd className="font-mono">Esc</kbd> {t('palette.dismiss')}
          </span>
        </p>
      </dialog>
    </>
  );
}
