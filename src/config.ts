import { CategoryKey, FilterKey } from './types';

export const REQUEST_TIMEOUT_MS = 90_000;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const VALID_CATEGORIES: readonly CategoryKey[] = [
  'Pets',
  'Birds',
  'Ocean_Animals',
  'Other',
];

export const HERO_BANNER_IMAGE = '/src/assets/images/forest_hero_banner_1798358904468.jpg';

export const HABITAT_IMAGES: Record<CategoryKey, string> = {
  Pets: '/src/assets/images/habitat_pets_1798358904623.jpg',
  Birds: '/src/assets/images/habitat_birds_1798358904829.jpg',
  Ocean_Animals: '/src/assets/images/habitat_ocean_1798358907230.jpg',
  Other: '/src/assets/images/habitat_other_1798358906406.jpg',
};

export const CATEGORY_LABELS: Record<FilterKey, string> = {
  All: 'All Wildlife',
  Pets: 'Pets',
  Birds: 'Birds',
  Ocean_Animals: 'Ocean Animals',
  Other: 'Other',
};

export const CATEGORY_SHORT_LABELS: Record<FilterKey, string> = {
  All: 'All',
  Pets: 'Pets',
  Birds: 'Birds',
  Ocean_Animals: 'Ocean Animals',
  Other: 'Other',
};

export const CATEGORY_DESCRIPTIONS: Record<FilterKey, string> = {
  All: 'Your complete forest sanctuary archive.',
  Pets: 'Loyal companions and gentle house pets.',
  Birds: 'Songbirds, raptors, and winged wonders.',
  Ocean_Animals: 'Graceful marine life beneath the surface.',
  Other: 'Woodland scenes, wild creatures, and everything else.',
};

export const HABITAT_SUBTITLES: Record<CategoryKey, string> = {
  Pets: 'Dogs, cats & companions',
  Birds: 'Feathered forest & sky life',
  Ocean_Animals: 'Reefs, waves & marine life',
  Other: 'Wild flora, fauna & scenes',
};

export const CATEGORY_ACCENTS: Record<
  CategoryKey,
  { text: string; bg: string; border: string; solid: string }
> = {
  Pets: {
    text: '#7A4E2D',
    bg: '#F7F1EB',
    border: '#E6D6C7',
    solid: '#8B5E3C',
  },
  Birds: {
    text: '#8D5B1C',
    bg: '#FBF4E8',
    border: '#EBD9BC',
    solid: '#B4792B',
  },
  Ocean_Animals: {
    text: '#16555A',
    bg: '#EAF4F4',
    border: '#C6DFE0',
    solid: '#1D6B71',
  },
  Other: {
    text: '#224C3A',
    bg: '#EBF2EE',
    border: '#CDDCD4',
    solid: '#285943',
  },
};
