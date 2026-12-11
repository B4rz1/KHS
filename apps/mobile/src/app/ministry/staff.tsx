import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Field, Icon, Loading, Notice, QRCode, Screen, SummaryList, Tag, Text } from '@/ui';

interface Staff { id: string; fullName: string; licenceNumber: string; role: string; specialty: string | null; active: boolean; lastLoginAt: string | null; facilities: string[] }
const ROLES = ['DOCTOR', 'NURSE', 'PHARMACIST', 'LAB', 'RADIOLOGY', 'RECEPTIONIST', 'FACILITY_ADMIN', 'MINISTRY'] as const;

/** Staff accounts: create accounts for licensed staff, lock accounts when staff leave. */
export default function StaffScreen() {
  const t = useT();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const list = useQuery({ queryKey: ['ministry', 'staff', q], queryFn: () => api<Staff[]>(`/ministry/staff?q=${encodeURIComponent(q.trim())}`) });
  return (
    <Screen back title={t('ministry.staff')} maxWidth={1000} refreshing={list.isRefetching} onRefresh={() => void list.refetch()}>
      {adding ? <StaffForm onDone={() => setAdding(false)} /> : <Button title={t('ministry.createStaff')} icon={<Icon name="plus" color={colors.white} size={18} />} onPress={() => setAdding(true)} />}
      <Field label={t('ministry.searchStaff')} value={q} onChangeText={setQ} />
      {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
      {list.data?.map((s) => <StaffRow key={s.id} s={s} />)}
    </Screen>
  );
}

function StaffRow({ s }: { s: Staff }) {
  const t = useT();
  const { tc, dateTime } = useLang();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/ministry/staff/${s.id}/active`, { method: 'POST', body: { active: !s.active } });
      await qc.invalidateQueries({ queryKey: ['ministry', 'staff'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Text variant="h3" style={{ flexShrink: 1 }}>{tc(s.fullName)}</Text>
        <Tag label={t(`ministry.role${s.role}`)} tone="INFO" />
        {!s.active ? <Tag label={t('ministry.locked')} tone="BAD" /> : null}
      </View>
      <Text color={colors.muted}>{s.licenceNumber}{s.specialty ? ` · ${tc(s.specialty)}` : ''}{s.facilities.length ? ` · ${s.facilities.map((f) => tc(f)).join(', ')}` : ''}</Text>
      <Text variant="small" color={colors.muted}>{s.lastLoginAt ? `${t('ministry.lastSignIn')} ${dateTime(s.lastLoginAt)}` : t('ministry.neverSignedIn')}</Text>
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <Button title={s.active ? t('ministry.lockAccount') : t('ministry.unlockAccount')} kind="ghost" small loading={busy} onPress={() => void toggle()} />
    </Card>
  );
}

function StaffForm({ onDone }: { onDone: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [licence, setLicence] = useState('');
  const [role, setRole] = useState<string | null>(null);
  const [specialty, setSpecialty] = useState('');
  const [fq, setFq] = useState('');
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ licenceNumber: string; password: string; totpSecret: string; otpauthUrl: string } | null>(null);
  const facilities = useQuery({ queryKey: ['ministry', 'facilities', 'pick', fq], enabled: fq.trim().length >= 2, queryFn: () => api<{ id: string; name: string; city: string; typeLabel: string }[]>(`/ministry/facilities?q=${encodeURIComponent(fq.trim())}`) });
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      setCreated(await api('/ministry/staff', { method: 'POST', body: { fullName: name, licenceNumber: licence, role, specialty: specialty || undefined, facilityId } }));
      await qc.invalidateQueries({ queryKey: ['ministry', 'staff'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  if (created) {
    return (
      <Card accent={colors.primary} style={{ gap: 14 }}>
        <Text variant="h3">{t('ministry.accountCreated')}</Text>
        <Notice tone="warn" title={t('ministry.showOnce')}>{t('ministry.showOnceText')}</Notice>
        <SummaryList rows={[
          { label: t('ministry.licence'), value: created.licenceNumber, strong: true },
          { label: t('ministry.oneTimePassword'), value: created.password, strong: true },
          { label: t('ministry.authKey'), value: created.totpSecret.replace(/(.{4})/g, '$1 ').trim(), strong: true },
        ]} />
        <View style={{ alignItems: 'center', gap: 8 }}>
          <QRCode value={created.otpauthUrl} size={200} />
          <Text variant="small" color={colors.muted} align="center">{t('ministry.scanQr')}</Text>
        </View>
        <Button title={t('ministry.done')} onPress={onDone} />
      </Card>
    );
  }
  return (
    <Card accent={colors.primary} style={{ gap: 14 }}>
      <Text variant="h3">{t('ministry.createStaff')}</Text>
      <Field label={t('ministry.fullName')} value={name} onChangeText={setName} />
      <Field label={t('ministry.licence')} hint={t('ministry.licenceHint')} value={licence} onChangeText={setLicence} autoCapitalize="characters" />
      <Choice label={t('ministry.role')} value={role} onChange={setRole} options={ROLES.map((r) => ({ key: r, label: t(`ministry.role${r}`) }))} />
      <Field label={t('ministry.specialty')} value={specialty} onChangeText={setSpecialty} />
      <Field label={t('ministry.findFacility')} value={fq} onChangeText={setFq} />
      {facilities.data?.length ? <Choice label={t('ministry.workplace')} value={facilityId} onChange={setFacilityId} options={facilities.data.slice(0, 12).map((f) => ({ key: f.id, label: tc(f.name), hint: `${tc(f.typeLabel)} · ${tc(f.city)}` }))} /> : null}
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title={t('ministry.createAccount')} loading={busy} disabled={name.trim().length < 3 || licence.trim().length < 5 || !role || !facilityId} onPress={() => void save()} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}
