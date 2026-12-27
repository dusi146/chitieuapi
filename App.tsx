import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, StatusBar, Platform, useWindowDimensions, Animated } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint, LogOut } from 'lucide-react-native';
import { THEME } from './src/constants/theme';
import { ExpenseProvider, useExpense } from './src/context/ExpenseContext';
import { ActiveTab } from './src/types';
import { FloatingDock } from './src/components/FloatingDock';
import { LiquidNumpadModal } from './src/components/LiquidNumpadModal';
import { SettlementModal } from './src/components/SettlementModal';
import { NotificationBanner } from './src/components/NotificationBanner';
import { UserAvatar } from './src/components/UserAvatar';
import { LoginScreen } from './src/screens/LoginScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LedgerScreen } from './src/screens/LedgerScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { VaultScreen } from './src/screens/VaultScreen';
import { AppIntroSplash } from './src/components/AppIntroSplash';
import { TabTransitionLoader } from './src/components/TabTransitionLoader';

// Inject authentic Google Gemini typography (Google Sans Flex) & 120 FPS GPU compositing
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  if (!document.getElementById('font-google-sans-flex')) {
    const link = document.createElement('link');
    link.id = 'font-google-sans-flex';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@100..900&family=Google+Sans:wght@400;500;700&display=swap';
    document.head.appendChild(link);

    const style = document.createElement('style');
    style.id = 'font-google-sans-style';
    style.innerHTML = `
      * {
        font-family: 'Google Sans Flex', 'Google Sans', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }
      body, #root {
        transform: translateZ(0);
        backface-visibility: hidden;
      }
    `;
    document.head.appendChild(style);
  }
}

