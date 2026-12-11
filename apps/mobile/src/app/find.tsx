import { useInfiniteQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { Button, colors, ErrorView, FONT, Icon, IconTile, Loading, PressableScale, surface, Text, transition, useLayout } from '@/ui';
import { Container, PublicFrame } from '@/features/PublicFrame';
import { GOVERNORATES, KIND_ICON, KINDS, listDirectory, SERVICE_FILTERS, SERVICE_ICON, type DirFilter } from '@/features/directory';
import { FacilityCard } from '@/features/DirectoryCards';

function Pill({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon?: ReactNode }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} hoverStyle={on ? undefined : { borderColor: colors.primary }}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.white }, transition]}>
      {icon}
      <Text variant="smallStrong" color={on ? colors.white : colors.text}>{label}</Text>
    </PressableScale>
  );
}

function FilterGroup({ title, children, row }: { title: string; children: ReactNode; row: boolean }) {
  return (
    <View style={{ gap: 10 }}>
      <Text variant="overline" color={colors.muted}>{title}</Text>
      {row ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{children}</ScrollView> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>}
    </View>
  );
}

/** Find care: the public directory of every registered health facility, with search and filters. */
export default function Find() {
  const t = useT();
  const { rtl, tc, d } = useLang();
  const { wide, desktop } = useLayout();
  const params = useLocalSearchParams<{ q?: string; kind?: string; governorate?: string; service?: string; sector?: string }>();
  const [text, setText] = useState(params.q ?? '');
  const [f, setF] = useState<DirFilter>({ q: params.q ?? '', kind: params.kind ?? null, governorate: params.governorate ?? null, service: params.service ?? null, sector: params.sector ?? null, open24h: false });
  useEffect(() => {
    const id = setTimeout(() => setF((x) => (x.q === text ? x : { ...x, q: text })), 300);
    return () => clearTimeout(id);
  }, [text]);
  useEffect(() => {
    setF((x) => ({ ...x, kind: params.kind ?? null, governorate: params.governorate ?? null, service: params.service ?? null, sector: params.sector ?? x.sector }));
    if (params.q !== undefined) setText(params.q);
  }, [params.kind, params.governorate, params.service, params.sector, params.q]);
  const q = useInfiniteQuery({
    queryKey: ['directory', 'list', f],
    queryFn: ({ pageParam }) => listDirectory(f, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.pageSize < last.total ? last.page + 1 : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.total;
  const set = (patch: Partial<DirFilter>) => setF((x) => ({ ...x, ...patch }));
  const active = !!(f.kind || f.governorate || f.sector || f.service || f.open24h || f.q);

  const filters = (
    <View style={{ gap: 20 }}>
      <FilterGroup title={t('dir.type')} row={!desktop}>
        <Pill label={t('common.all')} on={!f.kind} onPress={() => set({ kind: null })} />
        {KINDS.map((k) => <Pill key={k} label={t(`dir.kinds${k}`)} on={f.kind === k} onPress={() => set({ kind: f.kind === k ? null : k })} icon={<Icon name={KIND_ICON[k]} size={14} color={f.kind === k ? colors.white : colors.primary} />} />)}
      </FilterGroup>
      <FilterGroup title={t('ministry.governorate')} row={!desktop}>
        <Pill label={t('ministry.allRegion')} on={!f.governorate} onPress={() => set({ governorate: null })} />
        {GOVERNORATES.map((g) => <Pill key={g} label={tc(g)} on={f.governorate === g} onPress={() => set({ governorate: f.governorate === g ? null : g })} />)}
      </FilterGroup>
      <FilterGroup title={t('dir.sector')} row={!desktop}>
        <Pill label={t('common.all')} on={!f.sector} onPress={() => set({ sector: null })} />
        <Pill label={t('dir.public')} on={f.sector === 'PUBLIC'} onPress={() => set({ sector: f.sector === 'PUBLIC' ? null : 'PUBLIC' })} />
        <Pill label={t('dir.private')} on={f.sector === 'PRIVATE'} onPress={() => set({ sector: f.sector === 'PRIVATE' ? null : 'PRIVATE' })} />
        <Pill label={t('hours.H24')} on={!!f.open24h} onPress={() => set({ open24h: !f.open24h })} icon={<Icon name="clock" size={14} color={f.open24h ? colors.white : colors.primary} />} />
      </FilterGroup>
      <FilterGroup title={t('dir.service')} row={!desktop}>
        {SERVICE_FILTERS.map((s) => <Pill key={s} label={t(`svc.${s}`)} on={f.service === s} onPress={() => set({ service: f.service === s ? null : s })} icon={<Icon name={SERVICE_ICON[s]} size={14} color={f.service === s ? colors.white : colors.primary} />} />)}
      </FilterGroup>
      {active ? <Button kind="ghost" small title={t('dir.clear')} onPress={() => { setText(''); setF({ q: '', kind: null, governorate: null, sector: null, service: null, open24h: false }); }} /> : null}
    </View>
  );

  return (
    <PublicFrame>
      <View style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Container style={{ paddingVertical: wide ? 40 : 24, gap: 18 }}>
          <View style={{ gap: 6 }}>
            <Text variant="overline" color={colors.primary}>{t('dir.overline')}</Text>
            <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header">{t('dir.title')}</Text>
            <Text color={colors.muted} style={{ fontSize: wide ? 17 : 16, lineHeight: 26, maxWidth: 720 }}>{t('dir.subtitle')}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 760, minHeight: 54, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.white }}>
            <Icon name="search" size={20} color={colors.muted} />
            <TextInput value={text} onChangeText={setText} placeholder={t('portal.searchPlaceholder')} placeholderTextColor="#8391A3" accessibilityLabel={t('portal.searchLabel')} returnKeyType="search"
              style={{ flex: 1, minHeight: 52, fontSize: 16, color: colors.text, fontFamily: rtl ? FONT.arabic[400] : FONT.inter[400], textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr', outlineWidth: 0 } as object} />
            {text ? <PressableScale onPress={() => setText('')} accessibilityRole="button" accessibilityLabel={t('dir.clear')}><Icon name="close" size={18} color={colors.muted} /></PressableScale> : null}
          </View>
        </Container>
      </View>
      <Container style={{ paddingTop: wide ? 28 : 18, flexDirection: desktop ? 'row' : 'column', gap: desktop ? 32 : 20, alignItems: 'flex-start' }}>
        <View style={desktop ? [surface(1), { width: 300, padding: 20 }] : { alignSelf: 'stretch' }}>{filters}</View>
        <View style={{ flex: 1, gap: 14, alignSelf: 'stretch' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="bodyStrong">{total === undefined ? ' ' : t('dir.results', { n: d(total.toLocaleString('en')) })}</Text>
            <Text variant="caption" color={colors.muted}>{t('dir.demoNote')}</Text>
          </View>
          {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
          {!q.isLoading && items.length === 0 && !q.isError ? (
            <View style={[surface(1), { padding: 28, alignItems: 'center', gap: 10 }]}>
              <IconTile name="search" size={48} soft />
              <Text variant="title" align="center">{t('dir.none')}</Text>
              <Text color={colors.muted} align="center">{t('dir.noneText')}</Text>
            </View>
          ) : null}
          {items.map((x) => <FacilityCard key={x.id} f={x} />)}
          {q.hasNextPage ? <Button kind="secondary" title={t('dir.more')} loading={q.isFetchingNextPage} onPress={() => void q.fetchNextPage()} style={{ alignSelf: 'center' }} /> : null}
        </View>
      </Container>
    </PublicFrame>
  );
}
