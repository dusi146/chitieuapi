import React from 'react';
import { View, Text, Image, ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { isAvatarUrl, getAvatarInitial } from '../utils/format';

import { useExpense } from '../context/ExpenseContext';

import { Crown } from 'lucide-react-native';

interface UserAvatarProps {
  avatar?: string;
  name?: string;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  isHost?: boolean;
  style?: ViewStyle;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatar,
  name,
  size = 40,
  backgroundColor,
  textColor,
  isHost = false,
  style,
}) => {
  let isLight = false;
  try {
    const expense = useExpense();
    if (expense?.themeMode === 'light') {
      isLight = true;
    }
  } catch (e) {
    // If rendered outside ExpenseProvider, fallback to dark
  }

  const effectiveBg = backgroundColor || (isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.1)');
  const effectiveText = textColor || (isLight ? '#0F172A' : '#FFFFFF');

  const isImage = isAvatarUrl(avatar);
  const initial = getAvatarInitial(avatar, name);

  const crownSize = Math.max(10, Math.round(size * 0.36));

  const content = isImage ? (
    <Image
      source={{ uri: avatar }}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#1E293B',
        },
        style as ImageStyle,
      ]}
      resizeMode="cover"
    />
  ) : (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: effectiveBg,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text
        style={{
          color: effectiveText,
          fontSize: Math.round(size * 0.42),
          fontWeight: '900',
        }}
        numberOfLines={1}
      >
        {initial}
      </Text>
    </View>
  );

  if (!isHost) {
    return content;
  }

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      {content}
      <View
        style={{
          position: 'absolute',
          top: -3,
          right: -3,
          backgroundColor: '#B45309',
          borderRadius: 9999,
          padding: 2,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
        }}
      >
        <Crown size={crownSize} color="#FDE047" fill="#FDE047" />
      </View>
    </View>
  );
};
