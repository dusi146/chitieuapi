import { CategoryItem, UserProfile, ThemeMode } from '../types';

export const AUTH_ACCOUNTS: { [uid: string]: { uid: string; password: string; name: string; avatar: string } } = {
  pdt146: { uid: 'pdt146', password: 'pdt2006@', name: 'Thái', avatar: 'T' },
  nhp2006: { uid: 'nhp2006', password: 'nhp2006@', name: 'Phúc', avatar: 'P' },
};

export const THEME_PALETTES = {
  dark: {
    bg: '#000000',
    card: 'rgba(255, 255, 255, 0.03)',
    cardBorder: 'rgba(255, 255, 255, 0.08)',
    text: '#FFFFFF',
    textSub: '#A1A1AA',
    textMuted: '#52525B',
    dockBg: 'rgba(10, 10, 10, 0.9)',
    buttonBg: '#FFFFFF',
    buttonText: '#000000',
    inputBg: 'rgba(255, 255, 255, 0.04)',
  },
  light: {
    bg: '#F6F8FC',
    card: 'rgba(255, 255, 255, 0.88)',
    cardBorder: 'rgba(226, 232, 240, 0.95)',
    text: '#0F172A',
    textSub: '#334155',
    textMuted: '#64748B',
    dockBg: 'rgba(255, 255, 255, 0.92)',
    buttonBg: '#0F172A',
    buttonText: '#FFFFFF',
    inputBg: 'rgba(241, 245, 249, 0.85)',
  },
  titanium: {
    bg: '#0F1319',
    card: 'rgba(30, 41, 59, 0.35)',
    cardBorder: 'rgba(148, 163, 184, 0.12)',
    text: '#F8FAFC',
    textSub: '#94A3B8',
    textMuted: '#64748B',
    dockBg: 'rgba(15, 23, 42, 0.92)',
    buttonBg: '#F8FAFC',
    buttonText: '#0F172A',
    inputBg: 'rgba(255, 255, 255, 0.05)',
  },
};

export const THEME = {
  colors: THEME_PALETTES.dark,
  borderRadius: {
    sm: 12,
    md: 18,
    lg: 26,
    xl: 34,
    full: 9999,
  },
};

export const DEFAULT_USERS: { [id: string]: UserProfile } = {
  pdt146: {
    id: 'pdt146',
    uid: 'pdt146',
    name: 'Thái',
    shortName: 'Thái',
    color: '#FFFFFF',
    bankName: 'MBBANK',
    bankAccount: '0987654321',
    avatar: 'T',
  },
  nhp2006: {
    id: 'nhp2006',
    uid: 'nhp2006',
    name: 'Phúc',
    shortName: 'Phúc',
    color: '#A1A1AA',
    bankName: 'VIETCOMBANK',
    bankAccount: '1234567890',
    avatar: 'P',
  },
};

export const CATEGORIES: CategoryItem[] = [
  { id: 'food', name: 'Ăn uống', icon: 'Utensils', color: '#FFFFFF' },
  { id: 'market', name: 'Siêu thị', icon: 'ShoppingCart', color: '#FFFFFF' },
  { id: 'rent', name: 'Nhà & Phòng', icon: 'Home', color: '#FFFFFF' },
  { id: 'bills', name: 'Điện & Net', icon: 'Zap', color: '#FFFFFF' },
  { id: 'party', name: 'Cafe', icon: 'Coffee', color: '#FFFFFF' },
  { id: 'travel', name: 'Di chuyển', icon: 'Car', color: '#FFFFFF' },
  { id: 'other', name: 'Khác', icon: 'Tag', color: '#FFFFFF' },
];
