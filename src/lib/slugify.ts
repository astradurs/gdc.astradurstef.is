const ICELANDIC_MAP: Record<string, string> = {
  þ: 'th',
  æ: 'ae',
  ö: 'o',
  ð: 'd',
}

/**
 * Convert a restaurant name into an ASCII kebab-case id.
 * Lowercases before mapping Icelandic characters so uppercase forms
 * (e.g. `Þ`, `Æ`, `Ö`, `Ð`, `Á`, `Ó`) are handled identically to lowercase.
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[þæöð]/g, (char) => ICELANDIC_MAP[char] ?? char)
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
