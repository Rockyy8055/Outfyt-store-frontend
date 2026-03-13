import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { BlurView } from 'expo-blur';

interface GlassInputProps extends TextInputProps {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  intensity?: number;
}

export const GlassInput: React.FC<GlassInputProps> = ({
  leftIcon,
  rightIcon,
  intensity = 25,
  style,
  ...props
}) => {
  return (
    <View style={[styles.container, style]}>
      <BlurView intensity={intensity} tint="dark" style={styles.blur}>
        <View style={styles.content}>
          {leftIcon && <View style={styles.iconContainer}>{leftIcon}</View>}
          <TextInput
            style={[styles.input, !!leftIcon && styles.inputWithLeftIcon]}
            placeholderTextColor="rgba(255, 255, 255, 0.4)"
            {...props}
          />
          {rightIcon && <View style={styles.iconContainer}>{rightIcon}</View>}
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  blur: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  iconContainer: {
    marginHorizontal: 4,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
  inputWithLeftIcon: {
    marginLeft: 8,
  },
});

export default GlassInput;