function MainApp() {
  const { currentUser, currentTheme, themeMode, activeNotification, dismissNotification, logout } =
    useExpense();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [isTabTransitioning, setIsTabTransitioning] = useState<boolean>(false);
  const [isAppUnlocked, setIsAppUnlocked] = useState<boolean>(Platform.OS === 'web');

  const triggerBiometricUnlock = async () => {
    if (Platform.OS === 'web') {
      setIsAppUnlocked(true);
      return;
    }
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (hasHardware && isEnrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Xác thực vân tay / Face ID để mở khóa ứng dụng',
          fallbackLabel: 'Hủy',
        });
        if (result.success) {
          setIsAppUnlocked(true);
        }
      } else {
        setIsAppUnlocked(true);
      }
    } catch {
      setIsAppUnlocked(true);
    }
  };

  useEffect(() => {
    if (currentUser && !isAppUnlocked) {
      const timer = setTimeout(() => {
        triggerBiometricUnlock();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentUser]);

  // Screen content animated values for 120 FPS buttery smooth reveal
  const screenContentOpacity = useRef(new Animated.Value(1)).current;
  const screenContentScale = useRef(new Animated.Value(1)).current;
  const tabTimerRef = useRef<any>(null);

  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 500;

  const handleTabChange = (tab: ActiveTab) => {
    if (tab === activeTab) return;
    if (isAddModalOpen) setIsAddModalOpen(false);

    // 1. Immediately wipe screen to blank/empty ("trống trơn")
    screenContentOpacity.setValue(0);
    screenContentScale.setValue(0.98);
    setIsTabTransitioning(true);

    if (tabTimerRef.current) clearTimeout(tabTimerRef.current);

    // Switch tab behind the blank screen
    setActiveTab(tab);

    // 2. Load for 1.5 seconds (1500ms) as requested
    tabTimerRef.current = setTimeout(() => {
      // Hide transition loader
      setIsTabTransitioning(false);

      // 3. Smoothly and gradually reveal the new screen ("từ từ hiện" at 120 FPS)
      Animated.parallel([
        Animated.timing(screenContentOpacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.spring(screenContentScale, {
          toValue: 1,
          tension: 70,
          friction: 9,
          useNativeDriver: true,
        }),
      ]).start();
    }, 1500);
  };

  const isLight = themeMode === 'light';
  const outerBg = isLight && isDesktopWeb ? '#E9EEF5' : currentTheme.bg;
  const desktopFrameStyle = isDesktopWeb
    ? [
        styles.phoneFrameDesktop,
        {
          borderColor: isLight ? '#CBD5E1' : '#27272A',
          shadowColor: isLight ? 'rgba(0, 0, 0, 0.12)' : '#000000',
        },
      ]
    : null;

  // If not logged in, show Login Screen
  if (!currentUser) {
    return (
      <View style={[styles.outerBackground, { backgroundColor: outerBg }]}>
        <View style={[styles.phoneFrame, desktopFrameStyle, { backgroundColor: currentTheme.bg }]}>
          <LoginScreen onLoginSuccess={() => setIsAppUnlocked(true)} />
          {showIntro && <AppIntroSplash onFinish={() => setShowIntro(false)} />}
        </View>
      </View>
    );
  }

  // If logged in but biometric locked on app launch
  if (currentUser && !isAppUnlocked) {
    return (
      <View style={[styles.outerBackground, { backgroundColor: outerBg }]}>
        <View
          style={[
            styles.phoneFrame,
            desktopFrameStyle,
            {
              backgroundColor: currentTheme.bg,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 28,
            },
          ]}
        >
          <UserAvatar
            avatar={currentUser.avatar}
            name={currentUser.name}
            size={72}
            isHost={currentUser.uid === 'pdt146'}
            backgroundColor={currentTheme.buttonBg}
            textColor={currentTheme.buttonText}
            style={{ marginBottom: 16 }}
          />
          <Text style={{ fontSize: 20, fontWeight: '800', color: currentTheme.text, marginBottom: 4 }}>
            {currentUser.name}
          </Text>
          <Text style={{ fontSize: 13, color: currentTheme.textMuted, marginBottom: 36, textAlign: 'center' }}>
            Ứng dụng yêu cầu xác thực vân tay để mở khóa
          </Text>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: currentTheme.buttonBg,
              paddingHorizontal: 24,
              paddingVertical: 14,
              borderRadius: 9999,
              marginBottom: 16,
              width: '100%',
              maxWidth: 280,
              justifyContent: 'center',
            }}
            onPress={triggerBiometricUnlock}
            activeOpacity={0.8}
          >
            <Fingerprint size={20} color={currentTheme.buttonText} style={{ marginRight: 8 }} />
            <Text style={{ fontSize: 13, fontWeight: '800', color: currentTheme.buttonText, letterSpacing: 0.5 }}>
              QUÉT VÂN TAY ĐỂ MỞ
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 10,
            }}
            onPress={async () => {
              await logout();
              setIsAppUnlocked(false);
            }}
            activeOpacity={0.7}
          >
            <LogOut size={15} color={currentTheme.textMuted} style={{ marginRight: 6 }} />
            <Text style={{ fontSize: 13, color: currentTheme.textMuted, fontWeight: '600' }}>
              Đổi tài khoản khác
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardScreen
            onOpenSettleModal={() => setIsSettleModalOpen(true)}
            onNavigateTab={handleTabChange}
          />
        );
      case 'ledger':
        return <LedgerScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'vault':
        return <VaultScreen />;
      default:
        return (
          <DashboardScreen
            onOpenSettleModal={() => setIsSettleModalOpen(true)}
            onNavigateTab={handleTabChange}
          />
        );
    }
  };

  return (
    <View style={[styles.outerBackground, { backgroundColor: outerBg }]}>
      <View style={[styles.phoneFrame, desktopFrameStyle, { backgroundColor: currentTheme.bg }]}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: currentTheme.bg }]}>
          <StatusBar
            barStyle={themeMode === 'light' ? 'dark-content' : 'light-content'}
            backgroundColor={currentTheme.bg}
          />

          {/* Minimalist Notch Indicator for desktop preview */}
          {isDesktopWeb && (
            <View style={styles.notchWrapper}>
              <View style={[styles.notchPill, { backgroundColor: currentTheme.cardBorder }]} />
            </View>
          )}

          {/* Dynamic Top Notification Banner */}
          <NotificationBanner
            notification={activeNotification}
            onDismiss={dismissNotification}
            textColor={currentTheme.text}
            bgColor={currentTheme.dockBg}
          />

          {/* Screen Body with 120 FPS GPU-accelerated gradual reveal */}
          <Animated.View
            style={[
              styles.screenWrapper,
              {
                opacity: screenContentOpacity,
                transform: [{ scale: screenContentScale }],
              },
            ]}
          >
            {renderActiveScreen()}
          </Animated.View>

          {/* Tab Transition Loader */}
          <TabTransitionLoader visible={isTabTransitioning} />

          {/* Floating Island Popup for Quick Add */}
          <LiquidNumpadModal
            visible={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
          />

          {/* Floating Bottom Dock with Gooey Morphing & (+) -> (X) Animation */}
          <FloatingDock
            activeTab={activeTab}
            onTabChange={handleTabChange}
            isAddOpen={isAddModalOpen}
            onToggleAdd={() => setIsAddModalOpen(!isAddModalOpen)}
            themeMode={themeMode}
          />

          {/* Settlement & Dynamic VietQR Modal */}
          <SettlementModal
            visible={isSettleModalOpen}
            onClose={() => setIsSettleModalOpen(false)}
          />

          {/* 3D Duvansi Perspective Wave Intro Splash Screen */}
          {showIntro && <AppIntroSplash onFinish={() => setShowIntro(false)} />}
        </SafeAreaView>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ExpenseProvider>
        <MainApp />
      </ExpenseProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  phoneFrameDesktop: {
    maxWidth: 420,
    height: '92%',
    maxHeight: 880,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: '#27272A',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.8,
    shadowRadius: 40,
    elevation: 20,
  },
  notchWrapper: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 10,
    zIndex: 999,
  },
  notchPill: {
    width: 90,
    height: 6,
    borderRadius: 3,
  },
  safeArea: {
    flex: 1,
  },
  screenWrapper: {
    flex: 1,
  },
});
