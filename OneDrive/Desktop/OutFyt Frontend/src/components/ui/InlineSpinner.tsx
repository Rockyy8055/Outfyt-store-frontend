import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';

export type InlineSpinnerProps = {
  size?: 'small' | 'large';
};

export const InlineSpinner: React.FC<InlineSpinnerProps> = ({ size = 'small' }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container} accessibilityRole="progressbar">
      <ActivityIndicator size={size} color={colors.accent} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
