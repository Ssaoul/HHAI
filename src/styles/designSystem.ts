/**
 * Modern Design System - 2024 Trends
 * Typography, Spacing, Shadows, and Design Tokens
 */

import { StyleSheet, Dimensions, Platform } from 'react-native';
import { colors } from './colors';

const { width, height } = Dimensions.get('window');

export const designSystem = {
  // Typography Scale - Modern & Readable
  typography: {
    // Display - For Hero sections
    display: {
      fontSize: 56,
      lineHeight: 64,
      fontWeight: '800' as const,
      letterSpacing: -0.5,
    },
    
    // Headlines
    h1: {
      fontSize: 36,
      lineHeight: 44,
      fontWeight: '700' as const,
      letterSpacing: -0.5,
    },
    h2: {
      fontSize: 30,
      lineHeight: 38,
      fontWeight: '700' as const,
      letterSpacing: -0.25,
    },
    h3: {
      fontSize: 24,
      lineHeight: 32,
      fontWeight: '600' as const,
      letterSpacing: 0,
    },
    h4: {
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600' as const,
      letterSpacing: 0,
    },
    h5: {
      fontSize: 18,
      lineHeight: 26,
      fontWeight: '600' as const,
      letterSpacing: 0,
    },
    h6: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '600' as const,
      letterSpacing: 0,
    },
    
    // Body Text
    bodyLarge: {
      fontSize: 18,
      lineHeight: 28,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },
    body: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },
    bodySmall: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },
    
    // Labels & UI Text
    label: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '500' as const,
      letterSpacing: 0.1,
    },
    labelSmall: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '500' as const,
      letterSpacing: 0.1,
    },
    
    // Special Typography
    button: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '600' as const,
      letterSpacing: 0.5,
    },
    caption: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '400' as const,
      letterSpacing: 0.4,
    },
    overline: {
      fontSize: 10,
      lineHeight: 16,
      fontWeight: '700' as const,
      letterSpacing: 1.5,
      textTransform: 'uppercase' as const,
    },
  },

  // Spacing System - 8pt Grid
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    '4xl': 40,
    '5xl': 48,
    '6xl': 64,
    '7xl': 80,
    '8xl': 96,
  },

  // Border Radius - Modern Rounded Corners
  radius: {
    none: 0,
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    '2xl': 20,
    '3xl': 24,
    full: 9999,
  },

  // Shadows - Layered Depth
  shadows: {
    none: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    sm: {
      shadowColor: colors.shadows.light,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: colors.shadows.medium,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 6,
      elevation: 4,
    },
    lg: {
      shadowColor: colors.shadows.strong,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 1,
      shadowRadius: 15,
      elevation: 8,
    },
    xl: {
      shadowColor: colors.shadows.strong,
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 1,
      shadowRadius: 25,
      elevation: 12,
    },
    colored: {
      shadowColor: colors.shadows.colored,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 1,
      shadowRadius: 16,
      elevation: 6,
    },
  },

  // Modern Component Styles
  components: {
    // Glassmorphism Card
    glassCard: {
      backgroundColor: colors.glass.medium,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.glass.light,
      backdropFilter: 'blur(20px)',
      ...Platform.select({
        ios: {
          shadowColor: colors.shadows.light,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
        },
        android: {
          elevation: 4,
        },
      }),
    },

    // Neumorphism Card
    neuCard: {
      backgroundColor: colors.light.surface,
      borderRadius: 20,
      ...Platform.select({
        ios: {
          shadowColor: colors.black,
          shadowOffset: { width: -5, height: -5 },
          shadowOpacity: 0.1,
          shadowRadius: 10,
        },
        android: {
          elevation: 6,
        },
      }),
    },

    // Modern Button
    modernButton: {
      borderRadius: 16,
      paddingHorizontal: 24,
      paddingVertical: 16,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      ...Platform.select({
        ios: {
          shadowColor: colors.shadows.colored,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        },
        android: {
          elevation: 4,
        },
      }),
    },

    // Floating Action Button
    fab: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      position: 'absolute' as const,
      bottom: 24,
      right: 24,
      ...Platform.select({
        ios: {
          shadowColor: colors.shadows.strong,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
        },
        android: {
          elevation: 8,
        },
      }),
    },
  },

  // Screen Dimensions
  screen: {
    width,
    height,
    isSmall: width < 375,
    isMedium: width >= 375 && width < 414,
    isLarge: width >= 414,
  },

  // Animation Durations
  animation: {
    fast: 200,
    normal: 300,
    slow: 500,
    verySlow: 800,
  },

  // Z-Index Scale
  zIndex: {
    hide: -1,
    base: 0,
    raised: 1,
    dropdown: 1000,
    sticky: 1020,
    banner: 1030,
    overlay: 1040,
    modal: 1050,
    popover: 1060,
    skipLink: 1070,
    toast: 1080,
    tooltip: 1090,
  },
} as const;

// Utility Functions
export const createGradientStyle = (colors: string[], direction = '45deg') => ({
  background: `linear-gradient(${direction}, ${colors.join(', ')})`,
});

export const createGlassmorphismStyle = (opacity = 0.25) => ({
  backgroundColor: `rgba(255, 255, 255, ${opacity})`,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: `rgba(255, 255, 255, ${opacity * 0.5})`,
  backdropFilter: 'blur(20px)',
});

export const createNeumorphismStyle = (isPressed = false) => ({
  backgroundColor: colors.light.surface,
  borderRadius: 20,
  ...Platform.select({
    ios: {
      shadowColor: isPressed ? colors.gray[400] : colors.black,
      shadowOffset: isPressed 
        ? { width: 2, height: 2 } 
        : { width: -5, height: -5 },
      shadowOpacity: 0.1,
      shadowRadius: isPressed ? 5 : 10,
    },
    android: {
      elevation: isPressed ? 2 : 6,
    },
  }),
});

// Common Styles
export const commonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  flexRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  safeArea: {
    paddingTop: Platform.OS === 'ios' ? 44 : 24,
  },
  
  screenPadding: {
    paddingHorizontal: designSystem.spacing.lg,
  },
  
  sectionPadding: {
    paddingVertical: designSystem.spacing.xl,
  },
  
  // Modern Card Style
  modernCard: {
    backgroundColor: colors.light.card,
    borderRadius: designSystem.radius.xl,
    padding: designSystem.spacing.lg,
    ...designSystem.shadows.md,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  
  // Glassmorphism Card
  glassCard: {
    ...designSystem.components.glassCard,
    padding: designSystem.spacing.lg,
  },
  
  // Gradient Background
  gradientBackground: {
    flex: 1,
  },
});