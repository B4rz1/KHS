import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useT } from '@/lib/i18n';
import { KEYS, prefs } from '@/lib/storage';
import { Card, colors, Icon, PressableScale, Text } from '@/ui';

/** The event Chrome on Android fires when the site can be installed. */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const IOS_BLUE = '#007AFF';

/** The iOS Share symbol (a tray with an arrow up), as Safari draws it. */
function ShareGlyph({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={IOS_BLUE} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M8.5 9.5H7a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17 9.5h-1.5" />
      <Path d="M12 3.5v11M8.8 6.7 12 3.5l3.2 3.2" />
    </Svg>
  );
}

/** The iOS "Add to Home Screen" symbol (a rounded square with a plus). */
function AddGlyph({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.9} strokeLinecap="round">
      <Rect x={4} y={4} width={16} height={16} rx={4} />
      <Path d="M12 8.5v7M8.5 12h7" />
    </Svg>
  );
}

function detect() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return { ios: false, installed: true };
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
  return { ios, installed: !!installed };
}

/**
 * On the web only: invites people to add KHS to their Home Screen so it opens full screen like an app.
 * iPhone and iPad (Safari's Share menu) get three short steps; Android Chrome gets a one-tap Install button.
 * Hidden once KHS runs from the Home Screen, on computers, and after "Not now".
 */
export function InstallHint() {
  const t = useT();
  const [{ ios, installed }] = useState(detect);
  const [off, setOff] = useState(true);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    if (installed) return;
    void prefs.get(KEYS.installHintOff).then((v) => setOff(v === '1'));
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPrompt); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, [installed]);

  if (installed || off || (!ios && !prompt)) return null;
  const dismiss = () => { setOff(true); void prefs.set(KEYS.installHintOff, '1'); };

  const step = (n: number, glyph: React.ReactNode, label: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="caption" weight={700} color={colors.primaryDeeper}>{String(n)}</Text>
      </View>
      <Text variant="small" style={{ flex: 1 }}>{label}</Text>
      {glyph ? <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.bgMid, alignItems: 'center', justifyContent: 'center' }}>{glyph}</View> : null}
    </View>
  );

  return (
    <Card level={2} style={{ gap: 14, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Image source={{ uri: '/icons/icon-192.png' }} style={{ width: 52, height: 52, borderRadius: 12 }} accessibilityIgnoresInvertColors />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">{t('install.title')}</Text>
          <Text variant="small" color={colors.muted}>{t('install.text')}</Text>
        </View>
        <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel={t('install.dismiss')} hitSlop={10}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgMid, alignSelf: 'flex-start' }}>
          <Icon name="close" size={16} color={colors.muted} />
        </Pressable>
      </View>
      {ios ? (
        <View style={{ gap: 10 }}>
          {step(1, <ShareGlyph />, t('install.step1'))}
          {step(2, <AddGlyph />, t('install.step2'))}
          {step(3, null, t('install.step3'))}
        </View>
      ) : (
        <PressableScale onPress={() => { void prompt?.prompt(); void prompt?.userChoice.then(() => setPrompt(null)); }} accessibilityRole="button"
          style={{ minHeight: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
          <Icon name="plus" size={18} color={colors.white} />
          <Text variant="bodyStrong" color={colors.white}>{t('install.button')}</Text>
        </PressableScale>
      )}
    </Card>
  );
}
