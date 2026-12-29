import type { ReactNode } from 'react';
import type { ProjectArtKind } from '@/types/content';
import { cn } from '@/utils/cn';

/**
 * Original illustrations shown until real screenshots exist. All share a
 * 480x320 canvas. Colors come from the project's tint (see .tint-* in index.css).
 */
const bg = 'var(--t-bg)';
const faint = 'var(--t-soft)';
const brand = 'var(--t-main)';
const light = 'var(--t-main)';
const accent = 'var(--t-accent)';
const ink = 'var(--ink)';
const surface = 'var(--surface)';
/** Paper and ink inside the illustrations, light in both themes. */
const paper = 'var(--t-paper)';
const dark = 'var(--t-ink)';
const ethiopic = { fontFamily: "var(--ethiopic), Ebrima, sans-serif", fontWeight: 600 };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const diamond = (x: number, y: number, r: number) => `M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}z`;

/** Deterministic QR-like cells. Decorative, not scannable. */
const qrCells = range(121)
  .filter((i) => {
    const x = i % 11;
    const y = Math.floor(i / 11);
    const finder = (x < 4 && y < 4) || (x > 6 && y < 4) || (x < 4 && y > 6);
    return !finder && (x * 7 + y * 13 + x * y * 3) % 5 < 2;
  })
  .map((i) => `M${(i % 11) * 9} ${Math.floor(i / 11) * 9}h9v9h-9z`)
  .join('');

