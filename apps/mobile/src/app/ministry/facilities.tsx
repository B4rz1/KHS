import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Field, Icon, Loading, Screen, Tag, Text, useLayout } from '@/ui';
import { GOVERNORATES } from '@/features/ministry';

interface Facility { id: string; name: string; kind: string; typeLabel: string; sector: string; governorate: string; city: string; address: string | null; phone: string | null; licenceNumber: string | null; bedCount: number | null; active: boolean; staff: number }
const KINDS = ['HOSPITAL', 'HEALTH_CENTRE', 'CLINIC', 'PHARMACY', 'LAB', 'IMAGING'] as const;

/** National register of health facilities: public and private hospitals, centres, clinics, pharmacies, labs and imaging. */
export default function Facilities() {
  const t = useT();
  const [gov, setGov] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [sector, setSector] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const params = new URLSearchParams({ ...(gov ? { governorate: gov } : {}), ...(kind ? { kind } : {}), ...(sector ? { sector } : {}), ...(q.trim() ? { q: q.trim() } : {}) });
  const list = useQuery({ queryKey: ['ministry', 'facilities', params.toString()], queryFn: () => api<Facility[]>(`/ministry/facilities?${params}`) });
  const { tc } = useLang();
  return (
    <Screen back title={t('ministry.facilities')} maxWidth={1100} refreshing={list.isRefetching} onRefresh={() => void list.refetch()}>
      {adding ? <FacilityForm onDone={() => setAdding(false)} /> : <Button title={t('ministry.registerFacility')} icon={<Icon name="plus" color={colors.white} size={18} />} onPress={() => setAdding(true)} />}
      <Field label={t('ministry.searchFacility')} value={q} onChangeText={setQ} />
      <Choice label={t('ministry.governorate')} value={gov ?? 'ALL'} onChange={(g) => setGov(g === 'ALL' ? null : g)} options={[{ key: 'ALL', label: t('ministry.allRegion') }, ...GOVERNORATES.map((g) => ({ key: g, label: tc(g) }))]} />
      <Choice label={t('ministry.type')} value={kind ?? 'ALL'} onChange={(k) => setKind(k === 'ALL' ? null : k)} options={[{ key: 'ALL', label: t('ministry.all') }, ...KINDS.map((k) => ({ key: k, label: t(`ministry.kind${k}`) }))]} />
      <Choice label={t('ministry.sector')} value={sector ?? 'ALL'} onChange={(s) => setSector(s === 'ALL' ? null : s)} options={[{ key: 'ALL', label: t('ministry.all') }, { key: 'PUBLIC', label: t('common.public') }, { key: 'PRIVATE', label: t('common.private') }]} />
      {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
      <Text variant="small" color={colors.muted}>{t('ministry.nFacilities', { n: String(list.data?.length ?? 0) })}</Text>
      {list.data?.map((f) => <FacilityRow key={f.id} f={f} />)}
    </Screen>
  );
}

function FacilityRow({ f }: { f: Facility }) {
  const t = useT();
  const { tc, d } = useLang();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    setBusy(true);
    try {
      await api(`/ministry/facilities/${f.id}/active`, { method: 'POST', body: { active: !f.active } });
      await qc.invalidateQueries({ queryKey: ['ministry'] });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card accent={f.active ? (f.sector === 'PUBLIC' ? colors.primary : colors.link) : colors.border} style={{ gap: 6, opacity: f.active ? 1 : 0.7 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Text variant="h3" style={{ flexShrink: 1 }}>{tc(f.name)}</Text>
        <Tag label={t(f.sector === 'PUBLIC' ? 'common.public' : 'common.private')} tone={f.sector === 'PUBLIC' ? 'OK' : 'NEUTRAL'} />
        <Tag label={t(`ministry.kind${f.kind}`)} tone="INFO" />
        {!f.active ? <Tag label={t('ministry.closed')} tone="BAD" /> : null}
      </View>
      <Text color={colors.muted}>{tc(f.typeLabel)} · {tc(f.city)}, {tc(f.governorate)}{f.address ? ` · ${tc(f.address)}` : ''}</Text>
      <Text variant="small" color={colors.muted}>{[f.licenceNumber, f.phone ? d(f.phone) : null, f.bedCount ? t('ministry.nBeds', { n: d(String(f.bedCount)) }) : null, t('ministry.nStaff', { n: d(String(f.staff)) })].filter(Boolean).join(' · ')}</Text>
      <Button title={f.active ? t('ministry.closeFacility') : t('ministry.reopenFacility')} kind="ghost" small loading={busy} onPress={() => void toggle()} />
    </Card>
  );
}

function FacilityForm({ onDone }: { onDone: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const { wide } = useLayout();
  const qc = useQueryClient();
  const [f, setF] = useState({ name: '', typeLabel: '', city: '', address: '', phone: '', licenceNumber: '', bedCount: '' });
  const [kind, setKind] = useState<string | null>(null);
  const [sector, setSector] = useState<string | null>(null);
  const [gov, setGov] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/ministry/facilities', { method: 'POST', body: { name: f.name, kind, sector, governorate: gov, typeLabel: f.typeLabel || t(`ministry.kind${kind}`), city: f.city, address: f.address || undefined, phone: f.phone || undefined, licenceNumber: f.licenceNumber || undefined, bedCount: f.bedCount ? Number(f.bedCount) : undefined } });
      await qc.invalidateQueries({ queryKey: ['ministry'] });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const row = { flexDirection: wide ? ('row' as const) : ('column' as const), gap: 10 };
  return (
    <Card accent={colors.primary} style={{ gap: 14 }}>
      <Text variant="h3">{t('ministry.registerFacility')}</Text>
      <Field label={t('ministry.facilityName')} value={f.name} onChangeText={set('name')} />
      <Choice label={t('ministry.type')} value={kind} onChange={setKind} options={KINDS.map((k) => ({ key: k, label: t(`ministry.kind${k}`) }))} />
      <Choice label={t('ministry.sector')} value={sector} onChange={setSector} options={[{ key: 'PUBLIC', label: t('common.public') }, { key: 'PRIVATE', label: t('common.private') }]} />
      <Choice label={t('ministry.governorate')} value={gov} onChange={setGov} options={GOVERNORATES.map((g) => ({ key: g, label: tc(g) }))} />
      <View style={row}>
        <View style={{ flex: 1 }}><Field label={t('ministry.city')} value={f.city} onChangeText={set('city')} /></View>
        <View style={{ flex: 1 }}><Field label={t('ministry.typeLabel')} hint={t('ministry.typeLabelHint')} value={f.typeLabel} onChangeText={set('typeLabel')} /></View>
      </View>
      <Field label={t('ministry.address')} value={f.address} onChangeText={set('address')} />
      <View style={row}>
        <View style={{ flex: 1 }}><Field label={t('ministry.phone')} value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" /></View>
        <View style={{ flex: 1 }}><Field label={t('ministry.licence')} value={f.licenceNumber} onChangeText={set('licenceNumber')} autoCapitalize="characters" /></View>
        {kind === 'HOSPITAL' ? <View style={{ flex: 1 }}><Field label={t('ministry.beds')} value={f.bedCount} onChangeText={(v) => set('bedCount')(v.replace(/\D/g, ''))} keyboardType="numeric" /></View> : null}
      </View>
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title={t('ministry.register')} loading={busy} disabled={f.name.trim().length < 3 || !kind || !sector || !gov || f.city.trim().length < 2} onPress={() => void save()} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}
