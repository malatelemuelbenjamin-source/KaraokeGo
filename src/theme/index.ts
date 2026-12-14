/**
 * KARAOKEGO design system.
 * All screens and components must use these tokens instead of hard-coded values.
 */

export const colors = {
  background: '#080D19',
  backgroundElevated: '#101827',
  card: '#172235',
  cardAlt: '#1B2841',
  cardBorder: '#22304A',
  accent: '#FFD43B',
  accentPressed: '#F2C400',
  accentSoft: 'rgba(255, 212, 59, 0.14)',
  textPrimary: '#FFFFFF',
  textSecondary: '#9BA8BC',
  textMuted: '#6B7A90',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  overlay: 'rgba(4, 8, 16, 0.72)',
  scrim: 'rgba(4, 8, 16, 0.88)',
  transparent: 'transparent',
} as const;

export const gradients = {
  screen: ['#0A1120', '#080D19', '#060A13'] as const,
  card: ['#1B2841', '#131D2E'] as const,
  accent: ['#FFD43B', '#FFB020'] as const,
  karaoke: ['#0B1324', '#080D19', '#04070E'] as const,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 32, fontWeight: '800' as const, letterSpacing: 0.4 },
  title: { fontSize: 22, fontWeight: '700' as const },
  heading: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '500' as const },
  caption: { fontSize: 12, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  floating: {
    shadowColor: '#000000',
    shadowOpacity: 0.42,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  accent: {
    shadowColor: '#FFD43B',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
} as const;

/** Motion stays short and quiet. Durations are in milliseconds. */
export const motion = {
  fast: 140,
  base: 220,
  slow: 360,
} as const;

/** Font sizes for lyric lines. The Settings screen sets the choice. */
export const lyricsSizes = {
  small: 17,
  medium: 21,
  large: 26,
} as const;

export type LyricsSize = keyof typeof lyricsSizes;

export const layout = {
  screenPadding: spacing.lg,
  tabBarHeight: 58,
  minTouch: 48,
  /** Keeps wide Android tablets and the web preview readable. */
  maxContentWidth: 620,
} as const;

export const screenPadding = layout.screenPadding;

export const theme = {
  colors,
  gradients,
  spacing,
  radius,
  typography,
  shadows,
  motion,
  lyricsSizes,
  layout,
  screenPadding,
};
export default theme;