const art: Record<ProjectArtKind, ReactNode> = {
  // Paper citations on the left become a record on a phone and a dashboard.
  intersection: (
    <>
      <path d="M0 236h480v84H0z" fill={faint} />
      <path d="M0 278h480" stroke={bg} strokeWidth="5" strokeDasharray="26 18" />
      <g fill={paper}>
        <rect x="40" y="86" width="96" height="124" rx="6" transform="rotate(-9 88 148)" opacity=".55" />
        <rect x="48" y="80" width="96" height="124" rx="6" transform="rotate(-3 96 142)" />
      </g>
      <g transform="rotate(-3 96 142)" stroke={faint} strokeWidth="6" strokeLinecap="round">
        <path d="M62 102h40M62 122h66M62 140h66M62 158h48" />
        <path d="M100 184h26" stroke={brand} />
      </g>
      <path d="M156 142h44" stroke={brand} strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" />
      <path d="m198 132 12 10-12 10" fill="none" stroke={brand} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="254" y="52" width="192" height="138" rx="10" fill={paper} />
      <path d="M254 76h192" stroke={bg} strokeWidth="3" />
      <g fill={faint}>
        <circle cx="268" cy="64" r="3.5" />
        <circle cx="280" cy="64" r="3.5" />
        <circle cx="292" cy="64" r="3.5" />
      </g>
      <g fill={brand}>
        <path d="M322 150h16v24h-16zM346 128h16v46h-16zM370 140h16v34h-16zM394 106h16v68h-16z" />
        <path d="M418 118h16v56h-16z" fill={accent} />
      </g>
      <path d="M322 94h54" stroke={faint} strokeWidth="6" strokeLinecap="round" />
      <rect x="222" y="82" width="82" height="152" rx="13" fill={dark} />
      <rect x="228" y="88" width="70" height="140" rx="8" fill={paper} />
      <path d="M240 106h32M240 120h46M240 134h40" stroke={faint} strokeWidth="6" strokeLinecap="round" />
      <path d={diamond(263, 172, 19)} fill={accent} />
      <path d="m255 172 6 6 11-12" fill="none" stroke={paper} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="238" y="206" width="50" height="12" rx="6" fill={brand} />
      <g>
        <path d="M40 304v-80" stroke={dark} strokeWidth="5" />
        <rect x="27" y="206" width="26" height="62" rx="8" fill={dark} />
        <circle cx="40" cy="219" r="6" fill={faint} />
        <circle cx="40" cy="237" r="6" fill={faint} />
        <circle cx="40" cy="255" r="6" fill={accent} />
      </g>
      <g transform="translate(120 252)">
        <path d="M0 26c0-7 4-10 11-11l9-12c2-3 5-3 8-3h26c5 0 8 2 11 5l9 10 16 3c6 1 8 5 8 10v6H0z" fill={brand} />
        <path d="M27 14l6-8h12v8zM51 6h7l8 8H51z" fill={bg} />
        <circle cx="22" cy="34" r="9" fill={dark} />
        <circle cx="74" cy="34" r="9" fill={dark} />
      </g>
    </>
  ),
  fidel: (
    <>
      <g style={ethiopic} fontSize="42" textAnchor="middle">
        {['ሀሁሂሃሄህሆ', 'ለሉሊላሌልሎ', 'መሙሚማሜምሞ'].map((row, y) =>
          [...row].map((letter, x) => (
            <g key={letter}>
              <path
                d={`M${32 + x * 60} ${62 + y * 68}h56v64h-56z`}
                fill={y === 1 && x === 3 ? brand : faint}
              />
              <text x={60 + x * 60} y={109 + y * 68} fill={y === 1 && x === 3 ? '#fff' : light}>
                {letter}
              </text>
            </g>
          )),
        )}
      </g>
      <path d="M32 40h416M32 282h416" stroke={brand} strokeWidth="3" />
      <path d={diamond(240, 40, 8) + diamond(240, 282, 8)} fill={accent} />
    </>
  ),
  transit: (
    <>
      <g fill="none" strokeWidth="8" strokeLinejoin="bevel">
        <path d="M0 250h90l80-80h70l60-60V0" stroke={brand} />
        <path d="M0 90h110l80 80v150" stroke={light} />
        <path d="M60 320v-40l110-110h130" stroke={accent} strokeWidth="4" />
      </g>
      {[
        [90, 250],
        [110, 90],
        [190, 240],
        [300, 60],
      ].map(([x, y]) => (
        <path key={`${x}-${y}`} d={diamond(x, y, 12)} fill={surface} stroke={ink} strokeWidth="3" />
      ))}
      <path d={diamond(180, 170, 20)} fill={surface} stroke={accent} strokeWidth="5" />
      <g transform="translate(306 146)">
        <path d="M0 0h139v139H0z" fill={surface} stroke={light} strokeWidth="2" />
        <g transform="translate(20 20)" fill={ink}>
          <path d={qrCells} />
          <path
            fillRule="evenodd"
            d="M0 0h27v27H0zM5 5v17h17V5zM10 10h7v7h-7zM72 0h27v27H72zM77 5v17h17V5zM82 10h7v7h-7zM0 72h27v27H0zM5 77v17h17V77zM10 82h7v7h-7z"
          />
        </g>
      </g>
    </>
  ),
  tokens: (
    <>
      <g style={ethiopic} fontSize="30" textAnchor="middle">
        {['ሰላም', 'አማርኛ', 'ቋንቋ', 'ጥሩ'].map((word, i) => (
          <g key={word}>
            <path d={`M${28 + i * 108} 40h100v56H${28 + i * 108}z`} fill={faint} />
            <text x={78 + i * 108} y={79} fill={ink}>
              {word}
            </text>
          </g>
        ))}
      </g>
      <g stroke={brand} strokeWidth="1.5" opacity=".75">
        {range(4).flatMap((i) =>
          range(5).map((j) => <path key={`${i}${j}`} d={`M${78 + i * 108} 96 ${80 + j * 80} 172`} />),
        )}
        {range(5).flatMap((j) =>
          range(2).map((k) => <path key={`o${j}${k}`} d={`M${80 + j * 80} 172 ${150 + k * 180} 250`} />),
        )}
      </g>
      {range(5).map((j) => (
        <path key={j} d={diamond(80 + j * 80, 172, 13)} fill={j === 2 ? accent : brand} />
      ))}
      <path d="M90 250h120v34H90z" fill={brand} />
      <path d="M270 250h120v34H270z" fill={surface} stroke={light} strokeWidth="2" />
    </>
  ),
  // The four things traded on the marketplace.
  market: (
    <>
      <g fill={paper}>
        <rect x="56" y="34" width="178" height="120" rx="12" />
        <rect x="246" y="34" width="178" height="120" rx="12" />
        <rect x="56" y="166" width="178" height="120" rx="12" />
        <rect x="246" y="166" width="178" height="120" rx="12" />
      </g>
      <g transform="translate(94 66)">
        <path d="M0 30c0-8 5-12 13-13L25 3c3-3 6-3 9-3h31c6 0 10 2 13 6l10 11 14 3c7 1 10 6 10 12v7H0z" fill={brand} />
        <path d="M33 16l8-9h13v9zM60 7h7l9 9H60z" fill={paper} />
        <circle cx="26" cy="40" r="10" fill={dark} />
        <circle cx="84" cy="40" r="10" fill={dark} />
      </g>
      <g transform="translate(296 48)">
        <path d="M0 36 39 4l39 32v38H0z" fill={faint} />
        <path d="M-9 40 39 0l48 40" fill="none" stroke={brand} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M31 48h17v26H31z" fill={accent} />
      </g>
      <g transform="translate(94 184)">
        <path d="m0 40 52-26 52 26-52 26z" fill={faint} stroke={brand} strokeWidth="4" strokeLinejoin="round" />
        <path d="m26 27 52 26M78 27 26 53" stroke={brand} strokeWidth="3" strokeDasharray="5 6" />
        <path d="M52 42V8" stroke={dark} strokeWidth="4" />
        <path d="M52 6h26l-7 8 7 8H52z" fill={accent} />
      </g>
      <g transform="translate(290 182)">
        <path d="M22 34V6h34l8 28h20v18H8V34z" fill={brand} />
        <path d="M30 14h20l5 18H30z" fill={paper} />
        <path d="M76 34V14" stroke={dark} strokeWidth="6" />
        <circle cx="24" cy="52" r="17" fill={dark} />
        <circle cx="24" cy="52" r="6" fill={faint} />
        <circle cx="78" cy="58" r="11" fill={dark} />
      </g>
      <g fill={brand}>
        <path d="M112 134h66v6h-66zM302 134h66v6h-66zM112 266h66v6h-66zM302 266h66v6h-66z" opacity=".35" />
      </g>
    </>
  ),
  board: (
    <>
      {[3, 2, 4].map((count, col) => (
        <g key={col}>
          <path d={`M${54 + col * 128} 36h116v248H${54 + col * 128}z`} fill={faint} />
          <path d={`M${66 + col * 128} 54h44`} stroke={light} strokeWidth="6" />
          {range(count).map((row) => {
            const active = col === 1 && row === 0;
            return (
              <path
                key={row}
                d={`M${64 + col * 128} ${72 + row * 50}h96v40h-96z`}
                fill={active ? accent : col === 2 ? brand : surface}
              />
            );
          })}
        </g>
      ))}
    </>
  ),
  // Two travelers on one route, talking on the way.
  river: (
    <>
      <path d="M0 236c70-34 120-34 190-6s140 30 290-26v116H0z" fill={faint} />
      <path d="M0 268c80-28 130-24 196 0s150 20 284-22v74H0z" fill={brand} opacity=".35" />
      <path d="M58 214C120 96 300 60 424 98" fill="none" stroke={brand} strokeWidth="4" strokeDasharray="1 11" strokeLinecap="round" />
      <path d={diamond(58, 214, 11) + diamond(424, 98, 11)} fill={brand} />
      <path d={diamond(58, 214, 4) + diamond(424, 98, 4)} fill={paper} />
      <g transform="translate(222 92) rotate(-14)">
        <path d="M0 26 92 0 58 58 38 40z" fill={paper} />
        <path d="M92 0 38 40v24l11-15z" fill={accent} />
      </g>
      <g>
        <circle cx="136" cy="196" r="17" fill={dark} />
        <path d="M106 252c0-22 12-34 30-34s30 12 30 34z" fill={brand} />
        <circle cx="336" cy="190" r="17" fill={dark} />
        <path d="M306 246c0-22 12-34 30-34s30 12 30 34z" fill={accent} />
      </g>
      <path d="M96 112h84a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-32l-14 14v-14H96a10 10 0 0 1-10-10v-26a10 10 0 0 1 10-10z" fill={paper} />
      <path d="M102 128h70M102 142h44" stroke={faint} strokeWidth="6" strokeLinecap="round" />
      <path d="M310 126h70a10 10 0 0 1 10 10v12a10 10 0 0 1-10 10h-30l-14 12v-12h-26a10 10 0 0 1-10-10v-12a10 10 0 0 1 10-10z" fill={brand} />
      <g fill={paper}>
        <circle cx="328" cy="142" r="4" />
        <circle cx="345" cy="142" r="4" />
        <circle cx="362" cy="142" r="4" />
      </g>
    </>
  ),
  // Separate rooms for each group, with one conversation open.
  chat: (
    <>
      <rect x="44" y="40" width="392" height="240" rx="14" fill={paper} />
      <path d="M58 40h94v240H58a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14z" fill={faint} />
      {range(4).map((i) => (
        <g key={i}>
          {i === 1 && <rect x="54" y={102} width="88" height="42" rx="8" fill={paper} />}
          <path d={diamond(74, 73 + i * 50, 11)} fill={i === 1 ? accent : brand} />
          <path d={`M94 ${73 + i * 50}h34`} stroke={brand} strokeWidth="6" strokeLinecap="round" opacity={i === 1 ? 1 : 0.45} />
        </g>
      ))}
      <circle cx="184" cy="84" r="13" fill={dark} />
      <rect x="206" y="64" width="142" height="42" rx="10" fill={bg} />
      <path d="M220 79h100M220 92h62" stroke={faint} strokeWidth="6" strokeLinecap="round" />
      <rect x="258" y="122" width="126" height="42" rx="10" fill={brand} />
      <path d="M272 137h94M272 150h56" stroke={paper} strokeWidth="6" strokeLinecap="round" opacity=".85" />
      <circle cx="406" cy="144" r="13" fill={accent} />
      <circle cx="184" cy="200" r="13" fill={brand} />
      <rect x="206" y="180" width="118" height="42" rx="10" fill={bg} />
      <path d="M220 195h82M220 208h46" stroke={faint} strokeWidth="6" strokeLinecap="round" />
      <rect x="172" y="240" width="244" height="24" rx="12" fill="none" stroke={faint} strokeWidth="3" />
      <path d={diamond(400, 252, 7)} fill={accent} />
    </>
  ),
  match: (
    <>
      <g stroke={light} strokeWidth="2" fill="none">
        <path d="M130 70 350 160M130 160 350 70M130 250h220" opacity=".5" />
        <path d="M130 160h60l100 90h60" stroke={accent} strokeWidth="5" />
      </g>
      {[70, 160, 250].map((y) => (
        <g key={y}>
          <path d={`M74 ${y - 32}h64v64H74z`} fill={y === 160 ? brand : faint} />
          <path d={diamond(374, y, 38)} fill={y === 250 ? brand : faint} />
        </g>
      ))}
      <path d={diamond(106, 160, 12) + diamond(374, 250, 12)} fill={accent} />
    </>
  ),
  // Text is highlighted line by line while it is read aloud.
  modules: (
    <>
      <rect x="44" y="36" width="272" height="248" rx="12" fill={paper} />
      <g style={ethiopic} fontSize="40" textAnchor="middle">
        {['ሀ', 'ለ', 'ሐ', 'መ'].map((letter, i) => (
          <g key={letter}>
            <rect x={64 + i * 60} y="56" width="52" height="56" rx="8" fill={i === 1 ? accent : bg} />
            <text x={90 + i * 60} y="98" fill={i === 1 ? paper : brand}>
              {letter}
            </text>
          </g>
        ))}
      </g>
      <rect x="60" y="150" width="188" height="24" rx="6" fill={faint} />
      <g strokeWidth="8" strokeLinecap="round" stroke={faint}>
        <path d="M70 138h200" />
        <path d="M70 162h112" stroke={brand} />
        <path d="M190 162h44" stroke={paper} />
        <path d="M70 188h216M70 212h170M70 236h206M70 260h110" />
      </g>
      <g transform="translate(340 62)">
        <circle cx="46" cy="46" r="46" fill={brand} />
        <path d="m36 27 32 19-32 19z" fill={paper} strokeLinejoin="round" />
      </g>
      <g stroke={brand} strokeWidth="7" strokeLinecap="round">
        {[14, 30, 48, 26, 40, 18].map((h, i) => (
          <path key={i} d={`M${344 + i * 17} ${206 - h / 2}v${h}`} stroke={i < 3 ? accent : brand} />
        ))}
      </g>
      <path d="M344 262h86" stroke={faint} strokeWidth="8" strokeLinecap="round" />
      <path d="M344 262h38" stroke={accent} strokeWidth="8" strokeLinecap="round" />
    </>
  ),
};

export function ProjectArt({ kind, label, className }: { kind: ProjectArtKind; label: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 480 320"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className={cn('block size-full bg-(--t-bg)', className)}
    >
      {art[kind]}
    </svg>
  );
}
