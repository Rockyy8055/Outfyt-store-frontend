// OutFyt Neon Palette - Light Blue Theme
export const palette = {
  // Primary Neon Colors
  white: '#FFFFFF',
  neonPurple: '#60A5FA',
  neonPink: '#93C5FD',
  neonBlue: '#00D4FF',
  neonViolet: '#3B82F6',
  
  // Background Colors
  darkBg: '#0A0A0F',
  darkSurface: '#12121A',
  darkCard: '#1A1A25',
  
  // Text Colors
  textPrimary: '#FFFFFF',
  textSecondary: '#A0A0B0',
  
  // UI Colors
  border: '#2A2A3A',
  divider: '#2A2A3A',
  
  // Legacy aliases for backwards compatibility
  warmIvory: '#0A0A0F',
  peachCream: '#12121A',
  blushPearl: '#1A1A25',
  lilacBloom: '#60A5FA',
  duskMauve: '#FF00FF',
  amberHighlight: '#00D4FF',
  amberPrimary: '#60A5FA',
  amberShadow: '#3B82F6',
  eveningSand: '#12121A',
  mauveMist: '#60A5FA',
  roseClay: '#1A1A25',
  violetDust: '#FF00FF',
  textBlack: '#FFFFFF',
  textMuted: '#A0A0B0',
} as const;

const baseGradient = (colors: string[], locations = [0, 0.5, 1]) => ({
  colors,
  locations,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
});

export const gradients = {
  // Neon Dark Gradient - Deep dark to purple glow
  backgroundLight: baseGradient(['#0A0A0F', '#12121A', '#1A0A2E']),
  backgroundDark: baseGradient(['#0A0A0F', '#12121A', '#1A0A2E']),
  surfaceLight: baseGradient(['#12121A', '#1A1A25', '#220A35'], [0, 0.5, 1]),
  surfaceDark: baseGradient(['#12121A', '#1A1A25', '#220A35'], [0, 0.5, 1]),
  cardLight: baseGradient(['#1A1A25', '#220A35', '#2A0A45'], [0, 0.6, 1]),
  cardDark: baseGradient(['#1A1A25', '#220A35', '#2A0A45'], [0, 0.6, 1]),
  heroLight: baseGradient(['#1A0A2E', '#220A35', '#2A0A45']),
  heroDark: baseGradient(['#1A0A2E', '#220A35', '#2A0A45']),
  // CTA Button Gradient - Light Blue to Blue
  cta: baseGradient(['#60A5FA', '#3B82F6', '#00D4FF'], [0, 0.5, 1]),
} as const;
