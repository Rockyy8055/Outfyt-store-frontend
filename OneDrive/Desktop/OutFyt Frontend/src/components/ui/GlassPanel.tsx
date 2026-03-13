import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface GlassPanelProps extends ViewProps {
  intensity?: number;
  tint?: 'light' | 'dark' | 'extraLight' | 'default';
  borderGlow?: boolean;
  children: React.ReactNode;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  intensity = 25,
  tint = 'dark',
  borderGlow = false,
  children,
  style,
  ...props
}) => {
  return (
    <View style={[styles.container, borderGlow && styles.borderGlow, style]} {...props}>
      <BlurView intensity={intensity} tint={tint} style={StyleSheet.absoluteFill}>
        <View style={styles.innerOverlay} />
      </BlurView>
      <View style={styles.content}>{children}</View>
      {borderGlow && (
        <View style={styles.glowOverlay} pointerEvents="none" />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  borderGlow: {
    borderColor: 'rgba(96, 165, 250, 0.2)',
    shadowColor: '#60A5FA',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  innerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  content: {
    padding: 16,
  },
  glowOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.1)',
  },
});

export default GlassPanel;
