import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface GlassBackgroundProps extends ViewProps {
  children: React.ReactNode;
  variant?: 'default' | 'gradient' | 'accent';
}

export const GlassBackground: React.FC<GlassBackgroundProps> = ({
  children,
  variant = 'gradient',
  style,
  ...props
}) => {
  if (variant === 'gradient') {
    return (
      <View style={[styles.container, style]} {...props}>
        <LinearGradient
          colors={['#0a0a1a', '#0f0f2a', '#1a1a3a', '#0a0a1a']}
          locations={[0, 0.3, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.overlay} />
        <View style={styles.content}>{children}</View>
      </View>
    );
  }

  if (variant === 'accent') {
    return (
      <View style={[styles.container, style]} {...props}>
        <LinearGradient
          colors={['#0a0a1a', '#0a1a2a', '#1a2a4a', '#0a1a2a', '#0a0a1a']}
          locations={[0, 0.2, 0.5, 0.8, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.accentOverlay} />
        <View style={styles.content}>{children}</View>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]} {...props}>
      <View style={styles.solidBackground} />
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  solidBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0a0a1a',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
  },
  accentOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(96, 165, 250, 0.02)',
  },
  content: {
    flex: 1,
  },
});

export default GlassBackground;
