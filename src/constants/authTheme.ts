import { useTheme } from '@/providers/ThemeProvider';
import { BrandColors } from './palette';

export interface AuthTheme {
  background: string;
  surface: string;
  surfaceFocused: string;
  surfacePressed: string;
  border: string;
  borderStrong: string;
  borderFocused: string;
  borderError: string;
  text: string;
  textMuted: string;
  textFaint: string;
  success: string;
  error: string;
  errorBannerBackground: string;
  errorBannerBorder: string;
  submit: string;
  submitPressed: string;
  submitText: string;
  link: string;
  switchTrackOff: string;
  switchTrackOn: string;
  switchBorderOff: string;
  switchBorderOn: string;
  switchThumbOff: string;
  switchThumbOn: string;
}

export const AuthLightTheme: AuthTheme = {
  background: '#f8f8f9',
  surface: '#ffffff',
  surfaceFocused: '#ffffff',
  surfacePressed: '#f1f1f3',
  border: '#ededf0',
  borderStrong: '#d1d1d6',
  borderFocused: BrandColors.orange,
  borderError: '#fca5a5',
  text: '#111111',
  textMuted: '#6e6e73',
  textFaint: '#8e8e93',
  success: BrandColors.green,
  error: '#dc2626',
  errorBannerBackground: 'rgba(220, 38, 38, 0.06)',
  errorBannerBorder: 'rgba(220, 38, 38, 0.2)',
  submit: BrandColors.orange,
  submitPressed: BrandColors.orange,
  submitText: BrandColors.accentText,
  link: BrandColors.orange,
  switchTrackOff: '#cccccc',
  switchTrackOn: BrandColors.orange,
  switchBorderOff: 'transparent',
  switchBorderOn: BrandColors.orange,
  switchThumbOff: '#ffffff',
  switchThumbOn: '#ffffff',
};

export const AuthDarkTheme: AuthTheme = {
  background: '#09090b',
  surface: '#18181b',
  surfaceFocused: '#1f1f23',
  surfacePressed: '#27272a',
  border: '#27272a',
  borderStrong: '#3f3f46',
  borderFocused: BrandColors.orange,
  borderError: '#7f1d1d',
  text: '#ffffff',
  textMuted: '#a1a1aa',
  textFaint: '#71717a',
  success: BrandColors.green,
  error: '#f87171',
  errorBannerBackground: 'rgba(248, 113, 113, 0.08)',
  errorBannerBorder: 'rgba(248, 113, 113, 0.25)',
  submit: BrandColors.orange,
  submitPressed: BrandColors.orange,
  submitText: BrandColors.accentText,
  link: BrandColors.orange,
  switchTrackOff: '#27272a',
  switchTrackOn: BrandColors.orange,
  switchBorderOff: '#3f3f46',
  switchBorderOn: BrandColors.orange,
  switchThumbOff: '#f4f4f5',
  switchThumbOn: '#09090b',
};

export const AuthThemes = {
  light: AuthLightTheme,
  dark: AuthDarkTheme,
} as const;

export const useAuthTheme = (): AuthTheme => {
  const { isDark } = useTheme();
  return isDark ? AuthDarkTheme : AuthLightTheme;
};
