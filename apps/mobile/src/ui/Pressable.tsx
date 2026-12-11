import { type ReactNode } from 'react';
import { Pressable as RNPressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

/** Style keys that size and place the element among its siblings: these go on the outer element. */
const OUTER_KEYS = new Set([
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight',
  'margin', 'marginTop', 'marginBottom', 'marginStart', 'marginEnd', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'position', 'top', 'bottom', 'start', 'end', 'left', 'right', 'zIndex',
]);

/** A pressable area with calm feedback (slight dimming) and a visible keyboard focus. */
export function PressableScale({ children, style, ...rest }: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number }) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) (OUTER_KEYS.has(k) ? outer : inner)[k] = v;
  delete (rest as { scaleTo?: number }).scaleTo;
  return (
    <RNPressable {...rest} style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [outer as ViewStyle, { opacity: pressed ? 0.75 : 1, borderRadius: 6 }, focused ? ({ outlineColor: '#FFEB3B', outlineWidth: 3, outlineStyle: 'solid' } as ViewStyle) : null]}>
      <View style={[{ flexGrow: 1 }, inner as ViewStyle]}>{children}</View>
    </RNPressable>
  );
}
