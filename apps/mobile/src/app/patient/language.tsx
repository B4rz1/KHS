import { router } from 'expo-router';
import { LANGUAGES } from '@khs/i18n';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Screen } from '@/ui';
import { Choice } from '@/features/controls';

export default function Language() {
  const t = useT();
  const { lang, setLang } = useLang();
  const { actingFor } = useSession();
  const choose = async (code: (typeof LANGUAGES)[number]['code']) => {
    await setLang(code);
    if (!actingFor) void api('/me', { method: 'PATCH', body: { preferredLanguage: code } }).catch(() => undefined);
    router.back();
  };
  return (
    <Screen back title={t('menu.language')}>
      {LANGUAGES.map((l) => (
        <Choice key={l.code} selected={l.code === lang} onPress={() => void choose(l.code)} title={l.native} subtitle={l.english} />
      ))}
    </Screen>
  );
}
