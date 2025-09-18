/**
 * Modern Design System Colors - 2024 Trends
 * Glassmorphism, Neumorphism, and Vibrant Gradients
 */

export const colors = {
  // Primary Brand Colors - Modern Vibrant Palette
  primary: '#6366F1', // Indigo - Modern, trustworthy
  primaryDark: '#4338CA',
  primaryLight: '#818CF8',
  accent: '#F59E0B', // Amber accent for energy
  
  // Gradient Colors - 2024 Trend
  gradients: {
    primary: ['#6366F1', '#8B5CF6', '#EC4899'], // Indigo to Pink
    secondary: ['#F59E0B', '#EF4444'], // Amber to Red
    success: ['#10B981', '#059669'], // Emerald gradient
    cool: ['#06B6D4', '#3B82F6'], // Cyan to Blue
    warm: ['#F97316', '#EF4444'], // Orange to Red
    purple: ['#8B5CF6', '#EC4899'], // Purple to Pink
    mint: ['#34D399', '#06B6D4'], // Mint to Cyan
  },
  
  // Semantic Colors - Enhanced Visibility
  success: '#10B981', // Modern emerald
  warning: '#F59E0B', // Vibrant amber
  error: '#EF4444', // Strong red
  info: '#3B82F6', // Bright blue
  
  // Neutral Colors - Extended Scale
  white: '#FFFFFF',
  black: '#000000',
  gray: {
    25: '#FEFEFE',
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    850: '#172033', // Custom dark shade
    900: '#0F172A',
    950: '#020617',
  },
  
  // Background Colors - Dark Mode Focus
  light: {
    background: '#FFFFFF',
    surface: '#F8FAFC',
    card: '#FFFFFF',
    border: '#E2E8F0',
  },
  
  dark: {
    background: '#0F172A',
    surface: '#1E293B',
    card: '#334155',
    border: '#475569',
  },
  
  // Glassmorphism Colors
  glass: {
    light: 'rgba(255, 255, 255, 0.25)',
    medium: 'rgba(255, 255, 255, 0.18)',
    dark: 'rgba(0, 0, 0, 0.25)',
    blur: 'rgba(255, 255, 255, 0.1)',
  },
  
  // Modern Text Colors
  text: {
    primary: '#0F172A',
    secondary: '#475569',
    tertiary: '#94A3B8',
    inverse: '#F8FAFC',
    accent: '#6366F1',
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
  },
  
  // Enhanced Status Colors
  status: {
    online: '#10B981',
    offline: '#6B7280',
    busy: '#EF4444',
    away: '#F59E0B',
    recording: '#DC2626',
    streaming: '#8B5CF6',
  },
  
  // Difficulty Colors - Modern Palette
  difficulty: {
    beginner: '#10B981', // Friendly green
    intermediate: '#F59E0B', // Energetic orange
    advanced: '#EF4444', // Bold red
    expert: '#8B5CF6', // Premium purple
  },
  
  // Workout Category Colors
  categories: {
    strength: '#EF4444',
    cardio: '#F59E0B',
    yoga: '#10B981',
    hiit: '#8B5CF6',
    stretching: '#06B6D4',
    core: '#EC4899',
  },
  
  // Shadow Colors for Depth
  shadows: {
    light: 'rgba(0, 0, 0, 0.05)',
    medium: 'rgba(0, 0, 0, 0.1)',
    strong: 'rgba(0, 0, 0, 0.15)',
    colored: 'rgba(99, 102, 241, 0.2)', // Primary shadow
  },
  
  // Overlay Colors
  overlay: {
    light: 'rgba(248, 250, 252, 0.8)',
    medium: 'rgba(15, 23, 42, 0.6)',
    strong: 'rgba(15, 23, 42, 0.8)',
    glass: 'rgba(255, 255, 255, 0.1)',
  },
} as const;

export type ColorKey = keyof typeof colors;