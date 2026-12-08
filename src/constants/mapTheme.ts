import { useTheme } from '@/providers/ThemeProvider';
import { BrandColors } from './palette';

export interface MapPalette {
  background: string;
  surface: string;
  surfaceStrong: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  accentBorder: string;
  overlay: string;
  shadow: string;
  badgeBackground: string;
  badgeText: string;
  sheetTop: string;
  sheetBottom: string;
  cardSurface: string;
  divider: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
}

export const MapDarkColors: MapPalette = {
  background: '#121212',
  surface: 'rgba(20, 20, 20, 0.95)',
  surfaceStrong: '#1A1A1A',
  border: 'rgba(255, 255, 255, 0.1)',
  textPrimary: '#FFFFFF',
  textSecondary: '#A0A0A0',
  textMuted: '#656C78',
  accent: BrandColors.orange,
  accentSoft: 'rgba(254, 153, 0, 0.12)',
  accentText: BrandColors.accentText,
  accentBorder: 'rgba(254, 153, 0, 0.35)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: '#000000',
  badgeBackground: '#FFFFFF',
  badgeText: '#000000',
  sheetTop: '#1B1E23',
  sheetBottom: '#14161A',
  cardSurface: '#1D2026',
  divider: 'rgba(255, 255, 255, 0.06)',
  success: BrandColors.green,
  successSoft: 'rgba(50, 224, 132, 0.12)',
  warning: '#FE9900',
  warningSoft: 'rgba(254, 153, 0, 0.12)',
};

export const MapLightColors: MapPalette = {
  background: '#F5F5F7',
  surface: 'rgba(255, 255, 255, 0.97)',
  surfaceStrong: '#FFFFFF',
  border: 'rgba(0, 0, 0, 0.08)',
  textPrimary: '#111113',
  textSecondary: '#6B7280',
  textMuted: '#8A909C',
  accent: BrandColors.orange,
  accentSoft: 'rgba(254, 153, 0, 0.12)',
  accentText: BrandColors.accentText,
  accentBorder: 'rgba(254, 153, 0, 0.32)',
  overlay: 'rgba(0, 0, 0, 0.35)',
  shadow: '#000000',
  badgeBackground: '#111113',
  badgeText: '#FFFFFF',
  sheetTop: '#FFFFFF',
  sheetBottom: '#F7F7FA',
  cardSurface: '#EDEEF2',
  divider: 'rgba(0, 0, 0, 0.06)',
  success: BrandColors.green,
  successSoft: 'rgba(50, 224, 132, 0.12)',
  warning: '#B45309',
  warningSoft: 'rgba(180, 83, 9, 0.1)',
};

export const useMapColors = (): MapPalette => {
  const { isDark } = useTheme();
  return isDark ? MapDarkColors : MapLightColors;
};
