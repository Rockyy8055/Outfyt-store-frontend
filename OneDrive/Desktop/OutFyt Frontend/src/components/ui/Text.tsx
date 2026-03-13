import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';

export type TextVariant = 'display' | 'headline' | 'title' | 'body' | 'bodySm' | 'label';

type Props = TextProps & {
  variant?: TextVariant;
  muted?: boolean;
  align?: 'left' | 'center' | 'right';
};

export const Text: React.FC<Props> = ({
  children,
  style,
  variant = 'body',
  muted = false,
  align = 'left',
  ...rest
}) => {
  const { typography, colors } = useTheme();
  const typo = typography[variant];
  const color = muted ? colors.text.muted : colors.text.primary;

  return (
    <RNText
      {...rest}
      style={[
        styles.base,
        typo,
        { color, textAlign: align },
        style,
      ]}
    >
      {children}
    </RNText>
  );
};

const styles = StyleSheet.create({
  base: {
    fontFamily: 'System',
  },
});
