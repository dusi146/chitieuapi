import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Platform } from 'react-native';
import { Bell, X } from 'lucide-react-native';
import { AppNotification } from '../types';

interface NotificationBannerProps {
  notification: AppNotification | null;
  onDismiss: () => void;
  textColor?: string;
  bgColor?: string;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  notification,
  onDismiss,
  textColor = '#FFFFFF',
  bgColor = '#18181B',
}) => {
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (notification) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 6,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        handleClose();
      }, 4500);

      return () => clearTimeout(timer);
    } else {
      translateY.setValue(-80);
      opacity.setValue(0);
    }
  }, [notification]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -80,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss();
    });
  };

  if (!notification) return null;

  const isWeb = Platform.OS === 'web';
  const webStyle: any = isWeb
    ? { backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }
    : {};

  return (
    <Animated.View
      style={[
        styles.container,
        webStyle,
        {
          transform: [{ translateY }],
          opacity,
          backgroundColor: bgColor,
        },
      ]}
    >
      <View style={styles.contentRow}>
        <View style={styles.tagBadge}>
          <Text style={styles.tagText}>{notification.tag}</Text>
        </View>

        <View style={styles.textColumn}>
          <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
            {notification.senderName}: {notification.title}
          </Text>
          <Text style={styles.message} numberOfLines={2}>
            {notification.message}
          </Text>
        </View>

        <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
          <X size={14} color="#71717A" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    borderRadius: 9999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    zIndex: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
    maxWidth: 380,
    alignSelf: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    marginRight: 10,
  },
  tagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 0.8,
  },
  textColumn: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
  },
  message: {
    fontSize: 11,
    color: '#A1A1AA',
    marginTop: 1,
  },
  closeBtn: {
    padding: 4,
  },
});
