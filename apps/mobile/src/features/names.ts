import type { LanguageCode } from '@khs/i18n';
import type { Profile } from '@/lib/queries';

/** A person's name in the chosen language: stored spelling first, then the content dictionary. */
export function personName(p: Pick<Profile, 'fullName' | 'names'> | undefined, lang: LanguageCode, tc: (s: string) => string): string {
  if (!p) return '';
  const stored = p.names?.[lang];
  return stored || tc(p.fullName);
}
