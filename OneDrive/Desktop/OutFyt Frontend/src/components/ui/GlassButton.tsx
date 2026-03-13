import React from 'react';
import { StyleSheet, TouchableOpacity, TouchableOpacityProps, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

interface GlassButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: React.ReactNode;
  intensity?: number;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  label,
  variant = 'primary',
  icon,
  intensity = 40,
  style,
  ...props
}) => {
  if (variant === 'primary') {
    return (
      <TouchableOpacity activeOpacity={0.9} style={style} {...props}>
        <LinearGradient
          colors={['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.4)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.primaryButton}
        >
          <View style={styles.buttonContent}>
            {icon}
            <Text style={styles.primaryLabel}>{label}</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity activeOpacity={0.9} style={[styles.glassContainer, style]} {...props}>
      <BlurView intensity={intensity} tint="dark" style={styles.blur}>
        <View style={[styles.buttonContent, variant === 'ghost' && styles.ghostButton]}>
          {icon}
          <Text style={[styles.secondaryLabel, variant === 'ghost' && styles.ghostLabel]}>{label}</Text>
        </View>
      </BlurView>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  glassContainer: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  blur: {
    flex: 1,
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingVertical: 4,
  },
  primaryLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  ghostButton: {
    backgroundColor: 'transparent',
  },
  ghostLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
});

export default GlassButton;
