import type { Category, CategorizeResult, Severity } from './categorize';

interface CategoryRule {
  category: Category;
  patterns: RegExp[];
}

/**
 * Builds a case-insensitive word-boundary RegExp for a keyword or phrase,
 * allowing optional simple English plural suffixes on single/final words.
 *
 * @param phrase - Keyword or multi-word phrase to match.
 * @returns Compiled RegExp with word boundaries.
 */
function buildKeywordPattern(phrase: string): RegExp {
  const escaped = phrase
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');
  return new RegExp(`\\b${escaped}(?:s|es)?\\b`, 'i');
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Road',
    patterns: [
      'pothole',
      'road',
      'footpath',
      'speed breaker',
      'tar',
      'crack',
      'raste',
      'gundi',
      'gudda',
    ].map(buildKeywordPattern),
  },
  {
    category: 'Sanitation',
    patterns: [
      'garbage',
      'sewage',
      'toilet',
      'dump',
      'waste',
      'dead animal',
      'smell',
      'kasa rashi',
      'kasa',
    ].map(buildKeywordPattern),
  },
  {
    category: 'Water',
    patterns: [
      'water',
      'leak',
      'pipe',
      'supply',
      'contaminated',
      'tanker',
      'neeru',
    ].map(buildKeywordPattern),
  },
  {
    category: 'Electricity',
    patterns: [
      'streetlight',
      'light',
      'power',
      'wire',
      'transformer',
      'electric',
      'current',
      'vidyut',
      'bele',
    ].map(buildKeywordPattern),
  },
];

const HIGH_SEVERITY_PATTERNS: RegExp[] = [
  'school',
  'hospital',
  'accident',
  'danger',
  'urgent',
  'emergency',
  'child',
  'elderly',
  'aaspatre',
].map(buildKeywordPattern);

const SCHOOL_PATTERN = buildKeywordPattern('school');
const HATIRA_PATTERN = buildKeywordPattern('hatira');

const LOW_SEVERITY_PATTERNS: RegExp[] = ['small', 'minor', 'slight'].map(
  buildKeywordPattern
);

/**
 * Checks whether any pattern in the list matches the normalized description.
 *
 * @param text - Normalized complaint description.
 * @param patterns - Array of compiled keyword regular expressions.
 * @returns True if at least one pattern matches.
 */
function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

/**
 * Classifies a civic complaint offline using deterministic English and
 * Kannada-transliterated keyword rules.
 *
 * @param description - Citizen complaint text.
 * @returns `{ category, severity }` inferred from keyword matching.
 */
export function keywordFallback(description: string): CategorizeResult {
  const text = typeof description === 'string' ? description.trim() : '';
  if (text.length === 0) {
    return { category: 'Other', severity: 'Medium' };
  }

  let category: Category = 'Other';
  for (const rule of CATEGORY_RULES) {
    if (matchesAny(text, rule.patterns)) {
      category = rule.category;
      break;
    }
  }

  let severity: Severity = 'Medium';
  const isNearSchool =
    HATIRA_PATTERN.test(text) && SCHOOL_PATTERN.test(text);

  if (isNearSchool || matchesAny(text, HIGH_SEVERITY_PATTERNS)) {
    severity = 'High';
  } else if (matchesAny(text, LOW_SEVERITY_PATTERNS)) {
    severity = 'Low';
  }

  return { category, severity };
}
