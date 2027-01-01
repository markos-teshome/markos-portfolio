import { useEffect, useRef } from 'react';
import { cn } from '@/utils/cn';

/** Nodes on each ring, from the inside out, and the ring's size relative to the thing in the middle. */
const RINGS = [
  { count: 8, reach: 1.32, turn: 0.016 },
  { count: 11, reach: 1.78, turn: -0.012 },
  { count: 13, reach: 2.34, turn: 0.009 },
  { count: 11, reach: 3.0, turn: -0.007 },
];
const SIGNALS = 5;
const FRAME = 1000 / 30;

interface Node {
  ring: number;
  angle: number;
  phase: number;
  x: number;
  y: number;
  /** Glows when a signal arrives, then fades. */
  heat: number;
}
interface Signal {
  from: Node;
  to: Node;
  at: number;
}

/** Fixed pseudo-random numbers, so that the network looks the same on every visit. */
const scatter = (i: number) => {
  const value = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};

function buildNodes(sparse: boolean): Node[] {
  return RINGS.flatMap((ring, r) =>
    Array.from({ length: sparse ? Math.ceil(ring.count * 0.7) : ring.count }, (_, i) => {
      const count = sparse ? Math.ceil(ring.count * 0.7) : ring.count;
      const seed = r * 40 + i;
      return {
        ring: r,
        angle: ((i + (scatter(seed) - 0.5) * 0.55) / count) * Math.PI * 2,
        phase: scatter(seed + 500) * Math.PI * 2,
        x: 0,
        y: 0,
        heat: 0,
      };
    }),
  );
}

/**
 * A small network arranged in rings around `anchor`, the element it belongs to. Neighbouring rings turn slowly in
 * opposite directions, so connections form and dissolve, and signals travel inwards from ring to ring.
 * One still picture on phones and with reduced motion. Nothing runs off screen.
 */
