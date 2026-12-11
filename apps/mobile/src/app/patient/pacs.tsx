import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { useLang, useT } from '@/lib/i18n';
import { useRecord } from '@/lib/queries';
import { useLocalSearchParams } from 'expo-router';
import { Card, colors, Icon, Screen, Text } from '@/ui';

type View3 = 'axial' | 'coronal' | 'volume';
type Preset = 'soft' | 'lung' | 'bone';
const PRESET: Record<Preset, { bg: string; tissue: string; lung: string; bone: string }> = {
  soft: { bg: '#050505', tissue: '#8A8A8A', lung: '#1A1A1A', bone: '#E8E8E8' },
  lung: { bg: '#000000', tissue: '#D0D0D0', lung: '#3A3A3A', bone: '#FFFFFF' },
  bone: { bg: '#000000', tissue: '#3C3C3C', lung: '#0E0E0E', bone: '#FFFFFF' },
};
const SLICES = 120;

/**
 * Mock PACS viewer. Draws a simple placeholder; real images will come from the KHS PACS (DICOMweb).
 * Never fetch scan pictures from the web.
 */
export default function Pacs() {
  const t = useT();
  const { tc, d } = useLang();
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  const rec = useRecord();
  const item = rec.data?.find((s) => s.id === 'img')?.items.find((i) => i.id === entry);
  const [view, setView] = useState<View3>('axial');
  const [preset, setPreset] = useState<Preset>('soft');
  const [slice, setSlice] = useState(64);
  const [zoom, setZoom] = useState(1);
  const p = PRESET[preset];
  const s = (slice - SLICES / 2) / SLICES;

  const seg = <K extends string>(opts: [K, string][], value: K, on: (k: K) => void) => (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {opts.map(([k, label]) => (
        <Pressable key={k} onPress={() => on(k)} accessibilityRole="tab" accessibilityState={{ selected: value === k }}
          style={{ flex: 1, minHeight: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: value === k ? colors.primary : '#1E2A25' }}>
          <Text variant="smallStrong" color={colors.white} align="center">{label}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Screen back title={t('pacs.title')} subtitle={item ? tc(item.title) : undefined}>
      <View style={{ backgroundColor: '#0D1512', borderRadius: 18, padding: 12, gap: 10 }}>
        {seg<View3>([['axial', t('pacs.axial')], ['coronal', t('pacs.coronal')], ['volume', t('pacs.volume')]], view, setView)}
        <View style={{ aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: p.bg }}>
          <Svg width="100%" height="100%" viewBox="0 0 200 200">
            <G transform={`translate(100 100) scale(${zoom}) translate(-100 -100)`}>
              {view === 'axial' ? (
                <>
                  <Ellipse cx={100} cy={100} rx={80} ry={62 - Math.abs(s) * 20} fill={p.tissue} />
                  <Ellipse cx={68} cy={96} rx={26 - Math.abs(s) * 8} ry={34} fill={p.lung} />
                  <Ellipse cx={132} cy={96} rx={26 - Math.abs(s) * 8} ry={34} fill={p.lung} />
                  <Circle cx={100} cy={146} r={10} fill={p.bone} />
                  <Ellipse cx={104 + s * 20} cy={92} rx={14} ry={16} fill={p.tissue} opacity={0.9} />
                </>
              ) : view === 'coronal' ? (
                <>
                  <Rect x={30} y={20} width={140} height={170} rx={50} fill={p.tissue} />
                  <Ellipse cx={70} cy={90} rx={26} ry={54 - Math.abs(s) * 16} fill={p.lung} />
                  <Ellipse cx={130} cy={90} rx={26} ry={54 - Math.abs(s) * 16} fill={p.lung} />
                  <Rect x={95} y={20} width={10} height={170} fill={p.bone} opacity={0.8} />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Path key={i} d={`M 40 ${60 + i * 18} Q 100 ${50 + i * 18} 160 ${60 + i * 18}`} stroke={p.bone} strokeWidth={2} fill="none" opacity={0.6} />
                  ))}
                </>
              ) : (
                <G>
                  {[...Array(12)].map((_, i) => (
                    <Ellipse key={i} cx={100} cy={40 + i * 11} rx={60 - Math.abs(i - 6) * 4} ry={9} fill="none" stroke={p.bone} strokeWidth={1.2} opacity={0.3 + (i / 24)} transform={`rotate(${s * 30} 100 100)`} />
                  ))}
                </G>
              )}
            </G>
            <Line x1={0} y1={100} x2={8} y2={100} stroke={colors.sunGold} strokeWidth={1} />
          </Svg>
          <Text variant="caption" color="#9FB3AA" style={{ position: 'absolute', top: 8, start: 10 }}>{d(`${slice}/${SLICES}`)}</Text>
          <Text variant="caption" color="#9FB3AA" style={{ position: 'absolute', bottom: 8, start: 10, end: 10 }}>{t('pacs.placeholder')}</Text>
        </View>
        {view !== 'volume' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text variant="caption" color="#9FB3AA">{t('pacs.slice')}</Text>
            <Pressable onPress={() => setSlice((v) => Math.max(1, v - 4))} accessibilityLabel="-" style={{ padding: 8 }}><Text color={colors.white}>−</Text></Pressable>
            <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: '#2A3A33' }}>
              <View style={{ width: `${(slice / SLICES) * 100}%`, height: 4, borderRadius: 2, backgroundColor: colors.sunGold }} />
            </View>
            <Pressable onPress={() => setSlice((v) => Math.min(SLICES, v + 4))} accessibilityLabel="+" style={{ padding: 8 }}><Text color={colors.white}>+</Text></Pressable>
          </View>
        ) : null}
        {seg<Preset>([['soft', t('pacs.soft')], ['lung', t('pacs.lung')], ['bone', t('pacs.bone')]], preset, setPreset)}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 }}>
          <Pressable onPress={() => setZoom((z) => Math.min(3, z + 0.25))} accessibilityLabel="Zoom in" style={{ padding: 8 }}><Icon name="zoomIn" color={colors.white} /></Pressable>
          <Pressable onPress={() => setZoom((z) => Math.max(1, z - 0.25))} accessibilityLabel="Zoom out" style={{ padding: 8 }}><Icon name="zoomOut" color={colors.white} /></Pressable>
          <Pressable accessibilityLabel={t('pacs.measure')} style={{ padding: 8 }}><Icon name="ruler" color={colors.white} /></Pressable>
        </View>
      </View>
      {item?.body ? (
        <Card style={{ gap: 6 }}>
          <Text variant="title">{t('pacs.report')}</Text>
          <Text color={colors.textSoft}>{tc(item.body)}</Text>
          {item.meta ? <Text variant="small" color={colors.muted}>{tc(item.meta)}</Text> : null}
        </Card>
      ) : null}
    </Screen>
  );
}
