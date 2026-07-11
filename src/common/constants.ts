/** Selectable values surfaced in the Telegram settings keyboards. */
export const PAGE_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 8] as const;

export interface BrandPalette {
  id: string;
  label: string;
  primary: string;
  accent: string;
}

export const BRAND_PALETTES: BrandPalette[] = [
  { id: 'indigo', label: '🔵 Indigo', primary: '#2563eb', accent: '#7c3aed' },
  { id: 'emerald', label: '🟢 Emerald', primary: '#059669', accent: '#10b981' },
  { id: 'rose', label: '🔴 Rose', primary: '#e11d48', accent: '#f43f5e' },
  { id: 'amber', label: '🟠 Amber', primary: '#d97706', accent: '#f59e0b' },
  { id: 'slate', label: '⚫ Slate', primary: '#0f172a', accent: '#475569' },
  { id: 'teal', label: '🟦 Teal', primary: '#0d9488', accent: '#14b8a6' },
];

export const DEFAULT_PALETTE = BRAND_PALETTES[0];

/** Common countries offered as quick-picks (free text also accepted). */
export const COUNTRY_QUICK_PICKS = [
  'United States',
  'United Kingdom',
  'Germany',
  'France',
  'Spain',
  'Italy',
  'Brazil',
  'Israel',
  'Japan',
  'India',
] as const;

export const PAGE_COUNT_MIN = 1;
export const PAGE_COUNT_MAX = 12;
