import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Text, TextVariant } from './Text';

type PillLabelProps = {
  label: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  variant?: TextVariant;
  compact?: boolean;
};

export const PillLabel: React.FC<PillLabelProps> = ({ label, tone = 'default', variant = 'bodySm', compact = false }) => {
  const theme = useTheme();

  const palette = {
    default: {
      background: theme.components.pill.background,
      border: theme.components.pill.border,
      text: theme.components.pill.text,
    },
    success: {
      background: 'rgba(34,197,94,0.16)',
      border: 'rgba(34,197,94,0.32)',
      text: '#34D399',
    },
    warning: {
      background: 'rgba(250,204,21,0.16)',
      border: 'rgba(250,204,21,0.32)',
      text: '#FCD34D',
    },
    danger: {
      background: 'rgba(248,113,113,0.16)',
      border: 'rgba(248,113,113,0.32)',
      text: '#F87171',
    },
  } as const;

  const selected = palette[tone];
  const padding = compact ? styles.compact : styles.regular;

  return (
    <View
      style={[
        styles.wrapper,
        padding,
        {
          backgroundColor: selected.background,
          borderColor: selected.border,
        },
      ]}
    >
      <Text variant={variant} style={{ color: selected.text }}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
  },
  compact: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  regular: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
});
