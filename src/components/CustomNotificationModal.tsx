import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { X, Send, Bell } from 'lucide-react-native';
import { useExpense } from '../context/ExpenseContext';

interface CustomNotificationModalProps {
  visible: boolean;
  onClose: () => void;
  onBroadcast: (tag: string, title: string, message: string) => void;
  textColor?: string;
  bgColor?: string;
}

const PRESET_TAGS = ['NHẮC NỢ', 'PHÒNG TRỌ', 'ĂN UỐNG', 'KHẨN CẤP', 'CUỐI THÁNG'];

export const CustomNotificationModal: React.FC<CustomNotificationModalProps> = ({
  visible,
  onClose,
  onBroadcast,
  textColor,
  bgColor,
}) => {
  const { themeMode, currentTheme } = useExpense();
  const isLight = themeMode === 'light';
  const effectiveTextColor = textColor || currentTheme.text;

  const [selectedTag, setSelectedTag] = useState<string>('NHẮC NỢ');
  const [customTag, setCustomTag] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  const isWeb = Platform.OS === 'web';
  const webStyle: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(200%)',
        WebkitBackdropFilter: 'blur(36px) saturate(200%)',
      }
    : {};

  const handleSend = () => {
    const finalTag = customTag.trim() ? customTag.trim().toUpperCase() : selectedTag;
    const finalTitle = title.trim() || 'Thông báo từ Thái';
    const finalMsg = message.trim();

    if (!finalMsg) {
      alert('Vui lòng nhập nội dung thông báo!');
      return;
    }

    onBroadcast(finalTag, finalTitle, finalMsg);
    setMessage('');
    setTitle('');
    setCustomTag('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, webStyle, { backgroundColor: isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(0, 0, 0, 0.85)' }]}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isLight
                ? 'rgba(255, 255, 255, 0.96)'
                : 'rgba(14, 16, 24, 0.96)',
              borderColor: currentTheme.cardBorder,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: isLight ? '#CBD5E1' : '#27272A' }]} />

          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={[styles.bellBead, { backgroundColor: currentTheme.buttonBg }]}>
                <Bell size={13} color={currentTheme.buttonText} />
              </View>
              <Text style={[styles.title, { color: effectiveTextColor }]} numberOfLines={1}>
                THÔNG BÁO TÙY CHỈNH
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: currentTheme.inputBg }]}
              activeOpacity={0.7}
            >
              <X size={15} color={currentTheme.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
            {/* Tag Selection */}
            <Text style={[styles.sectionLabel, { color: currentTheme.textMuted }]}>CHỌN TAG NHANH HOẶC TỰ NHẬP</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tagScroll}
            >
              {PRESET_TAGS.map((t) => {
                const isSelected = selectedTag === t && !customTag;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.tagPill,
                      {
                        backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
                        borderColor: currentTheme.cardBorder,
                      },
                      isSelected && {
                        backgroundColor: currentTheme.buttonBg,
                        borderColor: currentTheme.buttonBg,
                      },
                    ]}
                    onPress={() => {
                      setSelectedTag(t);
                      setCustomTag('');
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.tagPillText,
                        { color: currentTheme.textMuted },
                        isSelected && { color: currentTheme.buttonText, fontWeight: '700' },
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TextInput
              style={[
                styles.input,
                {
                  color: effectiveTextColor,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                },
              ]}
              placeholder="Hoặc tự gõ tag riêng (VD: LẨU BÒ, TIỀN PHÒNG...)"
              placeholderTextColor={currentTheme.textMuted}
              value={customTag}
              onChangeText={setCustomTag}
              maxLength={20}
            />

            {/* Title & Message */}
            <Text style={[styles.sectionLabel, { marginTop: 14, color: currentTheme.textMuted }]}>TIÊU ĐỀ THÔNG BÁO</Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: effectiveTextColor,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                },
              ]}
              placeholder="VD: Hạn nộp tiền phòng tháng này"
              placeholderTextColor={currentTheme.textMuted}
              value={title}
              onChangeText={setTitle}
              maxLength={50}
            />

            <Text style={[styles.sectionLabel, { marginTop: 14, color: currentTheme.textMuted }]}>NỘI DUNG CHI TIẾT</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  color: effectiveTextColor,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                },
              ]}
              placeholder="Nhập nội dung cần nhắn cho các thành viên trong nhóm..."
              placeholderTextColor={currentTheme.textMuted}
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={3}
              maxLength={150}
            />

            <TouchableOpacity
              style={[styles.sendBtn, { backgroundColor: currentTheme.buttonBg }]}
              onPress={handleSend}
              activeOpacity={0.85}
            >
              <Send size={15} color={currentTheme.buttonText} style={{ marginRight: 6 }} />
              <Text style={[styles.sendBtnText, { color: currentTheme.buttonText }]}>PHÁT THÔNG BÁO NGAY</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#27272A',
    alignSelf: 'center',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  bellBead: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  title: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 9999,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  tagScroll: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
    paddingVertical: 2,
  },
  tagPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
  },
  tagPillActive: {},
  tagPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  tagPillTextActive: {},
  input: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  sendBtn: {
    flexDirection: 'row',
    borderRadius: 9999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  sendBtnText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
