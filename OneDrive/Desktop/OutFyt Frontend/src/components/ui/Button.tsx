import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../../theme/ThemeProvider';
import { Text } from './Text';

type ButtonVariant = 'primary' | 'secondary';

type Props = PressableProps & {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  style?: ViewStyle;
  labelStyle?: TextStyle;
};

export const Button: React.FC<Props> = ({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  style,
  labelStyle,
  ...rest
}) => {
  const { spacing, radii, components } = useTheme();
  const buttonTokens = components.button;
  const isDisabled = disabled || loading;

  if (variant === 'primary') {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.base,
          styles.primaryWrapper,
          {
            borderRadius: radii.xl,
            opacity: isDisabled ? buttonTokens.disabledOpacity : pressed ? buttonTokens.pressedOpacity : 1,
          },
          style,
        ]}
        {...rest}
      >
        <LinearGradient
          colors={buttonTokens.primaryGradient.colors}
          locations={buttonTokens.primaryGradient.locations}
          start={buttonTokens.primaryGradient.start}
          end={buttonTokens.primaryGradient.end}
          style={[styles.gradient, { borderRadius: radii.xl, paddingVertical: spacing.md + 4 }]}
        >
          {loading ? (
            <ActivityIndicator color={buttonTokens.text} />
          ) : (
            <Text
              variant="body"
              style={[
                styles.label,
                {
                  color: buttonTokens.text,
                  fontWeight: '700',
                },
                labelStyle,
              ]}
            >
              {label}
            </Text>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: buttonTokens.secondary.border,
          backgroundColor: buttonTokens.secondary.background,
          opacity: isDisabled ? buttonTokens.disabledOpacity : pressed ? buttonTokens.pressedOpacity : 1,
          paddingVertical: spacing.md,
          alignItems: 'center',
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={buttonTokens.secondary.text} />
      ) : (
        <Text
          variant="body"
          style={[
            styles.label,
            {
              color: buttonTokens.secondary.text,
              fontWeight: '600',
            },
            labelStyle,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    width: '100%',
  },
  primaryWrapper: {
    overflow: 'hidden',
  },
  gradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
