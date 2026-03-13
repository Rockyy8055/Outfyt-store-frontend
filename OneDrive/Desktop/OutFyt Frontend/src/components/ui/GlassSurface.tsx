import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface GlassSurfaceProps extends ViewProps {
  intensity?: number;
  tint?: 'light' | 'dark' | 'extraLight' | 'default';
  variant?: 'default' | 'elevated' | 'accent';
  children: React.ReactNode;
}

export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  intensity = 15,
  tint = 'dark',
  variant = 'default',
  children,
  style,
  ...props
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'elevated':
        return styles.elevated;
      case 'accent':
        return styles.accent;
      default:
        return styles.default;
    }
  };

  return (
    <View style={[styles.container, getVariantStyles(), style]} {...props}>
      <BlurView intensity={intensity} tint={tint} style={StyleSheet.absoluteFill}>
        <View style={styles.innerOverlay} />
      </BlurView>
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  default: {
    borderRadius: 20,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  elevated: {
    borderRadius: 24,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  accent: {
    borderRadius: 20,
    borderColor: 'rgba(96, 165, 250, 0.2)',
  },
  innerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  content: {
    flex: 1,
  },
});

export default GlassSurface;
