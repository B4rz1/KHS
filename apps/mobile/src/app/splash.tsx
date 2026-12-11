import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLang } from '@/lib/i18n';
import { useProfile } from '@/lib/queries';
import { KEYS, prefs } from '@/lib/storage';
import { personName } from '@/features/names';
import { KurdistanIntro } from '@/features/KurdistanIntro';

/** After sign-in: the Kurdistan intro (tap anywhere or Skip to move on; can be turned off in Profile), then home. */
export default function Splash() {
  const { lang, tc } = useLang();
  const me = useProfile();
  const [show, setShow] = useState<boolean | null>(null);
  useEffect(() => {
    void prefs.get(KEYS.introOff).then((v) => {
      if (v === '1') router.replace('/patient');
      else setShow(true);
    });
  }, []);
  if (!show) return <View style={{ flex: 1, backgroundColor: '#0A3D24' }} />;
  const first = me.data ? personName(me.data, lang, tc).split(' ')[0] ?? '' : '';
  return (
    <KurdistanIntro
      firstName={first}
      onDone={() => router.replace('/patient')}
    />
  );
}
