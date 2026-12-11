import type { LanguageCode } from '@khs/i18n';
import type { Profile } from '@/lib/queries';

/** A person's name in the chosen language: stored spelling first, then the content dictionary. */
export function personName(p: Pick<Profile, 'fullName' | 'names'> | undefined, lang: LanguageCode, tc: (s: string) => string): string {
  if (!p) return '';
  const stored = p.names?.[lang];
  return stored || tc(p.fullName);
}

const TITLES = /^(Dr\.?|Nurse|Pharmacist|د\.?|دکتۆر|الدكتور|پەرستار|الممرضة|الممرض|دەرمانساز|الصيدلي|الصيدلانية)$/;

/**
 * Initials for an avatar, from the name as shown on screen. Kurdish and Arabic letters are kept apart with a
 * zero-width non-joiner, so two initials read as two letters and do not join into a word.
 */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => w && !TITLES.test(w));
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0] ?? '');
  const arabicScript = letters.some((l) => /[؀-ۿ]/.test(l));
  return arabicScript ? letters.join('‌') : letters.join('').toUpperCase();
}
