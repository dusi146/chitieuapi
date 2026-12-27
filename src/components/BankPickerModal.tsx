import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
} from 'react-native';
import { X, Search, Check } from 'lucide-react-native';
import { VIETNAM_BANKS, BankItem } from '../constants/banks';
import { useExpense } from '../context/ExpenseContext';

interface BankPickerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedBankCode: string;
  onSelectBank: (bank: BankItem) => void;
  textColor?: string;
  bgColor?: string;
}

export const BankPickerModal: React.FC<BankPickerModalProps> = ({
  visible,
  onClose,
  selectedBankCode,
  onSelectBank,
  textColor,
  bgColor,
}) => {
  const { themeMode, currentTheme } = useExpense();
  const isLight = themeMode === 'light';
  const effectiveTextColor = textColor || currentTheme.text;
  const effectiveBgColor = isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(14, 16, 24, 0.96)';

  const [search, setSearch] = useState('');

  const filteredBanks = VIETNAM_BANKS.filter((b) => {
    const q = search.toLowerCase();
    return (
      b.code.toLowerCase().includes(q) ||
      b.name.toLowerCase().includes(q) ||
      b.shortName.toLowerCase().includes(q)
    );
  });

  const isWeb = Platform.OS === 'web';
  const webStyle: any = isWeb
    ? { backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }
    : {};

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, webStyle, { backgroundColor: isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(0, 0, 0, 0.85)' }]}>
        <View style={[styles.sheet, { backgroundColor: effectiveBgColor, borderColor: currentTheme.cardBorder }]}>
          <View style={[styles.handle, { backgroundColor: isLight ? '#CBD5E1' : '#27272A' }]} />

          <View style={styles.header}>
            <Text style={[styles.title, { color: effectiveTextColor }]}>CHỌN NGÂN HÀNG VIETQR</Text>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: currentTheme.inputBg }]}>
              <X size={16} color={currentTheme.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={[styles.searchWrapper, { backgroundColor: currentTheme.inputBg, borderColor: currentTheme.cardBorder }]}>
            <Search size={16} color={currentTheme.textMuted} style={{ marginRight: 8 }} />
            <TextInput
              style={[styles.searchInput, { color: effectiveTextColor }]}
              placeholder="Tìm ngân hàng (MB, VCB, ACB...)"
              placeholderTextColor={currentTheme.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* Bank List */}
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {filteredBanks.map((bank) => {
              const isSelected = selectedBankCode === bank.code;
              return (
                <TouchableOpacity
                  key={bank.id}
                  style={[
                    styles.bankItem,
                    {
                      backgroundColor: isSelected
                        ? currentTheme.buttonBg
                        : isLight
                        ? 'rgba(0, 0, 0, 0.03)'
                        : 'rgba(255, 255, 255, 0.02)',
                      borderColor: isSelected ? currentTheme.buttonBg : currentTheme.cardBorder,
                    },
                  ]}
                  onPress={() => {
                    onSelectBank(bank);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.bankInfo}>
                    <Text
                      style={[
                        styles.bankCode,
                        { color: isSelected ? currentTheme.buttonText : effectiveTextColor },
                      ]}
                    >
                      {bank.code}
                    </Text>
                    <Text
                      style={[
                        styles.bankName,
                        {
                          color: isSelected
                            ? isLight
                              ? 'rgba(255, 255, 255, 0.85)'
                              : 'rgba(0, 0, 0, 0.7)'
                            : currentTheme.textMuted,
                        },
                      ]}
                    >
                      {bank.shortName} • {bank.name}
                    </Text>
                  </View>

                  {isSelected && (
                    <View style={[styles.checkCircle, { backgroundColor: currentTheme.buttonText }]}>
                      <Check size={14} color={currentTheme.buttonBg} strokeWidth={3} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 30 }} />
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
    maxHeight: '80%',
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
  title: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 9999,
    backgroundColor: '#18181B',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  list: {
    paddingBottom: 20,
  },
  bankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 8,
  },
  bankItemActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  bankInfo: {
    flex: 1,
  },
  bankCode: {
    fontSize: 13,
    fontWeight: '800',
  },
  bankName: {
    fontSize: 11,
    color: '#71717A',
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});
