import { gradients, palette } from './theme/colors';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  triple: 36,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700' as const,
  },
  headline: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700' as const,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  bodySm: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600' as const,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
} as const;

export const shadows = {
  soft: {
    shadowColor: '#00000033',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  raised: {
    shadowColor: '#00000026',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 32,
    elevation: 12,
  },
} as const;

export const withOpacity = (hex: string, opacity: number): string => {
  const sanitized = hex.replace('#', '');
  const bigint = parseInt(sanitized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

const baseTokens = {
  palette,
  spacing,
  radii,
  typography,
  shadows,
};

const lightGradients = {
  background: gradients.backgroundLight,
  surface: gradients.surfaceLight,
  card: gradients.cardLight,
  hero: gradients.heroLight,
  cta: gradients.cta,
} as const;

const darkGradients = {
  background: gradients.backgroundDark,
  surface: gradients.surfaceDark,
  card: gradients.cardDark,
  hero: gradients.heroDark,
  cta: gradients.cta,
} as const;

const createTextTokens = (base: string) => ({
  primary: base,
  secondary: withOpacity(base, 0.78),
  muted: withOpacity(base, 0.6),
  placeholder: withOpacity(base, 0.4),
});

const buildTheme = (
  mode: 'light' | 'dark',
  gradientSet: typeof lightGradients,
  borderOpacity: number
) => {
  const textBase = '#FFFFFF';
  const text = createTextTokens(textBase);

  // Glassmorphism surfaces - transparent with blur
  const surfaces = {
    background: 'transparent',
    surface: 'rgba(255, 255, 255, 0.03)',
    card: 'rgba(255, 255, 255, 0.05)',
    hero: 'rgba(255, 255, 255, 0.08)',
    overlay: 'rgba(0, 0, 0, 0.3)',
  } as const;

  const baseBorderColor = 'rgba(255, 255, 255, 0.1)';

  return {
    ...baseTokens,
    radius: radii,
    mode,
    gradients: gradientSet,
    colors: {
      text,
      border: baseBorderColor,
      divider: 'rgba(255, 255, 255, 0.06)',
      accent: '#60A5FA',
    } as const,
    surfaces,
    glass: {
      intensity: 20,
      tint: 'dark' as const,
      borderGlow: 'rgba(96, 165, 250, 0.15)',
      innerShadow: 'rgba(255, 255, 255, 0.02)',
    },
    components: {
      button: {
        primaryGradient: gradientSet.cta,
        text: text.primary,
        pressedOpacity: 0.92,
        disabledOpacity: 0.55,
        secondary: {
          background: 'rgba(255, 255, 255, 0.05)',
          border: 'rgba(255, 255, 255, 0.12)',
          text: text.secondary,
        },
      },
      input: {
        background: 'rgba(255, 255, 255, 0.04)',
        border: 'rgba(255, 255, 255, 0.1)',
        text: text.primary,
        placeholder: text.placeholder,
      },
      card: {
        background: surfaces.card,
        border: 'rgba(255, 255, 255, 0.08)',
      },
      pill: {
        background: 'rgba(255, 255, 255, 0.06)',
        border: 'rgba(255, 255, 255, 0.1)',
        text: text.secondary,
      },
      bottomNav: {
        background: 'rgba(0, 0, 0, 0.4)',
        border: 'rgba(255, 255, 255, 0.08)',
        badgeActive: '#60A5FA',
        badgeInactive: 'transparent',
        iconInactive: text.muted,
        labelActive: '#60A5FA',
        labelInactive: text.muted,
        shadowColor: 'rgba(0, 0, 0, 0.5)',
      },
    } as const,
  } as const;
};

export const lightTheme = buildTheme('light', lightGradients, 0.16);

export const darkTheme = buildTheme('dark', darkGradients, 0.22);

export type Theme = typeof lightTheme;