export function NeuralNetwork({ anchor, className }: { anchor?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen) return;
    const area = canvas.parentElement!;
    const small = window.matchMedia('(width < 64rem)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');

    let nodes = buildNodes(small.matches);
    let signals: Signal[] = [];
    let [width, height, centreX, centreY, unit] = [0, 0, 0, 0, 1];
    let colours = { line: '', node: '', signal: '' };
    let pointer: { x: number; y: number } | null = null;
    let [frame, last, time, visible] = [0, 0, 40, true];

    const readColours = () => {
      const style = getComputedStyle(document.documentElement);
      const read = (name: string) => style.getPropertyValue(name).trim();
      colours = { line: read('--net-line'), node: read('--net-node'), signal: read('--net-signal') };
    };

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      [width, height] = [box.width, box.height];
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      const target = anchor && area.querySelector(anchor);
      if (target) {
        const middle = target.getBoundingClientRect();
        centreX = middle.left - box.left + middle.width / 2;
        centreY = middle.top - box.top + middle.height / 2;
        unit = middle.width / 2;
      } else {
        [centreX, centreY, unit] = [width / 2, height / 2, Math.min(width, height) / 5];
      }
    };

    const place = () => {
      for (const node of nodes) {
        const ring = RINGS[node.ring];
        const angle = node.angle + time * ring.turn;
        const reach = unit * (ring.reach + Math.sin(time * 0.25 + node.phase) * 0.06);
        node.x = centreX + Math.cos(angle) * reach;
        node.y = centreY + Math.sin(angle) * reach * 0.94;
        if (!pointer) continue;
        const [dx, dy] = [pointer.x - node.x, pointer.y - node.y];
        const distance = Math.hypot(dx, dy);
        if (distance > 190 || distance < 1) continue;
        const pull = (1 - distance / 190) * 0.12;
        node.x += dx * pull;
        node.y += dy * pull;
        node.heat = Math.max(node.heat, (1 - distance / 190) * 0.7);
      }
    };

    /** 0 to 1. Fades with distance, so a connection never appears or breaks at once. */
    const strength = (a: Node, b: Node) => {
      if (Math.abs(a.ring - b.ring) !== 1) return 0;
      const limit = unit * (0.85 + Math.max(a.ring, b.ring) * 0.22);
      return Math.max(0, 1 - Math.hypot(a.x - b.x, a.y - b.y) / limit);
    };

    const inwards = (from: Node) => {
      const options = nodes
        .filter((node) => node.ring === from.ring - 1)
        .map((node) => ({ node, value: strength(from, node) }))
        .filter((option) => option.value > 0.12)
        .sort((a, b) => b.value - a.value);
      return options[Math.floor(Math.random() * Math.min(2, options.length))]?.node;
    };

    const start = (): Signal | undefined => {
      const outer = nodes.filter((node) => node.ring === RINGS.length - 1);
      const from = outer[Math.floor(Math.random() * outer.length)];
      const to = from && inwards(from);
      return to && { from, to, at: 0 };
    };

    const dot = (x: number, y: number, size: number) => {
      pen.beginPath();
      pen.arc(x, y, size, 0, Math.PI * 2);
      pen.fill();
    };

    const draw = () => {
      pen.clearRect(0, 0, width, height);
      pen.lineWidth = 1;
      pen.strokeStyle = colours.line;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const value = strength(nodes[i], nodes[j]);
          if (value <= 0) continue;
          pen.globalAlpha = Math.min(0.6, value * 0.75 + (nodes[i].heat + nodes[j].heat) * 0.12 * value);
          pen.beginPath();
          pen.moveTo(nodes[i].x, nodes[i].y);
          pen.lineTo(nodes[j].x, nodes[j].y);
          pen.stroke();
        }
      }
      for (const node of nodes) {
        pen.fillStyle = node.heat > 0.25 ? colours.signal : colours.node;
        pen.globalAlpha = 0.1 + node.heat * 0.14;
        dot(node.x, node.y, 7 + node.heat * 5);
        pen.globalAlpha = 0.62 + node.heat * 0.38;
        dot(node.x, node.y, node.ring === 0 ? 2.8 : 2.2);
      }
      pen.fillStyle = colours.signal;
      for (const { from, to, at } of signals) {
        for (let tail = 0; tail < 7; tail++) {
          const place = at - tail * 0.035;
          if (place < 0) break;
          pen.globalAlpha = 0.9 * (1 - tail / 7) * Math.min(1, at * 6);
          dot(from.x + (to.x - from.x) * place, from.y + (to.y - from.y) * place, 2.3 - tail * 0.22);
        }
      }
      pen.globalAlpha = 1;
    };

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const passed = now - last;
      if (passed < FRAME) return;
      last = now;
      const seconds = Math.min(passed, 100) / 1000;
      time += seconds;
      for (const node of nodes) node.heat = Math.max(0, node.heat - seconds * 0.9);
      place();
      if (signals.length < SIGNALS && Math.random() < 0.06) {
        const signal = start();
        if (signal) signals.push(signal);
      }
      signals = signals.filter((signal) => {
        signal.at += seconds * 0.75;
        if (signal.at < 1) return true;
        signal.to.heat = 1;
        const next = inwards(signal.to);
        if (!next) return false;
        [signal.from, signal.to, signal.at] = [signal.to, next, 0];
        return true;
      });
      draw();
    };

    const update = () => {
      cancelAnimationFrame(frame);
      const moving = !small.matches && !still.matches;
      if (!moving) signals = [];
      place();
      draw();
      if (moving && visible && !document.hidden) frame = requestAnimationFrame(step);
    };
    const reset = () => {
      nodes = buildNodes(small.matches);
      signals = [];
      measure();
      update();
    };
    const recolour = () => {
      readColours();
      draw();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const onLeave = () => (pointer = null);

    readColours();
    const sizes = new ResizeObserver(() => {
      measure();
      place();
      draw();
    });
    sizes.observe(canvas);
    const target = anchor && area.querySelector(anchor);
    if (target) sizes.observe(target);
    const themes = new MutationObserver(recolour);
    themes.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    view.observe(canvas);
    small.addEventListener('change', reset);
    still.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    area.addEventListener('pointermove', onMove);
    area.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      themes.disconnect();
      view.disconnect();
      small.removeEventListener('change', reset);
      still.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      area.removeEventListener('pointermove', onMove);
      area.removeEventListener('pointerleave', onLeave);
    };
  }, [anchor]);

  return <canvas ref={ref} aria-hidden className={cn('network print:hidden', className)} />;
}
