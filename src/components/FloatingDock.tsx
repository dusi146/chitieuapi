import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
  LayoutChangeEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LayoutDashboard, ReceiptText, Plus, PieChart, Settings } from 'lucide-react-native';
import { ActiveTab, ThemeMode } from '../types';

interface FloatingDockProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  isAddOpen: boolean;
  onToggleAdd: () => void;
  themeMode: ThemeMode;
}

const TAB_SLOTS: { [key in ActiveTab]: number } = {
  dashboard: 0,
  ledger: 1,
  analytics: 3,
  vault: 4,
};

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onTabChange,
  isAddOpen,
  onToggleAdd,
  themeMode,
}) => {
  const isWeb = Platform.OS === 'web';

  const [dockWidth, setDockWidth] = useState<number>(360);

  // 5 slots: 0 (Dashboard), 1 (Ledger), 2 (Center +), 3 (Analytics), 4 (Vault)
  const slotWidth = Math.max(50, (dockWidth - 16) / 5);
  const circleSize = 48;

  const currentSlot = isAddOpen ? 2 : (TAB_SLOTS[activeTab] ?? 0);
  const targetWidth = isAddOpen ? circleSize : slotWidth;
  const targetX = isAddOpen
    ? 8 + 2 * slotWidth + (slotWidth - circleSize) / 2
    : 8 + currentSlot * slotWidth;

  // Animated values
  const translateX = useRef(new Animated.Value(targetX)).current;
  const indicatorWidth = useRef(new Animated.Value(targetWidth)).current;
  const morphScaleX = useRef(new Animated.Value(1)).current;
  const morphScaleY = useRef(new Animated.Value(1)).current;
  const plusRotation = useRef(new Animated.Value(isAddOpen ? 1 : 0)).current;

  // Animate tab slide, width morphing & liquid gooey stretch
  useEffect(() => {
    Animated.parallel([
      // Smooth spring to exact target slot position
      Animated.spring(translateX, {
        toValue: targetX,
        tension: 90,
        friction: 8,
        useNativeDriver: false,
      }),
      // Morph width between capsule pill (slotWidth) and circle (circleSize)
      Animated.spring(indicatorWidth, {
        toValue: targetWidth,
        tension: 100,
        friction: 8,
        useNativeDriver: false,
      }),
      // Gooey horizontal stretch
      Animated.sequence([
        Animated.timing(morphScaleX, {
          toValue: isAddOpen ? 0.88 : 1.3,
          duration: 110,
          useNativeDriver: false,
        }),
        Animated.spring(morphScaleX, {
          toValue: 1,
          tension: 140,
          friction: 7,
          useNativeDriver: false,
        }),
      ]),
      // Gooey vertical squish
      Animated.sequence([
        Animated.timing(morphScaleY, {
          toValue: isAddOpen ? 1.15 : 0.85,
          duration: 110,
          useNativeDriver: false,
        }),
        Animated.spring(morphScaleY, {
          toValue: 1,
          tension: 140,
          friction: 7,
          useNativeDriver: false,
        }),
      ]),
    ]).start();
  }, [activeTab, isAddOpen, targetX, targetWidth]);

  // Animate (+) to (X) rotation morph
  useEffect(() => {
    Animated.spring(plusRotation, {
      toValue: isAddOpen ? 1 : 0,
      tension: 100,
      friction: 8,
      useNativeDriver: true,
    }).start();
  }, [isAddOpen]);

  const handleDockLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - dockWidth) > 2) {
      setDockWidth(w);
    }
  };

  // Interpolate rotation: 0 -> 0deg, 1 -> 45deg
  const spinInterpolation = plusRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  const buttonScale = plusRotation.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  // Dynamic Theme Styling
  const isDark = themeMode === 'dark';
  const isLight = themeMode === 'light';

  const dockContainerBg = isLight
    ? 'rgba(255, 255, 255, 0.88)'
    : isDark
    ? 'rgba(10, 12, 18, 0.75)'
    : 'rgba(18, 24, 36, 0.78)';

  const dockBorder = isLight
    ? 'rgba(226, 232, 240, 0.95)'
    : isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(148, 163, 184, 0.18)';

  const activeTextColor = isLight ? '#0F172A' : '#FFFFFF';
  const inactiveTextColor = isLight ? '#64748B' : '#52525B';

  const centerBtnBg = isAddOpen
    ? 'transparent'
    : isLight
    ? '#0F172A'
    : '#FFFFFF';

  const centerIconColor = isAddOpen
    ? isLight
      ? '#0F172A'
      : '#FFFFFF'
    : isLight
    ? '#FFFFFF'
    : '#000000';

  const chromaticColors: readonly [string, string, ...string[]] = isLight
    ? [
        'rgba(255, 255, 255, 0.55)',
        'rgba(56, 189, 248, 0.28)',
        'rgba(244, 63, 94, 0.22)',
        'rgba(255, 255, 255, 0.45)',
      ]
    : [
        'rgba(255, 255, 255, 0.25)',
        'rgba(56, 189, 248, 0.22)',
        'rgba(244, 63, 94, 0.18)',
        'rgba(255, 255, 255, 0.20)',
      ];

  const webGlassBackdrop: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(210%)',
        WebkitBackdropFilter: 'blur(36px) saturate(210%)',
        boxShadow: isLight
          ? '0 16px 40px -10px rgba(0, 0, 0, 0.08), inset 0 1px 1.5px rgba(255, 255, 255, 0.95)'
          : '0 24px 60px -12px rgba(0, 0, 0, 0.75), inset 0 1px 1.5px rgba(255, 255, 255, 0.2)',
      }
    : {};

  const webChromaticPill: any = isWeb
    ? {
        backdropFilter: 'blur(32px) saturate(240%)',
        WebkitBackdropFilter: 'blur(32px) saturate(240%)',
        boxShadow: isLight
          ? 'inset 0 0 12px rgba(255, 255, 255, 0.9), 0 0 16px rgba(56, 189, 248, 0.35), 0 0 28px rgba(244, 63, 94, 0.2)'
          : 'inset 0 0 14px rgba(255, 255, 255, 0.55), 0 0 20px rgba(56, 189, 248, 0.45), 0 0 36px rgba(244, 63, 94, 0.3)',
      }
    : {};

  return (
    <View style={styles.dockWrapper}>
      <View
        style={[
          styles.dockContainer,
          webGlassBackdrop,
          { backgroundColor: dockContainerBg, borderColor: dockBorder },
        ]}
        onLayout={handleDockLayout}
      >
        {/* Liquid / Gooey Morphing & Chromatic Glass Pill Indicator */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.liquidDropletPill,
            webChromaticPill,
            {
              left: 0,
              width: indicatorWidth,
              transform: [
                { translateX },
                { scaleX: morphScaleX },
                { scaleY: morphScaleY },
              ],
              borderColor: isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.35)',
              backgroundColor: isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.1)',
            },
          ]}
        >
          <LinearGradient
            colors={chromaticColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.chromaticGradient}
          />
        </Animated.View>

        {/* Tab 0: Dashboard */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('dashboard')}
          activeOpacity={0.7}
        >
          <LayoutDashboard
            size={19}
            color={activeTab === 'dashboard' ? activeTextColor : inactiveTextColor}
            strokeWidth={activeTab === 'dashboard' ? 2.3 : 1.8}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'dashboard' ? activeTextColor : inactiveTextColor },
              activeTab === 'dashboard' && styles.tabLabelActive,
            ]}
          >
            Cán cân
          </Text>
        </TouchableOpacity>

        {/* Tab 1: Ledger */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('ledger')}
          activeOpacity={0.7}
        >
          <ReceiptText
            size={19}
            color={activeTab === 'ledger' ? activeTextColor : inactiveTextColor}
            strokeWidth={activeTab === 'ledger' ? 2.3 : 1.8}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'ledger' ? activeTextColor : inactiveTextColor },
              activeTab === 'ledger' && styles.tabLabelActive,
            ]}
          >
            Sổ chi
          </Text>
        </TouchableOpacity>

        {/* Center Bead (+) with Morphing Animation into (X) */}
        <View style={styles.centerBeadWrapper}>
          <TouchableOpacity
            style={styles.centerBeadTouch}
            onPress={onToggleAdd}
            activeOpacity={0.85}
          >
            <Animated.View
              style={[
                styles.centerBead,
                {
                  backgroundColor: centerBtnBg,
                  transform: [{ rotate: spinInterpolation }, { scale: buttonScale }],
                  shadowOpacity: isAddOpen ? 0 : isLight ? 0.12 : 0.35,
                  elevation: isAddOpen ? 0 : 8,
                },
              ]}
            >
              <Plus size={24} color={centerIconColor} strokeWidth={2.8} />
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Tab 3: Analytics */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('analytics')}
          activeOpacity={0.7}
        >
          <PieChart
            size={19}
            color={activeTab === 'analytics' ? activeTextColor : inactiveTextColor}
            strokeWidth={activeTab === 'analytics' ? 2.3 : 1.8}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'analytics' ? activeTextColor : inactiveTextColor },
              activeTab === 'analytics' && styles.tabLabelActive,
            ]}
          >
            Phân tích
          </Text>
        </TouchableOpacity>

        {/* Tab 4: Settings */}
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => onTabChange('vault')}
          activeOpacity={0.7}
        >
          <Settings
            size={19}
            color={activeTab === 'vault' ? activeTextColor : inactiveTextColor}
            strokeWidth={activeTab === 'vault' ? 2.3 : 1.8}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'vault' ? activeTextColor : inactiveTextColor },
              activeTab === 'vault' && styles.tabLabelActive,
            ]}
          >
            Cài đặt
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 99,
  },
  dockContainer: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 7,
    paddingHorizontal: 8,
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 12,
  },
  liquidDropletPill: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    borderRadius: 9999,
    borderWidth: 1,
    overflow: 'hidden',
  },
  chromaticGradient: {
    flex: 1,
    borderRadius: 9999,
    position: 'relative',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    zIndex: 2,
  },
  tabLabel: {
    fontSize: 9,
    marginTop: 3,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  tabLabelActive: {
    fontWeight: '800',
  },
  centerBeadWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  centerBeadTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBead: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
});
