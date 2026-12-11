import { Fragment } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, shadow } from './theme';

export interface ListRow {
  key: string;
  title: string;
  subtitle?: string;
  icon?: IconName;
  onPress?: () => void;
  right?: string;
  danger?: boolean;
}

/** A white panel of tappable rows separated by thin lines (the classic public-service link list). */
export function LinkList({ rows }: { rows: ListRow[] }) {
  return (
    <View style={[{ backgroundColor: colors.white, borderRadius: 14, borderWidth: 1, borderColor: colors.border2, overflow: 'hidden' }, shadow(1)]}>
      {rows.map((r, i) => (
        <Fragment key={r.key}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: colors.border2, marginStart: r.icon ? 72 : 16 }} /> : null}
          <PressableScale onPress={r.onPress} accessibilityRole="link" accessibilityLabel={r.subtitle ? `${r.title}. ${r.subtitle}` : r.title}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 16, paddingVertical: 12 }}>
            {r.icon ? (
              <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: r.danger ? colors.badBg : colors.primaryTint }}>
                <Icon name={r.icon} color={r.danger ? colors.emergency : colors.primary} size={21} />
              </View>
            ) : null}
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong" color={r.danger ? colors.emergency : colors.text}>{r.title}</Text>
              {r.subtitle ? <Text variant="small" color={colors.muted}>{r.subtitle}</Text> : null}
            </View>
            {r.right ? <Text variant="smallStrong" color={colors.muted}>{r.right}</Text> : null}
            <Icon name="forward" color={colors.muted} size={18} />
          </PressableScale>
        </Fragment>
      ))}
    </View>
  );
}

/** Label and value pairs, e.g. on a record or profile (summary list). */
export function SummaryList({ rows }: { rows: { label: string; value: string; strong?: boolean; color?: string }[] }) {
  return (
    <View style={{ gap: 0 }}>
      {rows.map((r, i) => (
        <View key={r.label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
          <Text variant="bodyStrong" style={{ minWidth: 140, flexBasis: 140 }}>{r.label}</Text>
          <Text color={r.color ?? colors.text} weight={r.strong ? 700 : 400} style={{ flex: 1, minWidth: 160 }}>{r.value}</Text>
        </View>
      ))}
    </View>
  );
}
