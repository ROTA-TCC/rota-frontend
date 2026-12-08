import { useTheme } from '@/providers/ThemeProvider';
import { BrandColors } from './palette';

export interface ProfilePalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  achievement: string;
  flame: string;
}

export const ProfileDarkColors: ProfilePalette = {
  background: '#08080A',
  surface: '#18181B',
  surfaceElevated: '#242428',
  border: 'rgba(255, 255, 255, 0.05)',
  textPrimary: '#FFFFFF',
  textSecondary: '#8E8E93',
  accent: BrandColors.orange,
  accentSoft: 'rgba(254, 153, 0, 0.12)',
  accentText: BrandColors.accentText,
  achievement: BrandColors.green,
  flame: BrandColors.orange,
};

export const ProfileLightColors: ProfilePalette = {
  background: '#F5F5F7',
  surface: '#FFFFFF',
  surfaceElevated: '#EFEFF2',
  border: 'rgba(0, 0, 0, 0.06)',
  textPrimary: '#111113',
  textSecondary: '#6B7280',
  accent: BrandColors.orange,
  accentSoft: 'rgba(254, 153, 0, 0.14)',
  accentText: BrandColors.accentText,
  achievement: BrandColors.green,
  flame: BrandColors.orange,
};

export const useProfileColors = (): ProfilePalette => {
  const { isDark } = useTheme();
  return isDark ? ProfileDarkColors : ProfileLightColors;
};
