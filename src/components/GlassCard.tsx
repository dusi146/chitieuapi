import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  gradientColors?: readonly [string, string, ...string[]];
  borderColor?: string;
  onPress?: () => void;
  activeOpacity?: number;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  gradientColors = ['rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.02)'],
  borderColor = 'rgba(255, 255, 255, 0.08)',
  onPress,
  activeOpacity = 0.85,
}) => {
  const isWeb = Platform.OS === 'web';

  const webGlassStyle: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(200%)',
        WebkitBackdropFilter: 'blur(36px) saturate(200%)',
        boxShadow: '0 16px 40px -10px rgba(0, 0, 0, 0.4), inset 0 1px 1.5px rgba(255, 255, 255, 0.15)',
      }
    : {};

  const content = (
    <View
      style={[
        styles.container,
        webGlassStyle,
        { borderColor },
        style,
      ]}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.specularBorder} />
        {children}
      </LinearGradient>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={activeOpacity} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    borderRadius: THEME.borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  gradient: {
    padding: 20,
    borderRadius: THEME.borderRadius.xl,
    position: 'relative',
  },
  specularBorder: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
});
