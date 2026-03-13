import React from 'react';
import { StyleSheet, TouchableOpacity, TouchableOpacityProps, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

interface GlassPillProps extends TouchableOpacityProps {
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  intensity?: number;
}

export const GlassPill: React.FC<GlassPillProps> = ({
  label,
  icon,
  active = false,
  intensity = 30,
  style,
  ...props
}) => {
  return (
    <TouchableOpacity activeOpacity={0.85} style={[styles.container, style]} {...props}>
      <BlurView intensity={intensity} tint="dark" style={styles.blur}>
        <View style={[styles.content, active && styles.activeContent]}>
          {icon}
          <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
        </View>
      </BlurView>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  blur: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  activeContent: {
    backgroundColor: 'rgba(96, 165, 250, 0.25)',
  },
  label: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    fontWeight: '600',
  },
  activeLabel: {
    color: '#60A5FA',
  },
});

export default GlassPill;
