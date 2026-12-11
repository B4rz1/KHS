import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { useLang } from '@/lib/i18n';
import { Icon } from './Icon';
import { Text } from './Text';
import { colors, FONT } from './theme';

export function Field({ label, locked, hint, error, ...rest }: TextInputProps & { label: string; locked?: boolean; hint?: string; error?: string }) {
  const { rtl } = useLang();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text variant="smallStrong" color={colors.textSoft} style={{ fontSize: 15 }}>{label}</Text>
        {locked ? <Icon name="lock" size={14} color={colors.muted} /> : null}
      </View>
      <TextInput
        {...rest}
        editable={!locked && rest.editable !== false}
        onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
        placeholderTextColor="#8391A3"
        accessibilityLabel={label}
        style={[
          {
            minHeight: 50, borderRadius: 12, borderWidth: focus ? 2 : 1, paddingHorizontal: focus ? 13 : 14, fontSize: 16,
            borderColor: error ? colors.emergency : focus ? colors.primary : colors.inputBorder,
            ...(focus ? ({ outlineWidth: 0, boxShadow: '0 0 0 4px rgba(16,185,129,0.22)' } as object) : {}),
            backgroundColor: locked ? colors.neutralBg : colors.white,
            color: locked ? colors.muted : colors.text,
            fontFamily: rtl ? FONT.arabic[400] : FONT.inter[400],
            textAlign: rtl ? 'right' : 'left',
            writingDirection: rtl ? 'rtl' : 'ltr',
          },
          rest.style,
        ]}
      />
      {error ? <Text variant="small" color={colors.emergency}>{error}</Text> : hint ? <Text variant="small" color={colors.muted}>{hint}</Text> : null}
    </View>
  );
}
