/** The headline marks the words to stress with asterisks: "I build *these words* well." */
export const headlineParts = (headline: string) =>
  headline.split('*').map((text, i) => ({ text, stressed: i % 2 === 1 })).filter((part) => part.text);

export const plainHeadline = (headline: string) => headline.replaceAll('*', '');
