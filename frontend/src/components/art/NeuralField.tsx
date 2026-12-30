/** Points around the photo, which covers the middle of this 1000 x 1000 field (222 to 778). */
const NODES = [
  [262, 142], [368, 96], [478, 158], [592, 84], [700, 150], [812, 92], [920, 168],
  [846, 250], [950, 318], [838, 402], [966, 486], [848, 566], [944, 664], [842, 744],
  [926, 856], [770, 850], [660, 916], [548, 848], [430, 912], [318, 850], [204, 906], [176, 772],
  // Behind the photo, so that lines seem to come out from under it.
  [320, 262], [430, 274], [545, 258], [652, 268], [742, 330], [736, 470], [744, 610], [728, 712], [612, 738], [490, 726],
  [372, 740], [262, 716],
] as const;
const REACH = 190;
const EDGES = NODES.flatMap(([x1, y1], i) =>
  NODES.slice(i + 1).flatMap(([x2, y2]) => (Math.hypot(x2 - x1, y2 - y1) < REACH ? [{ x1, y1, x2, y2 }] : [])),
);
/** A small network of connected points behind the hero photo. Three signals travel along it (see index.css). */
export function NeuralField() {
  return (
    <div aria-hidden className="neural-field print:hidden">
      <svg viewBox="0 0 1000 1000" fill="none" className="neural-lines">
        <g stroke="currentColor" strokeOpacity="0.26">
          {EDGES.map((edge) => (
            <line key={`${edge.x1}-${edge.y1}-${edge.x2}`} {...edge} />
          ))}
        </g>
        {NODES.map(([x, y], i) => (
          <g key={`${x}-${y}`} className={i % 3 === 0 ? 'text-accent' : undefined} fill="currentColor">
            {i % 3 === 0 && <circle cx={x} cy={y} r="12" fillOpacity="0.14" />}
            <circle cx={x} cy={y} r={i % 3 === 0 ? 4 : 3} fillOpacity="0.75" />
          </g>
        ))}
      </svg>
      <span className="neural-signal" />
      <span className="neural-signal" />
      <span className="neural-signal" />
    </div>
  );
}
