import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useRecord } from '@/lib/queries';
import { Button, Card, Chip, colors, ErrorView, FadeUp, FONT, Icon, Loading, Screen, SectionTitle, Text } from '@/ui';

/** One section of the record, or (for "access-log") who has opened it. */
export default function RecordSection() {
  const { section } = useLocalSearchParams<{ section: string }>();
  if (section === 'access-log') return <AccessLog />;
  return <Section id={section} />;
}

function Section({ id }: { id: string }) {
  const t = useT();
  const { tc } = useLang();
  const q = useRecord();
  const s = q.data?.find((x) => x.id === id);
  return (
    <Screen back title={s ? tc(s.label) : t('record.title')} subtitle={s ? tc(s.hint) : undefined}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {s && s.items.length === 0 ? <Text color={colors.muted}>{t('record.empty')}</Text> : null}
      {s?.items.map((it, i) =>
        it.heading ? (
          <SectionTitle key={`h${i}`}>{tc(it.heading)}</SectionTitle>
        ) : (
          <FadeUp key={it.id} index={i}>
            <Card style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>{tc(it.title)}</Text>
                {it.chip ? <Chip label={tc(it.chip)} tone={it.tone} /> : null}
              </View>
              {it.meta ? <Text variant="small" color={colors.muted}>{tc(it.meta)}</Text> : null}
              {it.body && id === 'labs' && parseRange(it.body) ? <RangeResult r={parseRange(it.body)!} text={tc(it.body)} /> : it.body ? <Text color={colors.textSoft}>{tc(it.body)}</Text> : null}
              {id === 'img' ? <Button title={t('record.openPacs')} kind="secondary" small onPress={() => router.push({ pathname: '/patient/pacs', params: { entry: it.id ?? '' } })} /> : null}
              {it.action === 'Renew' ? <Button title={tc('Renew')} kind="secondary" small onPress={() => router.navigate('/patient/prescriptions')} /> : null}
            </Card>
          </FadeUp>
        ),
      )}
    </Screen>
  );
}

function AccessLog() {
  const t = useT();
  const { tc, dateTime } = useLang();
  const q = useQuery({ queryKey: ['access-log'], queryFn: () => api<{ when: string; who: string; action: string; what: string; reason: string | null }[]>('/record/access-log') });
  return (
    <Screen back title={t('record.accessLog')} subtitle={t('record.accessLogNote')}>
      {q.isLoading ? <Loading /> : null}
      {q.data?.length === 0 ? <Text color={colors.muted}>{t('record.empty')}</Text> : null}
      {q.data?.map((e, i) => (
        <Card key={i} style={{ gap: 4 }}>
          <Text variant="bodyStrong">{tc(e.who)}</Text>
          <Text variant="small" color={colors.muted}>{dateTime(e.when)}</Text>
          {e.reason ? <Chip label={`${t('record.breakGlass')}: ${e.reason}`} tone="WARN" /> : null}
        </Card>
      ))}
    </Screen>
  );
}

interface Range { value: number; unit: string; kind: 'below' | 'above' | 'between'; lo: number; hi: number }

/** Reads "4.8 mmol/L (normal is below 5.0)" style results so they can be drawn on a scale. */
function parseRange(body: string): Range | null {
  const m = /^([\d.]+)\s*([^\s(]*)\s*\(normal is (below|above|between) ([\d.]+)(?:\s*(?:and|-|to)\s*([\d.]+))?\)/i.exec(body.trim());
  if (!m) return null;
  const value = Number(m[1]);
  const kind = m[3]!.toLowerCase() as Range['kind'];
  const a = Number(m[4]);
  const b = m[5] ? Number(m[5]) : NaN;
  if (!Number.isFinite(value) || !Number.isFinite(a)) return null;
  if (kind === 'between') return Number.isFinite(b) ? { value, unit: m[2] ?? '', kind, lo: a, hi: b } : null;
  return { value, unit: m[2] ?? '', kind, lo: kind === 'above' ? a : 0, hi: kind === 'below' ? a : Infinity };
}

/** The result as a big number on a scale, with the normal zone shaded green. */
function RangeResult({ r, text }: { r: Range; text: string }) {
  const { d, rtl } = useLang();
  const limit = r.kind === 'above' ? r.lo : r.hi;
  const max = Math.max(limit * 1.6, r.value * 1.15);
  const min = r.kind === 'between' ? Math.min(r.lo * 0.5, r.value * 0.9) : 0;
  const pos = (v: number) => `${Math.min(98, Math.max(2, ((v - min) / (max - min)) * 100))}%`;
  const inRange = r.value >= r.lo && r.value <= r.hi;
  const zoneStart = r.kind === 'below' ? 0 : ((r.lo - min) / (max - min)) * 100;
  const zoneEnd = r.kind === 'above' ? 100 : ((r.hi - min) / (max - min)) * 100;
  const tint = inRange ? colors.primary : colors.warnFg;
  return (
    <View style={{ gap: 10, marginTop: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={{ fontFamily: FONT.display[800], fontSize: 30, lineHeight: 36, color: tint }}>{d(String(r.value))}</Text>
        {r.unit ? <Text variant="small" color={colors.muted}>{r.unit}</Text> : null}
      </View>
      {/* Scales always run low to high from left to right, as on printed lab reports. */}
      <View style={{ direction: 'ltr', height: 22, justifyContent: 'center' } as object} aria-hidden>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: '#FDE7C7', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${zoneStart}%`, width: `${zoneEnd - zoneStart}%`, backgroundColor: '#BFE5CF' }} />
        </View>
        <View style={{ position: 'absolute', left: pos(r.value), marginLeft: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.white, borderWidth: 4, borderColor: tint, boxShadow: '0 2px 6px rgba(15,23,42,.18)' } as object} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={inRange ? 'check' : 'alert'} color={tint} size={14} strokeWidth={2.6} />
        <Text variant="small" color={colors.textSoft} style={{ flex: 1, textAlign: rtl ? 'right' : 'left' }}>{text}</Text>
      </View>
    </View>
  );
}
