import { Play } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProjectVideo as Video } from '@/types/content';
import { hasAsset } from '@/utils/assets';
import { youtubeId } from '@/utils/video';

/** A demonstration video. YouTube is contacted only after the visitor presses play. */
export function ProjectVideo({ video }: { video: Video }) {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  const id = youtubeId(video.url);
  const frame = 'aspect-video w-full rounded-2xl border border-line bg-black';

  if (!id) {
    if (!hasAsset(video.url)) return null;
    return <video src={video.url} controls preload="metadata" title={video.title} className={frame} />;
  }
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
        title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        className={frame}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group grid aspect-video w-full place-items-center rounded-2xl bg-linear-to-br from-(--panel-from) to-(--panel-to) text-white"
    >
      <span className="flex flex-col items-center gap-4 px-6 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-white text-(--on-panel)">
          <Play aria-hidden className="ml-1 size-7" />
        </span>
        <span className="font-medium">{t('gallery.play', { title: video.title })}</span>
      </span>
    </button>
  );
}
