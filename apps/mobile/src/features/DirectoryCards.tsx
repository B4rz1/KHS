import { router, usePathname } from 'expo-router';
import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { colors, Icon, IconTile, PressableScale, surface, Text, transition, useLayout } from '@/ui';
import { KIND_HUE, KIND_ICON, SERVICE_ICON, type DirFacility } from './directory';

export function SectorBadge({ sector }: { sector: 'PUBLIC' | 'PRIVATE' }) {
  const t = useT();
  const pub = sector === 'PUBLIC';
  return (
    <View style={{ paddingHorizontal: 8, height: 22, borderRadius: 6, justifyContent: 'center', backgroundColor: pub ? colors.okBg : colors.infoBg }}>
      <Text variant="caption" weight={700} color={pub ? colors.okFg : colors.infoFg}>{pub ? t('dir.public') : t('dir.private')}</Text>
    </View>
  );
}

export function OpenBadge({ f }: { f: Pick<DirFacility, 'hours'> }) {
  const t = useT();
  const allDay = f.hours === 'H24';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name="clock" size={14} color={allDay ? colors.okFg : colors.muted} />
      <Text variant="small" color={allDay ? colors.okFg : colors.textSoft} weight={allDay ? 600 : undefined}>{t(`hours.${f.hours}`)}</Text>
    </View>
  );
}

/** Find care lives inside each account: /patient/find, /clinician/find. */
export function useAreaBase(): string {
  const seg = usePathname().split('/')[1];
  return seg === 'clinician' ? '/clinician' : '/patient';
}

export function FacilityCard({ f }: { f: DirFacility }) {
  const base = useAreaBase();
  const t = useT();
  const { tc, d } = useLang();
  const { wide } = useLayout();
  const extra = f.services.length - 4;
  return (
    <PressableScale onPress={() => router.push(`${base}/facility/${f.id}` as never)} accessibilityRole="link" lift hoverStyle={{ borderColor: colors.accentSoft }}
      style={[surface(1), { padding: wide ? 20 : 16, gap: 12 }, transition]}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
        <IconTile name={KIND_ICON[f.kind]} hue={KIND_HUE[f.kind]} size={wide ? 48 : 42} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="title" style={{ fontSize: wide ? 18 : 17 }}>{tc(f.name)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text variant="small" color={colors.muted}>{tc(f.typeLabel)}</Text>
            <SectorBadge sector={f.sector} />
          </View>
        </View>
        {f.bedCount && wide ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="h3">{d(f.bedCount.toLocaleString('en'))}</Text>
            <Text variant="caption" color={colors.muted}>{t('ministry.beds')}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 20 : 6, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="pin" size={14} color={colors.muted} />
          <Text variant="small" color={colors.textSoft}>{tc(f.address ?? f.city)}{f.governorate !== f.city ? ` · ${tc(f.governorate)}` : ''}</Text>
        </View>
        <OpenBadge f={f} />
        {f.phone ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="phone" size={14} color={colors.muted} />
            <Text variant="small" color={colors.textSoft} style={{ writingDirection: 'ltr' }}>{d(f.phone)}</Text>
          </View>
        ) : null}
      </View>
      {f.services.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {f.services.slice(0, 4).map((s) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 26, borderRadius: 8, backgroundColor: colors.bgMid }}>
              <Icon name={SERVICE_ICON[s] ?? 'check'} size={12} color={colors.primary} />
              <Text variant="caption" color={colors.textSoft}>{t(`svc.${s}`)}</Text>
            </View>
          ))}
          {extra > 0 ? <View style={{ paddingHorizontal: 9, height: 26, borderRadius: 8, backgroundColor: colors.bgMid, justifyContent: 'center' }}><Text variant="caption" color={colors.muted}>{d(`+${extra}`)}</Text></View> : null}
        </View>
      ) : null}
    </PressableScale>
  );
}

