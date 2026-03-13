import React, { forwardRef } from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { Text } from './Text';

type Props = TextInputProps & {
  label?: string;
  containerStyle?: ViewStyle;
  helperText?: string;
  errorText?: string;
};

export const Input = forwardRef<TextInput, Props>(
  ({ label, containerStyle, helperText, errorText, style, ...rest }, ref) => {
    const { components, spacing, radii, colors } = useTheme();
    const inputTokens = components.input;
    const hasError = Boolean(errorText);

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? (
          <Text variant="label" style={styles.label}>
            {label}
          </Text>
        ) : null}
        <View
          style={[
            styles.inputWrapper,
            {
              backgroundColor: inputTokens.background,
              borderColor: hasError ? colors.accent : inputTokens.border,
              borderRadius: radii.lg,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.sm + 2,
            },
          ]}
        >
          <TextInput
            ref={ref}
            style={[
              styles.input,
              {
                color: inputTokens.text,
              },
              style,
            ]}
            placeholderTextColor={inputTokens.placeholder}
            {...rest}
          />
        </View>
        {errorText ? (
          <Text variant="bodySm" style={[styles.helper, { color: colors.accent }]}>
            {errorText}
          </Text>
        ) : helperText ? (
          <Text variant="bodySm" muted style={styles.helper}>
            {helperText}
          </Text>
        ) : null}
      </View>
    );
  }
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  inputWrapper: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    fontSize: 16,
  },
  helper: {
    marginTop: 6,
  },
});
