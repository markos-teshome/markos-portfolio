export const PALETTE_EVENT = 'mt:open-palette';

/** Opens the search dialog, which lives in the header, from anywhere on the page. */
export const openPalette = () => window.dispatchEvent(new Event(PALETTE_EVENT));
