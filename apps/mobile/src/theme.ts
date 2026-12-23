import { useColorScheme } from 'react-native';

const light = { bg: '#f5f7fb', surface: '#ffffff', line: '#dde4f0', text: '#0c1a3a', muted: '#52627f', brand: '#0f3fa6', onBrand: '#ffffff', ok: '#0d7a5f', okBg: '#dcf7ee', info: '#00647c', infoBg: '#d9f3fa', warn: '#8a5a00', warnBg: '#fff1d6', bad: '#a3162f', badBg: '#fde3e6', neutralBg: '#e8ecf4' };
const dark = { bg: '#0a1328', surface: '#101c38', line: '#243558', text: '#e8eeff', muted: '#9aabcf', brand: '#2f64e0', onBrand: '#ffffff', ok: '#3ee0b8', okBg: '#0e3a33', info: '#5fdcf5', infoBg: '#0e3447', warn: '#f2c35a', warnBg: '#3d3010', bad: '#ff8b9d', badBg: '#471a24', neutralBg: '#1d2c4f' };

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export function badgeColors(theme: Theme, status: string): { bg: string; fg: string } {
  if (status === 'CHECKED_IN' || status === 'APPROVED') return { bg: theme.okBg, fg: theme.ok };
  if (status === 'BOOKED' || status === 'COMPLETED') return { bg: theme.infoBg, fg: theme.info };
  if (status === 'SUBMITTED') return { bg: theme.warnBg, fg: theme.warn };
  if (status === 'DENIED') return { bg: theme.badBg, fg: theme.bad };
  return { bg: theme.neutralBg, fg: theme.muted };
}
