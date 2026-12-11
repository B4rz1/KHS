import { useState } from 'react';
import { Platform, Pressable, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { Text } from './Text';
import { colors } from './theme';

/**
 * Small, quiet charts for dashboards: one hue per series, 2px lines, end dots with a white ring,
 * hairline grid, a dashed reference line with its name and number, and a tooltip on hover or tap.
 */

const GRID = colors.border2;
const FONT_FAMILY = Platform.OS === 'web' ? 'Inter_400Regular, NotoKufiArabic_400Regular, Vazirmatn_400Regular, Inter, system-ui, sans-serif' : undefined;
const AXIS_TEXT = colors.muted;

function useWidth(initial = 300) {
  const [w, setW] = useState(initial);
  return [w, (e: LayoutChangeEvent) => setW(Math.max(120, Math.round(e.nativeEvent.layout.width)))] as const;
}

function niceTicks(min: number, max: number, count = 3) {
  const span = max - min || 1;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return { lo, hi, ticks };
}

export interface Series { label: string; color: string; points: { x: string; y: number }[] }

/** Line chart for a measurement over time, with an optional target or limit line. */
export function TrendChart({ series, reference, height = 200, format = (v: number) => String(v), xLabel = (x: string) => x, digits = (s: string) => s }: {
  series: Series[];
  reference?: { value: number; label: string };
  height?: number;
  format?: (v: number) => string;
  xLabel?: (x: string) => string;
  digits?: (s: string) => string;
}) {
  const [width, onLayout] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const all = series.flatMap((s) => s.points.map((p) => p.y)).concat(reference ? [reference.value] : []);
  if (!all.length) return null;
  const { lo, hi, ticks } = niceTicks(Math.min(...all), Math.max(...all));
  const left = 40, right = 56, top = 12, bottom = 26;
  const n = Math.max(...series.map((s) => s.points.length));
  const xs = (i: number) => left + (n <= 1 ? 0 : (i * (width - left - right)) / (n - 1));
  const ys = (v: number) => top + (1 - (v - lo) / (hi - lo || 1)) * (height - top - bottom);
  const longest = series.reduce((a, s) => (s.points.length > a.points.length ? s : a), series[0]!);
  return (
    <View onLayout={onLayout} style={{ width: '100%', direction: 'ltr' }}>
      {series.length > 1 ? (
        <View style={{ flexDirection: 'row', gap: 16, marginBottom: 8, flexWrap: 'wrap' }}>
          {series.map((s) => (
            <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: s.color }} />
              <Text variant="caption" color={colors.textSoft}>{s.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View>
        <Svg width={width} height={height}>
          {ticks.map((tk) => (
            <Line key={tk} x1={left} x2={width - right} y1={ys(tk)} y2={ys(tk)} stroke={GRID} strokeWidth={1} />
          ))}
          {ticks.map((tk) => (
            <SvgText fontFamily={FONT_FAMILY} key={`l${tk}`} x={left - 8} y={ys(tk) + 4} fontSize={11} fill={AXIS_TEXT} textAnchor="end">{digits(format(tk))}</SvgText>
          ))}
          {reference ? (
            <>
              <Line x1={left} x2={width - right} y1={ys(reference.value)} y2={ys(reference.value)} stroke={colors.muted} strokeWidth={1.5} strokeDasharray="6 4" />
              <SvgText fontFamily={FONT_FAMILY} x={left + 6} y={ys(reference.value) - 5} fontSize={11} fill={colors.muted}>{`${reference.label} ${digits(format(reference.value))}`}</SvgText>
            </>
          ) : null}
          {hover !== null ? <Line x1={xs(hover)} x2={xs(hover)} y1={top} y2={height - bottom} stroke={colors.borderStrong} strokeWidth={1} /> : null}
          {series.map((s) => {
            const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p.y)}`).join(' ');
            const last = s.points[s.points.length - 1];
            return (
              <G key={s.label}>
                <Path d={d} stroke={s.color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                {last ? <Circle cx={xs(s.points.length - 1)} cy={ys(last.y)} r={5} fill={s.color} stroke={colors.white} strokeWidth={2} /> : null}
                {last ? <SvgText fontFamily={FONT_FAMILY} x={xs(s.points.length - 1) + 9} y={ys(last.y) + 4} fontSize={12} fontWeight="700" fill={colors.text}>{digits(format(last.y))}</SvgText> : null}
                {hover !== null && s.points[hover] && hover !== s.points.length - 1 ? <Circle cx={xs(hover)} cy={ys(s.points[hover]!.y)} r={4.5} fill={s.color} stroke={colors.white} strokeWidth={2} /> : null}
              </G>
            );
          })}
          {longest.points.length ? (
            <>
              <SvgText fontFamily={FONT_FAMILY} x={left} y={height - 6} fontSize={11} fill={AXIS_TEXT} textAnchor="start">{digits(xLabel(longest.points[0]!.x))}</SvgText>
              <SvgText fontFamily={FONT_FAMILY} x={width - right} y={height - 6} fontSize={11} fill={AXIS_TEXT} textAnchor="end">{digits(xLabel(longest.points[longest.points.length - 1]!.x))}</SvgText>
            </>
          ) : null}
        </Svg>
        {/* Hover and tap targets wider than the marks. */}
        <View style={{ position: 'absolute', left: 0, top: 0, width, height, flexDirection: 'row' }}>
          {longest.points.map((p, i) => {
            const w0 = n <= 1 ? width : (width - left - right) / (n - 1);
            return (
              <Pressable key={p.x + i} onHoverIn={() => setHover(i)} onHoverOut={() => setHover(null)} onPress={() => setHover(hover === i ? null : i)}
                accessibilityLabel={`${xLabel(p.x)}: ${series.map((s) => `${s.label} ${s.points[i] ? format(s.points[i]!.y) : ''}`).join(', ')}`}
                style={{ position: 'absolute', left: xs(i) - w0 / 2, width: w0, top: 0, height }} />
            );
          })}
        </View>
        {hover !== null ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: Math.min(Math.max(0, xs(hover) - 80), width - 170), width: 160, backgroundColor: colors.text, borderRadius: 8, padding: 8, gap: 2 }}>
            <Text variant="caption" color="rgba(255,255,255,.8)">{digits(xLabel(longest.points[hover]!.x))}</Text>
            {series.map((s) => s.points[hover] ? (
              <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.color }} />
                <Text variant="smallStrong" color={colors.white}>{s.label} {digits(format(s.points[hover]!.y))}</Text>
              </View>
            ) : null)}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Column chart, e.g. weekly counts. The last column (the current week) is labelled. */
export function ColumnChart({ data, color = colors.primary, height = 160, digits = (s: string) => s, xLabel = (x: string) => x, valueLabel }: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  digits?: (s: string) => string;
  xLabel?: (x: string) => string;
  valueLabel?: (v: number) => string;
}) {
  const [width, onLayout] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  if (!data.length) return null;
  const { hi, ticks } = niceTicks(0, Math.max(1, ...data.map((d) => d.value)), 3);
  const left = 32, right = 8, top = 18, bottom = 24;
  const band = (width - left - right) / data.length;
  const bw = Math.min(24, band - 2);
  const ys = (v: number) => top + (1 - v / (hi || 1)) * (height - top - bottom);
  const base = ys(0);
  const show = hover ?? data.length - 1;
  return (
    <View onLayout={onLayout} style={{ width: '100%', direction: 'ltr' }}>
      <Svg width={width} height={height}>
        {ticks.map((tk) => <Line key={tk} x1={left} x2={width - right} y1={ys(tk)} y2={ys(tk)} stroke={GRID} strokeWidth={1} />)}
        {ticks.map((tk) => <SvgText fontFamily={FONT_FAMILY} key={`l${tk}`} x={left - 6} y={ys(tk) + 4} fontSize={11} fill={AXIS_TEXT} textAnchor="end">{digits(String(tk))}</SvgText>)}
        {data.map((d, i) => {
          const x = left + i * band + (band - bw) / 2;
          const y = ys(d.value);
          const h = Math.max(0, base - y);
          const r = Math.min(4, h);
          const path = h ? `M${x},${base} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + bw - r},${y} Q${x + bw},${y} ${x + bw},${y + r} L${x + bw},${base} Z` : '';
          return (
            <G key={d.label + i}>
              {path ? <Path d={path} fill={color} opacity={hover === null || hover === i ? 1 : 0.45} /> : null}
              {i === show ? <SvgText fontFamily={FONT_FAMILY} x={x + bw / 2} y={y - 5} fontSize={11} fontWeight="700" fill={colors.text} textAnchor="middle">{digits(valueLabel ? valueLabel(d.value) : String(d.value))}</SvgText> : null}
            </G>
          );
        })}
        <SvgText fontFamily={FONT_FAMILY} x={left} y={height - 6} fontSize={11} fill={AXIS_TEXT}>{digits(xLabel(data[0]!.label))}</SvgText>
        <SvgText fontFamily={FONT_FAMILY} x={width - right} y={height - 6} fontSize={11} fill={AXIS_TEXT} textAnchor="end">{digits(xLabel(data[data.length - 1]!.label))}</SvgText>
      </Svg>
      <View style={{ position: 'absolute', left: 0, top: 0, width, height }}>
        {data.map((d, i) => (
          <Pressable key={d.label + i} onHoverIn={() => setHover(i)} onHoverOut={() => setHover(null)} onPress={() => setHover(hover === i ? null : i)}
            accessibilityLabel={`${xLabel(d.label)}: ${d.value}`}
            style={{ position: 'absolute', left: left + i * band, width: band, top: 0, height }} />
        ))}
      </View>
      {hover !== null ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -6, left: Math.min(Math.max(0, left + hover * band - 50), width - 130), backgroundColor: colors.text, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }}>
          <Text variant="caption" color={colors.white}>{digits(xLabel(data[hover]!.label))} · {digits(valueLabel ? valueLabel(data[hover]!.value) : String(data[hover]!.value))}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Tiny trend line for a stat tile. */
export function Sparkline({ values, color = colors.primary, width = 96, height = 30 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const min = Math.min(...values), max = Math.max(...values);
  const xs = (i: number) => 3 + (i * (width - 6)) / (values.length - 1);
  const ys = (v: number) => 3 + (1 - (v - min) / (max - min || 1)) * (height - 6);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(v)}`).join(' ');
  return (
    <Svg style={{ direction: 'ltr' } as never} width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={d} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={xs(values.length - 1)} cy={ys(values[values.length - 1]!)} r={3.5} fill={color} stroke={colors.white} strokeWidth={1.5} />
    </Svg>
  );
}

/** Horizontal bars with a name and a number, e.g. diseases by count. */
export function BarList({ rows, color = colors.primary, digits = (s: string) => s }: { rows: { key: string; label: string; value: number; hint?: string }[]; color?: string; digits?: (s: string) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r) => (
        <View key={r.key} style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text variant="small" style={{ flex: 1 }} numberOfLines={1}>{r.label}</Text>
            <Text variant="smallStrong">{digits(String(r.value))}</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.neutralBg }}>
            <View style={{ width: `${(r.value / max) * 100}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
          </View>
        </View>
      ))}
    </View>
  );
}

