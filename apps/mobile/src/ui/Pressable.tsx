import { type ReactNode } from 'react';
import { Platform, Pressable as RNPressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { transition } from './theme';

/** Style keys that size and place the element among its siblings: these go on the outer element. */
const OUTER_KEYS = new Set([
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight',
  'margin', 'marginTop', 'marginBottom', 'marginStart', 'marginEnd', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'position', 'top', 'bottom', 'start', 'end', 'left', 'right', 'zIndex',
]);

/**
 * A pressable area: shrinks slightly when pressed, can lift on hover (web, `lift`), and shows a visible keyboard focus ring.
 */
export function PressableScale({ children, style, lift, hoverStyle, ...rest }: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number; lift?: boolean; hoverStyle?: ViewStyle }) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) (OUTER_KEYS.has(k) ? outer : inner)[k] = v;
  const scaleTo = (rest as { scaleTo?: number }).scaleTo ?? 0.98;
  delete (rest as { scaleTo?: number }).scaleTo;
  const radius = (inner.borderRadius as number | undefined) ?? 8;
  return (
    <RNPressable {...rest} style={(s) => {
      const { pressed, focused, hovered } = s as { pressed: boolean; focused?: boolean; hovered?: boolean };
      return [
        outer as ViewStyle,
        { borderRadius: radius },
        transition,
        pressed ? { transform: [{ scale: scaleTo }], opacity: Platform.OS === 'web' ? 1 : 0.9 } : lift && hovered ? { transform: [{ translateY: -3 }] } : null,
        focused ? ({ outlineColor: '#FACC15', outlineWidth: 3, outlineStyle: 'solid', outlineOffset: 2 } as ViewStyle) : null,
      ];
    }}>
      {(s) => {
        const hovered = (s as { hovered?: boolean }).hovered;
        return <View style={[{ flexGrow: 1 }, transition, inner as ViewStyle, hovered && hoverStyle ? hoverStyle : null]}>{children}</View>;
      }}
    </RNPressable>
  );
}
