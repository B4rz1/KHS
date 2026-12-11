import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { Button, colors, ErrorView, Icon, IconTile, Loading, PressableScale, surface, Text, useLayout } from '@/ui';
import { Container, PublicFrame } from '@/features/PublicFrame';
import { facilityQuery, KIND_HUE, KIND_ICON, SERVICE_ICON } from '@/features/directory';
import { FacilityCard, OpenBadge, SectorBadge } from '@/features/DirectoryCards';

function Fact({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 }}>
      <Text variant="caption" color={colors.muted}>{label}</Text>
      <Text variant="bodyStrong" style={ltr ? { writingDirection: 'ltr' } : undefined}>{value}</Text>
    </View>
  );
}

/** Public page for one facility: what it is, where, when it is open, its services and what else is nearby. */
export default function FacilityPage() {
  const t = useT();
  const { tc, d, rtl } = useLang();
  const { wide, desktop } = useLayout();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery(facilityQuery(String(id)));
  const f = q.data;
  return (
    <PublicFrame>
      <Container style={{ paddingTop: wide ? 28 : 16, gap: wide ? 24 : 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <PressableScale onPress={() => router.push('/find')} accessibilityRole="link"><Text variant="smallStrong" color={colors.link}>{t('portal.navFind')}</Text></PressableScale>
          <View style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}><Icon name="forward" size={13} color={colors.muted} /></View>
          <Text variant="small" color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{f ? tc(f.name) : ' '}</Text>
        </View>
        {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
        {f ? (
          <>
            <View style={[surface(2), { padding: wide ? 28 : 20, gap: 20 }]}>
              <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 20 : 14, alignItems: wide ? 'center' : 'flex-start' }}>
                <IconTile name={KIND_ICON[f.kind]} hue={KIND_HUE[f.kind]} size={wide ? 72 : 56} />
                <View style={{ flex: wide ? 1 : undefined, gap: 6 }}>
                  <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header" style={wide ? { fontSize: 34, lineHeight: 42 } : undefined}>{tc(f.name)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <Text color={colors.muted}>{tc(f.typeLabel)}</Text>
                    <SectorBadge sector={f.sector} />
                    <OpenBadge f={f} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="pin" size={15} color={colors.muted} />
                    <Text color={colors.textSoft}>{tc(f.address ?? f.city)}{f.governorate !== f.city ? ` · ${tc(f.governorate)}` : ''}</Text>
                  </View>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                {f.phone ? <Button title={t('dir.call', { phone: d(f.phone) })} onPress={() => void Linking.openURL(`tel:${f.phone!.replace(/\s+/g, '')}`)} icon={<Icon name="phone" size={17} color={colors.white} />} /> : null}
                {f.kind !== 'PHARMACY' && f.kind !== 'LAB' && f.kind !== 'IMAGING' ? (
                  <Button kind="secondary" title={t('dir.book')} onPress={() => router.push('/sign-in')} icon={<Icon name="calendar" size={17} color={colors.primary} />} />
                ) : null}
                {f.kind === 'PHARMACY' ? <Button kind="secondary" title={t('dir.sendRx')} onPress={() => router.push('/sign-in')} icon={<Icon name="pill" size={17} color={colors.primary} />} /> : null}
                {f.services.includes('EMERGENCY') ? <Button kind="danger" title={t('sos.call122')} onPress={() => void Linking.openURL('tel:122')} icon={<Icon name="ambulance" size={17} color={colors.white} />} /> : null}
              </View>
            </View>
            <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 20, alignItems: 'flex-start' }}>
              <View style={{ flex: desktop ? 1.6 : undefined, gap: 20, alignSelf: 'stretch' }}>
                <View style={[surface(1), { padding: wide ? 24 : 18, gap: 16 }]}>
                  <Text variant="h2">{t('dir.services')}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {f.services.map((s) => (
                      <View key={s} style={{ width: wide ? '31.8%' : '48%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.bgMid } as object}>
                        <IconTile name={SERVICE_ICON[s] ?? 'check'} size={34} soft />
                        <Text variant="smallStrong" style={{ flex: 1 }}>{t(`svc.${s}`)}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                {f.nearby.length ? (
                  <View style={{ gap: 12 }}>
                    <Text variant="h2">{t('dir.nearby', { city: tc(f.city) })}</Text>
                    {f.nearby.map((x) => <FacilityCard key={x.id} f={x} />)}
                  </View>
                ) : null}
              </View>
              <View style={{ flex: desktop ? 1 : undefined, gap: 20, alignSelf: 'stretch' }}>
                <View style={[surface(1), { padding: wide ? 24 : 18 }]}>
                  <Text variant="h2" style={{ marginBottom: 4 }}>{t('dir.details')}</Text>
                  <Fact label={t('dir.type')} value={`${tc(f.typeLabel)} · ${f.sector === 'PUBLIC' ? t('dir.public') : t('dir.private')}`} />
                  <Fact label={t('dir.hours')} value={t(`hours.${f.hours}`)} />
                  {f.address ? <Fact label={t('dir.address')} value={`${tc(f.address)}${f.governorate !== f.city ? ` · ${tc(f.governorate)}` : ''}`} /> : null}
                  {f.phone ? <Fact label={t('dir.phone')} value={d(f.phone)} ltr /> : null}
                  {f.bedCount ? <Fact label={t('ministry.beds')} value={d(f.bedCount.toLocaleString('en'))} /> : null}
                  {f.licenceNumber ? <Fact label={t('dir.licence')} value={f.licenceNumber} ltr /> : null}
                  <Fact label={t('dir.onKhs')} value={f.staff ? t('dir.onKhsYes', { n: d(String(f.staff)) }) : t('dir.onKhsNo')} />
                </View>
                <View style={[surface(1), { padding: 18, gap: 8, borderColor: colors.badBg }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <IconTile name="alert" size={36} hue="rose" />
                    <Text variant="title" style={{ flex: 1 }}>{t('portal.emTitle')}</Text>
                  </View>
                  <Text variant="small" color={colors.muted}>{t('portal.emText')}</Text>
                </View>
                <Text variant="caption" color={colors.muted}>{t('dir.demoNoteLong')}</Text>
              </View>
            </View>
          </>
        ) : null}
      </Container>
    </PublicFrame>
  );
}
