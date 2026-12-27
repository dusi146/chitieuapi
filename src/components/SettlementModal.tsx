import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
  ScrollView,
} from 'react-native';
import { X, ArrowRight, Check, QrCode } from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useExpense } from '../context/ExpenseContext';
import { formatVND, generateVietQRUrl } from '../utils/format';

interface SettlementModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SettlementModal: React.FC<SettlementModalProps> = ({ visible, onClose }) => {
  const { debt, users, settleCycle, debtTransfers, currentGroup, currentTheme, themeMode } = useExpense();
  const isLight = themeMode === 'light';
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);
  const [selectedTransferIndex, setSelectedTransferIndex] = useState<number>(0);

  const isMultiMember = (currentGroup?.memberUids?.length || 2) > 2;
  const isWeb = Platform.OS === 'web';

  // For multi-member, use debtTransfers. For 2-person, fallback to legacy debt if debtTransfers empty
  const activeTransfers = debtTransfers && debtTransfers.length > 0
    ? debtTransfers
    : (!debt.isBalanced && debt.amount > 0)
      ? [{ fromUid: debt.debtorId, toUid: debt.creditorId, amount: debt.amount }]
      : [];

  const safeIndex = Math.min(selectedTransferIndex, Math.max(0, activeTransfers.length - 1));
  const currentTransfer = activeTransfers[safeIndex];

  const debtor = currentTransfer
    ? (users[currentTransfer.fromUid] || { name: currentTransfer.fromUid, avatar: '?', bankName: 'MB Bank', bankAccount: '0000000000' })
    : { name: 'Thành viên', avatar: '?', bankName: 'MB Bank', bankAccount: '0000000000' };

  const creditor = currentTransfer
    ? (users[currentTransfer.toUid] || { name: currentTransfer.toUid, avatar: '?', bankName: 'MB Bank', bankAccount: '0000000000' })
    : { name: 'Chủ nợ', avatar: '?', bankName: 'MB Bank', bankAccount: '0000000000' };

  const transferAmount = currentTransfer?.amount || 0;

  const qrUrl = generateVietQRUrl(
    creditor.bankName || 'MB Bank',
    creditor.bankAccount || '0000000000',
    transferAmount,
    `Chi tieu ${debtor.name} tra ${creditor.name}`,
    creditor.name
  );

  const webOverlayStyle: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(200%)',
        WebkitBackdropFilter: 'blur(36px) saturate(200%)',
      }
    : {};

  const webCardStyle: any = isWeb
    ? {
        backdropFilter: 'blur(45px) saturate(220%)',
        WebkitBackdropFilter: 'blur(45px) saturate(220%)',
        boxShadow:
          isLight
            ? '0 24px 60px -10px rgba(0, 0, 0, 0.16), inset 0 1px 1.5px rgba(255, 255, 255, 0.95)'
            : '0 28px 70px -15px rgba(0, 0, 0, 0.85), inset 0 1px 1.5px rgba(255, 255, 255, 0.18)',
      }
    : {};

  const handleConfirmSettlement = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && isEnrolled) {
        const auth = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Xác thực vân tay / Face ID để tất toán chu kỳ',
          fallbackLabel: 'Hủy',
        });
        if (!auth.success) {
          return;
        }
      }

      setIsProcessing(true);
      await settleCycle();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const isAllBalanced = activeTransfers.length === 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, webOverlayStyle, { backgroundColor: isLight ? 'rgba(15, 23, 42, 0.35)' : 'rgba(0, 0, 0, 0.75)' }]}>
        <View
          style={[
            styles.modalCard,
            webCardStyle,
            {
              backgroundColor:
                isLight
                  ? 'rgba(255, 255, 255, 0.96)'
                  : 'rgba(14, 16, 24, 0.88)',
              borderColor: currentTheme.cardBorder,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <QrCode size={15} color={currentTheme.text} style={{ marginRight: 6 }} />
              <Text style={[styles.headerTitle, { color: currentTheme.text }]}>
                {isMultiMember ? 'TẤT TOÁN NHÓM (VIETQR)' : 'TẤT TOÁN VIETQR'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: currentTheme.inputBg }]}
            >
              <X size={15} color={currentTheme.textMuted} />
            </TouchableOpacity>
          </View>

          {isAllBalanced ? (
            <View style={styles.balancedContent}>
              <View style={[styles.checkCircle, { backgroundColor: currentTheme.buttonBg }]}>
                <Check size={28} color={currentTheme.buttonText} strokeWidth={3} />
              </View>
              <Text style={[styles.balancedTitle, { color: currentTheme.text }]}>
                CÂN BẰNG HOÀN HẢO
              </Text>
              <Text style={[styles.balancedDesc, { color: currentTheme.textMuted }]}>
                Tất cả thành viên trong nhóm đã cân bằng chi phí.
              </Text>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: currentTheme.buttonBg }]}
                onPress={handleConfirmSettlement}
                disabled={isProcessing}
              >
                <Text style={[styles.btnText, { color: currentTheme.buttonText }]}>
                  LƯU VÀ KHÉP CHU KỲ
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 540 }}>
            <View style={styles.debtContent}>
              {/* Multi-Transfer Selector Tabs (when multiple transfers exist) */}
              {activeTransfers.length > 1 && (
                <View style={styles.transferTabsContainer}>
                  <Text style={[styles.transferTabsLabel, { color: currentTheme.textMuted }]}>
                    DANH SÁCH {activeTransfers.length} GIAO DỊCH QUY ĐỔI TỐI ƯU:
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.transferTabsScroll}
                  >
                    {activeTransfers.map((tr, idx) => {
                      const isSelected = idx === safeIndex;
                      const fromUser = users[tr.fromUid] || { name: tr.fromUid };
                      const toUser = users[tr.toUid] || { name: tr.toUid };
                      return (
                        <TouchableOpacity
                          key={`tr-${idx}`}
                          style={[
                            styles.transferTabItem,
                            {
                              backgroundColor: isSelected
                                ? currentTheme.buttonBg
                                : isLight
                                ? 'rgba(0, 0, 0, 0.04)'
                                : 'transparent',
                              borderColor: isSelected ? currentTheme.buttonBg : currentTheme.cardBorder,
                            },
                          ]}
                          onPress={() => {
                            setSelectedTransferIndex(idx);
                            setImageLoaded(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.transferTabText,
                              { color: currentTheme.textSub },
                              isSelected && { color: currentTheme.buttonText, fontWeight: '700' },
                            ]}
                          >
                            {fromUser.name} → {toUser.name} ({formatVND(tr.amount)})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Transfer Direction Pill */}
              <View
                style={[
                  styles.directionPill,
                  {
                    backgroundColor: currentTheme.inputBg,
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.payerTag, { color: currentTheme.textMuted }]}>
                  {debtor.name}
                </Text>
                <ArrowRight size={12} color={currentTheme.textMuted} style={{ marginHorizontal: 8 }} />
                <Text style={[styles.receiverTag, { color: currentTheme.text }]}>
                  {creditor.name}
                </Text>
              </View>

              <Text style={[styles.debtValueText, { color: currentTheme.text }]}>
                {formatVND(transferAmount)}
              </Text>

              {/* VietQR Card */}
              <View style={styles.qrCard}>
                {!imageLoaded && (
                  <View style={styles.qrLoading}>
                    <ActivityIndicator size="small" color="#000000" />
                  </View>
                )}
                <Image
                  source={{ uri: qrUrl }}
                  style={[styles.qrImage, !imageLoaded && { display: 'none' }]}
                  resizeMode="contain"
                  onLoad={() => setImageLoaded(true)}
                />
                <Text style={styles.bankDetail}>
                  {creditor.bankName || 'MB Bank'} • {creditor.bankAccount || '0000000000'}
                </Text>
                <Text style={styles.accountHolderText}>
                  CHỦ TK: {creditor.name.toUpperCase()}
                </Text>
              </View>

              {/* Confirm Button */}
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: currentTheme.buttonBg }]}
                onPress={handleConfirmSettlement}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {isProcessing ? (
                  <ActivityIndicator color={currentTheme.buttonText} />
                ) : (
                  <Text style={[styles.btnText, { color: currentTheme.buttonText }]}>
                    XÁC NHẬN ĐÃ TẤT TOÁN CHU KỲ
                  </Text>
                )}
              </TouchableOpacity>

              <Text style={[styles.noteText, { color: currentTheme.textMuted }]}>
                Chu kỳ và lịch sử chi tiêu sẽ được lưu trữ an toàn vào mục Cài đặt.
              </Text>
            </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 36,
    borderWidth: 1,
    padding: 22,
    elevation: 24,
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
  },
  headerTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 9999,
  },
  debtContent: {
    alignItems: 'center',
  },
  transferTabsContainer: {
    width: '100%',
    marginBottom: 12,
  },
  transferTabsLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
    textAlign: 'center',
  },
  transferTabsScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  transferTabItem: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 9999,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  transferTabText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  directionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 9999,
    borderWidth: 1,
    marginBottom: 6,
  },
  payerTag: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  receiverTag: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  debtValueText: {
    fontSize: 26,
    fontWeight: '900',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  qrCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 12,
    alignItems: 'center',
    marginBottom: 14,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
  },
  qrLoading: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrImage: {
    width: '100%',
    height: 180,
    borderRadius: 14,
  },
  bankDetail: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#09090B',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  accountHolderText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#71717A',
    marginTop: 2,
    letterSpacing: 0.8,
  },
  confirmBtn: {
    width: '100%',
    borderRadius: 9999,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontWeight: '800',
    fontSize: 11.5,
    letterSpacing: 1,
  },
  noteText: {
    fontSize: 9.5,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 14,
  },
  balancedContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  checkCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  balancedTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  balancedDesc: {
    fontSize: 11.5,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
  },
});

