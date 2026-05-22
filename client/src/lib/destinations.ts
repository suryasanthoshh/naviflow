export const ALL_VIBES = [
  'Luxury',
  'Budget',
  'Family',
  'Adventure',
  'Nature',
  'Mountains',
  'Beach',
  'Coastal',
  'Heritage',
  'Cultural',
  'Spiritual',
  'Food',
  'Nightlife',
  'Shopping',
  'Urban',
  'Off-beat',
  'Romantic',
  'Relaxed',
  'Architecture',
  'Wellness',
  'Bucket-list',
] as const;

export type Vibe = (typeof ALL_VIBES)[number];

export const REGIONS = ['Middle East', 'India', 'Other'] as const;
export type Region = (typeof REGIONS)[number];

export const BUDGET_TIERS = [
  { tier: 1 as const, label: 'Budget', symbol: '$', hint: 'Under $80/day' },
  { tier: 2 as const, label: 'Mid-range', symbol: '$$', hint: '$80–$250/day' },
  { tier: 3 as const, label: 'Luxury', symbol: '$$$', hint: '$250+/day' },
];

export const CHECKLIST_TEMPLATES: Array<{
  category: 'documents' | 'packing' | 'predeparture' | 'cultural';
  title: string;
  items: string[];
}> = [
  {
    category: 'documents',
    title: 'Documents',
    items: [
      'Passport — valid 6+ months',
      'Visa or eVisa printout',
      'Travel insurance policy',
      'Flight confirmations',
      'Hotel confirmations',
      'Driving license / IDP',
      'Copies of all docs in cloud',
    ],
  },
  {
    category: 'packing',
    title: 'Packing essentials',
    items: [
      'Phone + charger',
      'Power adapter (Type G / C)',
      'Headphones',
      'Reusable water bottle',
      'Sunscreen SPF 50',
      'Sunglasses',
      'Hat or scarf',
      'Comfortable walking shoes',
      'Light jacket for AC and mornings',
      'Medications + small first-aid',
    ],
  },
  {
    category: 'predeparture',
    title: 'Pre-departure',
    items: [
      'Inform bank of travel dates',
      'Set up eSIM or roaming',
      'Download offline maps',
      'Save key contacts',
      'Charge devices fully',
      'Pause home deliveries',
      'Set out-of-office',
    ],
  },
  {
    category: 'cultural',
    title: 'Cultural prep',
    items: [
      'Learn 5 polite phrases',
      'Read about local customs',
      'Pack modest clothing for religious sites',
      'Check public holidays during trip',
      'Note tipping norms',
      'Verify alcohol / dress rules',
    ],
  },
];

export const destinationChecklistAdditions = (countryCode: string): string[] => {
  const c = countryCode.toLowerCase();
  if (c.includes('saudi')) return ['Abaya / modest robe (women)', 'Long trousers for Haram', 'Umrah/Hajj papers if applicable'];
  if (c === 'uae' || c.includes('emirates')) return ['Shoulder cover for malls', 'Prayer time app installed'];
  if (c === 'india') return ['Anti-mosquito spray', 'Stomach meds (Imodium)', 'Filtered water bottle'];
  if (c.includes('jordan')) return ['Real hiking shoes for Petra', 'Jordan Pass (visa included)'];
  if (c === 'egypt') return ['Small USD bills for tipping', 'Modest cover for mosques'];
  if (c === 'oman') return ['4WD reservation if heading inland', 'Headscarf for Grand Mosque'];
  return [];
};
