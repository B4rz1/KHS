import { Fragment } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { IconTile } from './IconTile';
import { colors, surface } from './theme';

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
    <View style={[surface(1), { overflow: 'hidden', paddingVertical: 6 }]}>
      {rows.map((r, i) => (
        <Fragment key={r.key}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: colors.border2, marginStart: r.icon ? 74 : 18, marginEnd: 18 }} /> : null}
          <PressableScale onPress={r.onPress} accessibilityRole="link" accessibilityLabel={r.subtitle ? `${r.title}. ${r.subtitle}` : r.title}
            hoverStyle={{ backgroundColor: '#F6F8FB' }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingHorizontal: 16, paddingVertical: 11, marginHorizontal: 6, borderRadius: 14 }}>
            {r.icon ? <IconTile name={r.icon} size={42} hue={r.danger ? 'rose' : undefined} /> : null}
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong" color={r.danger ? colors.emergency : colors.text}>{r.title}</Text>
              {r.subtitle ? <Text variant="small" color={colors.muted}>{r.subtitle}</Text> : null}
            </View>
            {r.right ? <Text variant="smallStrong" color={colors.muted}>{r.right}</Text> : null}
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.neutralBg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="forward" color={colors.textSoft} size={15} strokeWidth={2.4} />
            </View>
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
        <View key={r.label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border2 }}>
          <Text variant="body" color={colors.muted} style={{ minWidth: 140, flexBasis: 140 }}>{r.label}</Text>
          <Text color={r.color ?? colors.text} weight={r.strong ? 700 : 600} style={{ flex: 1, minWidth: 160 }}>{r.value}</Text>
        </View>
      ))}
    </View>
  );
}
