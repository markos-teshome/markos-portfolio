import { Accessibility, Languages, Network, Route, ScanEye, Sparkle, Sprout, type LucideIcon } from 'lucide-react';

const known: Record<string, LucideIcon> = {
  'low-resource-nlp': Languages,
  transportation: Route,
  accessibility: Accessibility,
  'machine-learning': Network,
  'computer-vision': ScanEye,
  agriculture: Sprout,
};

/** An interest added in the dashboard later gets the plain mark. */
export const interestIcon = (id: string) => known[id] ?? Sparkle;

/** "Natural language processing for low-resource languages" is too long for a node. The part before the connecting word is enough. */
export const shortTitle = (title: string) => title.split(/ for | and |: /)[0];
