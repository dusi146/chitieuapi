import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Image,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  Moon,
  Sun,
  Layers,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Bell,
  LogOut,
  Landmark,
  ShieldCheck,
  User,
  Camera,
  KeyRound,
  Fingerprint,
  Check,
  X,
  Lock,
  QrCode,
  Share2,
  Copy,
  UserMinus,
  Crown,
  Users,
  Image as ImageIcon,
  Smartphone,
  Cloud,
  CloudOff,
  Database,
  RefreshCw,
} from 'lucide-react-native';
import { useExpense } from '../context/ExpenseContext';
import { formatVND, formatDate, isAvatarUrl, getAvatarInitial } from '../utils/format';
import { registerForDeviceNotificationsAsync, sendDeviceNotification } from '../utils/notifications';
import { BankPickerModal } from '../components/BankPickerModal';
import { CustomNotificationModal } from '../components/CustomNotificationModal';
import { AvatarCropModal } from '../components/AvatarCropModal';
import { FirebaseConfigModal } from '../components/FirebaseConfigModal';
import { UserAvatar } from '../components/UserAvatar';
import { BankItem } from '../constants/banks';
import { ThemeMode, SettlementRecord } from '../types';

const AVATAR_PRESETS = [
  { id: 'dark_onyx', label: 'Onyx', value: '🌑', bg: '#18181B', color: '#FFFFFF' },
  { id: 'titanium', label: 'Titan', value: '🩶', bg: '#334155', color: '#FFFFFF' },
  { id: 'gold_vip', label: 'Gold', value: '👑', bg: '#EAB308', color: '#000000' },
  { id: 'diamond', label: 'Diamond', value: '💎', bg: '#06B6D4', color: '#000000' },
  { id: 'fire', label: 'Lửa', value: '🔥', bg: '#EF4444', color: '#FFFFFF' },
  { id: 'lightning', label: 'Sấm', value: '⚡', bg: '#F59E0B', color: '#000000' },
];

export const VaultScreen: React.FC = () => {
  const {
    settlements,
    currentUser,
    users,
    currentGroup,
    logout,
    updateUserProfile,
    changePassword,
    toggleBiometric,
    approveMember,
    rejectMember,
    kickMember,
    joinGroupByCode,
    themeMode,
    setThemeMode,
    currentTheme,
    broadcastNotification,
    isCloudConnected,
    firebaseConfig,
    syncLocalToCloud,
  } = useExpense();

  // Modals state
  const [bankPickerVisible, setBankPickerVisible] = useState(false);
  const [customNotifVisible, setCustomNotifVisible] = useState(false);
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [joinModalVisible, setJoinModalVisible] = useState(false);
  const [cropModalVisible, setCropModalVisible] = useState(false);
  const [firebaseModalVisible, setFirebaseModalVisible] = useState(false);
  const [rawPickedImageUri, setRawPickedImageUri] = useState<string | null>(null);

  // Profile customization state
  const [displayName, setDisplayName] = useState(currentUser?.name || '');
  const [isSavedName, setIsSavedName] = useState(false);

  // Custom avatar inputs
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(currentUser?.avatar || 'T');

  // Change password inputs
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  // Join group input
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinMsg, setJoinMsg] = useState('');
  const [isJoinSuccess, setIsJoinSuccess] = useState(false);
  const [isCopiedLink, setIsCopiedLink] = useState(false);

  // Bank account inputs
  const currentBankName = currentUser?.bankName || 'MBBANK';
  const [bankAccount, setBankAccount] = useState(currentUser?.bankAccount || '');
  const [isSavedBank, setIsSavedBank] = useState(false);

  // Biometric state
  const isBiometricEnabled = currentUser?.biometricEnabled !== false;

  const isHost = currentUser?.uid === currentGroup.hostUid;
  const isThai = currentUser?.uid === 'pdt146';
  const isLight = themeMode === 'light';

  // Synchronize state when currentUser updates
  useEffect(() => {
    if (currentUser?.name) {
      setDisplayName(currentUser.name);
    }
    if (currentUser?.bankAccount) {
      setBankAccount(currentUser.bankAccount);
    }
  }, [currentUser?.name, currentUser?.bankAccount]);

  // Settlement history state & helpers
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(settlements[0]?.id || null);
  const [copiedRecordId, setCopiedRecordId] = useState<string | null>(null);

  const handleCopySettlementSummary = (record: SettlementRecord) => {
    const cycleDateStr = formatDate(record.settledAt);
    let summaryText = `📋 TỔNG KẾT TẤT TOÁN: ${record.cycleName}\n🗓️ Ngày chốt: ${cycleDateStr}\n💰 Tổng chi tiêu: ${formatVND(record.totalSpent)} (${record.transactionCount} giao dịch)\n\n`;

    if (record.transfers && record.transfers.length > 0) {
      summaryText += `🔄 KHOẢN CHUYỂN BÙ:\n`;
      record.transfers.forEach((tr) => {
        const fromName = users[tr.fromUid]?.name || tr.fromUid;
        const toName = users[tr.toUid]?.name || tr.toUid;
        summaryText += `• ${fromName} ➜ ${toName}: ${formatVND(tr.amount)}\n`;
      });
      summaryText += `\n`;
    } else if (record.debtAmount && record.payerId && record.receiverId) {
      const fromName = users[record.payerId]?.name || record.payerId;
      const toName = users[record.receiverId]?.name || record.receiverId;
      summaryText += `🔄 KHOẢN CHUYỂN BÙ:\n• ${fromName} ➜ ${toName}: ${formatVND(record.debtAmount)}\n\n`;
    }

    if (record.membersSummary) {
      summaryText += `👥 CHI TIÊU TỪNG THÀNH VIÊN:\n`;
      Object.entries(record.membersSummary).forEach(([uid, stat]) => {
        const name = users[uid]?.name || uid;
        const netStr = stat.net > 0 ? `(+${formatVND(stat.net)})` : stat.net < 0 ? `(${formatVND(stat.net)})` : `(Cân)`;
        summaryText += `• ${name}: đã chi ${formatVND(stat.spent)} ${netStr}\n`;
      });
    }

    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(summaryText);
    } else {
      Alert.alert('Đã sao chép tóm tắt', summaryText);
    }

    setCopiedRecordId(record.id);
    setTimeout(() => {
      setCopiedRecordId(null);
    }, 2500);
  };

  const handleSaveName = async () => {
    if (!currentUser || !displayName.trim()) return;
    await updateUserProfile(currentUser.uid, {
      name: displayName.trim(),
      shortName: displayName.trim(),
    });
    setIsSavedName(true);
    setTimeout(() => setIsSavedName(false), 2000);
  };

  const handleApplyAvatar = async (val: string) => {
    if (!currentUser) return;
    await updateUserProfile(currentUser.uid, { avatar: val });
    setAvatarModalVisible(false);
  };

  // Pick image from device gallery and open custom AvatarCropModal
  const handlePickFromGallery = async () => {
    try {
      setAvatarModalVisible(false);
      // Wait for modal dismiss transition to complete on Android
      await new Promise((resolve) => setTimeout(resolve, 250));

      // Attempt permission request without blocking PhotoPicker on Android 13+
      try {
        const perm = await ImagePicker.getMediaLibraryPermissionsAsync();
        if (!perm.granted && perm.canAskAgain) {
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        }
      } catch {}

      // Launch library picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]?.uri) {
        setRawPickedImageUri(result.assets[0].uri);
        setCropModalVisible(true);
      }
    } catch (err: any) {
      console.warn('Image picker error:', err);
      if (Platform.OS === 'web') alert(err?.message || 'Không thể mở thư viện ảnh.');
      else Alert.alert('Lỗi chọn ảnh', err?.message || 'Không thể mở thư viện ảnh.');
    }
  };

  // Capture new image from Camera and open custom AvatarCropModal
  const handlePickFromCamera = async () => {
    try {
      setAvatarModalVisible(false);
      await new Promise((resolve) => setTimeout(resolve, 250));

      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        const msg = 'Ứng dụng cần quyền sử dụng Máy ảnh để chụp ảnh đại diện. Vui lòng cho phép quyền trong cài đặt thiết bị.';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Quyền máy ảnh', msg);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]?.uri) {
        setRawPickedImageUri(result.assets[0].uri);
        setCropModalVisible(true);
      }
    } catch (err: any) {
      console.warn('Camera picker error:', err);
      if (Platform.OS === 'web') alert(err?.message || 'Không thể mở máy ảnh.');
      else Alert.alert('Lỗi máy ảnh', err?.message || 'Không thể mở máy ảnh.');
    }
  };

  const handleSaveCroppedAvatar = async (croppedUri: string) => {
    if (!currentUser) return;
    await updateUserProfile(currentUser.uid, { avatar: croppedUri });
    setCropModalVisible(false);
    setRawPickedImageUri(null);
    if (Platform.OS === 'web') {
      alert('Đã cập nhật ảnh đại diện mới thành công!');
    } else {
      Alert.alert('Thành công', 'Đã cập nhật ảnh đại diện mới thành công!');
    }
  };

  const handleToggleBiometric = async (value: boolean) => {
    await toggleBiometric(value);
  };

  const handleChangePasswordSubmit = async () => {
    setPassError('');
    setPassSuccess('');

    if (!oldPassword.trim()) {
      setPassError('Vui lòng nhập mật khẩu hiện tại');
      return;
    }
    if (!newPassword.trim() || newPassword.trim().length < 4) {
      setPassError('Mật khẩu mới phải từ 4 ký tự trở lên');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('Mật khẩu xác nhận không khớp');
      return;
    }

    const res = await changePassword(oldPassword.trim(), newPassword.trim());
    if (res.success) {
      setPassSuccess('Đổi mật khẩu thành công!');
      setTimeout(() => {
        setPasswordModalVisible(false);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPassSuccess('');
      }, 1200);
    } else {
      setPassError(res.message);
    }
  };

  const handleJoinSubmit = async () => {
    if (!joinCodeInput.trim()) return;
    const res = await joinGroupByCode(joinCodeInput.trim());
    setJoinMsg(res.message);
    setIsJoinSuccess(res.success);
    if (res.success) {
      setTimeout(() => {
        setJoinModalVisible(false);
        setJoinCodeInput('');
        setJoinMsg('');
      }, 1500);
    }
  };

  const handleCopyInviteLink = () => {
    setIsCopiedLink(true);
    setTimeout(() => setIsCopiedLink(false), 2000);
  };

  const handleSelectBank = async (bank: BankItem) => {
    if (!currentUser) return;
    await updateUserProfile(currentUser.uid, { bankName: bank.code });
  };

  const handleSaveAccount = async () => {
    if (!currentUser) return;
    await updateUserProfile(currentUser.uid, { bankAccount });
    setIsSavedBank(true);
    setTimeout(() => setIsSavedBank(false), 2000);
  };

  const isAvatarUrl = (str?: string) => {
    if (!str) return false;
    return (
      str.startsWith('http://') ||
      str.startsWith('https://') ||
      str.startsWith('data:') ||
      str.startsWith('file://') ||
      str.startsWith('content://') ||
      str.startsWith('ph://') ||
      str.startsWith('blob:')
    );
  };

  const isWeb = Platform.OS === 'web';
  const liquidGlassCardStyle: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(210%)',
        WebkitBackdropFilter: 'blur(36px) saturate(210%)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.12)',
      }
    : {};

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=duvansi://join/${currentGroup.inviteCode}&bgcolor=0a0e17&color=ffffff`;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: currentTheme.bg }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Screen Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: currentTheme.text }]}>CÀI ĐẶT HỆ THỐNG</Text>
        <Text style={[styles.headerSub, { color: currentTheme.textMuted }]}>
          Quản lý tài khoản, nhóm chia tiền & bảo mật
        </Text>
      </View>

      {/* 1. HỒ SƠ CÁ NHÂN */}
      <Text style={[styles.sectionTitle, { color: currentTheme.textMuted }]}>HỒ SƠ CÁ NHÂN</Text>
      <View
        style={[
          styles.card,
          liquidGlassCardStyle,
          { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
        ]}
      >
        <View style={styles.profileRow}>
          {/* Avatar Bead with Edit Camera Badge */}
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={() => setAvatarModalVisible(true)}
            activeOpacity={0.8}
          >
            <UserAvatar
              avatar={currentUser?.avatar}
              name={currentUser?.name}
              size={62}
              backgroundColor={currentTheme.buttonBg}
              textColor={currentTheme.buttonText}
            />
            <View style={styles.cameraBadge}>
              <Camera size={11} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          {/* User info & UID */}
          <View style={styles.profileMeta}>
            <Text style={[styles.profileNameTitle, { color: currentTheme.text }]} numberOfLines={1}>
              {currentUser?.name || 'Thành viên'}
            </Text>
            <View
              style={[
                styles.uidBadge,
                {
                  backgroundColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)',
                  borderColor: isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.15)',
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.uidText, { color: isLight ? '#0F172A' : '#FFFFFF' }]}>
                UID: {currentUser?.uid}
              </Text>
              <Check size={10} color="#10B981" style={{ marginLeft: 4 }} />
            </View>
            <Text style={[styles.profileSub, { color: currentTheme.textMuted }]}>
              Chạm ảnh để đổi từ thư viện (Cắt 1:1)
            </Text>
          </View>
        </View>

        {/* Display Name Edit Input */}
        <Text style={[styles.cardLabel, { color: currentTheme.textMuted, marginTop: 16 }]}>
          TÊN HIỂN THỊ
        </Text>
        <View style={styles.nameEditRow}>
          <TextInput
            style={[
              styles.input,
              {
                flex: 1,
                color: currentTheme.text,
                backgroundColor: currentTheme.inputBg,
                borderColor: currentTheme.cardBorder,
              },
            ]}
            placeholder="Nhập tên hiển thị..."
            placeholderTextColor={currentTheme.textMuted}
            value={displayName}
            onChangeText={setDisplayName}
          />
          <TouchableOpacity
            style={[styles.saveNameBtn, { backgroundColor: currentTheme.buttonBg }]}
            onPress={handleSaveName}
            activeOpacity={0.8}
          >
            <Text style={[styles.saveNameBtnText, { color: currentTheme.buttonText }]}>
              {isSavedName ? 'ĐÃ LƯU' : 'LƯU TÊN'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. GHÉP NỐI NHÓM CHIA TIỀN (TỐI ĐA 10 NGƯỜI) */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: currentTheme.textMuted }]}>
          NHÓM CHIA TIỀN ({currentGroup.memberUids.length}/10)
        </Text>
        <Text style={[styles.groupCodePill, { color: currentTheme.textSub }]}>
          Mã: {currentGroup.inviteCode}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          liquidGlassCardStyle,
          { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
        ]}
      >
        <View style={styles.groupTopRow}>
          <View style={styles.groupMeta}>
            <View style={styles.groupNameRow}>
              <Users size={16} color="#38BDF8" style={{ marginRight: 6 }} />
              <Text style={[styles.groupNameText, { color: currentTheme.text }]}>
                {currentGroup.name}
              </Text>
            </View>
            <Text style={[styles.groupSubText, { color: currentTheme.textMuted }]}>
              Chủ nhóm: {users[currentGroup.hostUid]?.name || currentGroup.hostUid} {isHost && '👑 (Bạn)'}
            </Text>
          </View>
        </View>

        {/* Action Buttons: QR/Link Invite & Join Group */}
        <View style={styles.groupActionRow}>
          <TouchableOpacity
            style={[styles.groupActionBtn, { backgroundColor: 'rgba(56, 189, 248, 0.12)', borderColor: 'rgba(56, 189, 248, 0.3)' }]}
            onPress={() => setInviteModalVisible(true)}
            activeOpacity={0.8}
          >
            <QrCode size={14} color="#38BDF8" style={{ marginRight: 6 }} />
            <Text style={[styles.groupActionBtnText, { color: '#38BDF8' }]}>QR & LINK MỜI</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.groupActionBtn, { backgroundColor: 'rgba(255, 255, 255, 0.06)', borderColor: currentTheme.cardBorder }]}
            onPress={() => {
              setJoinMsg('');
              setJoinModalVisible(true);
            }}
            activeOpacity={0.8}
          >
            <Share2 size={14} color={currentTheme.text} style={{ marginRight: 6 }} />
            <Text style={[styles.groupActionBtnText, { color: currentTheme.text }]}>THAM GIA MÃ</Text>
          </TouchableOpacity>
        </View>

        {/* Pending Requests for Host */}
        {isHost && currentGroup.pendingUids.length > 0 && (
          <View style={styles.pendingBox}>
            <Text style={styles.pendingTitle}>
              YÊU CẦU XIN VÀO NHÓM ({currentGroup.pendingUids.length})
            </Text>
            {currentGroup.pendingUids.map((uid) => {
              const pendingUser = users[uid] || { name: uid, uid, avatar: 'U' };
              return (
                <View key={uid} style={styles.pendingMemberRow}>
                  <View style={styles.memberLeft}>
                    <UserAvatar
                      avatar={pendingUser.avatar}
                      name={pendingUser.name}
                      size={36}
                      backgroundColor="rgba(255, 255, 255, 0.08)"
                      textColor="#FFFFFF"
                      style={{ marginRight: 10 }}
                    />
                    <View>
                      <Text style={[styles.memberNameText, { color: currentTheme.text }]}>
                        {pendingUser.name}
                      </Text>
                      <Text style={[styles.memberUidText, { color: isLight ? '#475569' : '#A1A1AA' }]}>
                        @{pendingUser.uid}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.pendingActionBtns}>
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => approveMember(uid)}
                    >
                      <Check size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => rejectMember(uid)}
                    >
                      <X size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Member List */}
        <Text style={[styles.cardLabel, { color: currentTheme.textMuted, marginTop: 14 }]}>
          DANH SÁCH THÀNH VIÊN ({currentGroup.memberUids.length}/10)
        </Text>
        <View style={styles.membersList}>
          {currentGroup.memberUids.map((uid, idx) => {
            const member = users[uid] || { name: uid, uid, avatar: 'U' };
            const isMemberHost = uid === currentGroup.hostUid;
            const isMe = uid === currentUser?.uid;

            return (
              <View key={uid} style={[styles.memberItemRow, idx > 0 && styles.memberItemBorder]}>
                <View style={styles.memberLeft}>
                  <UserAvatar
                    avatar={member.avatar}
                    name={member.name}
                    size={38}
                    isHost={isMemberHost}
                    backgroundColor={isMe ? currentTheme.buttonBg : 'rgba(255, 255, 255, 0.08)'}
                    textColor={isMe ? currentTheme.buttonText : '#FFFFFF'}
                    style={{ marginRight: 10 }}
                  />
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={[styles.memberNameText, { color: currentTheme.text }]}>
                        {member.name}
                      </Text>
                      {isMemberHost && (
                        <Crown size={14} color="#F59E0B" fill="#F59E0B" style={{ marginLeft: 5 }} />
                      )}
                      {isMe && <Text style={[styles.meBadgeText, { color: currentTheme.textMuted }]}> (Bạn)</Text>}
                    </View>
                    <Text style={[styles.memberUidText, { color: isLight ? '#475569' : '#A1A1AA' }]}>
                      @{member.uid}
                    </Text>
                  </View>
                </View>

                {/* Host can kick non-host members */}
                {isHost && !isMemberHost && (
                  <TouchableOpacity
                    style={styles.kickBtn}
                    onPress={() => {
                      if (Platform.OS === 'web') {
                        if (confirm(`Bạn có chắc chắn muốn xóa ${member.name} khỏi nhóm?`)) {
                          kickMember(uid);
                        }
                      } else {
                        Alert.alert('Xác nhận xóa', `Xóa ${member.name} khỏi nhóm?`, [
                          { text: 'Hủy', style: 'cancel' },
                          { text: 'Xóa', style: 'destructive', onPress: () => kickMember(uid) },
                        ]);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <UserMinus size={13} color="#EF4444" style={{ marginRight: 4 }} />
                    <Text style={styles.kickBtnText}>Xóa</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* 3. BẢO MẬT & ĐĂNG NHẬP */}
      <Text style={[styles.sectionTitle, { color: currentTheme.textMuted, marginTop: 24 }]}>
        BẢO MẬT & ĐĂNG NHẬP
      </Text>
      <View
        style={[
          styles.card,
          liquidGlassCardStyle,
          { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
        ]}
      >
        {/* Biometric Toggle Switch */}
        <View style={styles.settingItemRow}>
          <View style={styles.settingItemLeft}>
            <View style={[styles.settingItemIconBead, { backgroundColor: 'rgba(56, 189, 248, 0.12)' }]}>
              <Fingerprint size={18} color="#38BDF8" />
            </View>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                Đăng nhập Sinh trắc học
              </Text>
            </View>
          </View>
          <Switch
            value={isBiometricEnabled}
            onValueChange={handleToggleBiometric}
            trackColor={{ false: '#3F3F46', true: '#38BDF8' }}
            thumbColor={isBiometricEnabled ? '#FFFFFF' : '#A1A1AA'}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: currentTheme.cardBorder }]} />

        {/* Change Password Button */}
        <TouchableOpacity
          style={styles.settingItemRow}
          onPress={() => {
            setPassError('');
            setPassSuccess('');
            setPasswordModalVisible(true);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.settingItemLeft}>
            <View style={[styles.settingItemIconBead, { backgroundColor: 'rgba(168, 85, 247, 0.12)' }]}>
              <KeyRound size={18} color="#A855F7" />
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                Đổi mật khẩu tài khoản
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={currentTheme.textMuted} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: currentTheme.cardBorder }]} />

        {/* Broadcast to Group Button */}
        <TouchableOpacity
          style={styles.settingItemRow}
          onPress={() => setCustomNotifVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.settingItemLeft}>
            <View style={[styles.settingItemIconBead, { backgroundColor: 'rgba(234, 179, 8, 0.12)' }]}>
              <Bell size={18} color="#EAB308" />
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                Phát thông báo cho nhóm
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={currentTheme.textMuted} />
        </TouchableOpacity>

      </View>

      {/* 4. ĐỒNG BỘ ĐÁM MÂY (FIREBASE) */}
      <Text style={[styles.sectionTitle, { color: currentTheme.textMuted, marginTop: 24 }]}>
        ĐỒNG BỘ ĐÁM MÂY (FIREBASE)
      </Text>
      <View
        style={[
          styles.card,
          liquidGlassCardStyle,
          { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
        ]}
      >
        {/* Status Row */}
        <View style={styles.settingItemRow}>
          <View style={styles.settingItemLeft}>
            <View
              style={[
                styles.settingItemIconBead,
                {
                  backgroundColor: isCloudConnected
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'rgba(245, 158, 11, 0.12)',
                },
              ]}
            >
              {isCloudConnected ? (
                <Cloud size={18} color="#10B981" />
              ) : (
                <CloudOff size={18} color="#F59E0B" />
              )}
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                {isCloudConnected
                  ? 'Đám mây: Đã kết nối Firebase'
                  : 'Đám mây: Chế độ Cục bộ (Offline)'}
              </Text>
              <Text style={{ fontSize: 11, color: currentTheme.textMuted, marginTop: 2 }}>
                {isCloudConnected
                  ? 'Đồng bộ tức thì mọi giao dịch & thông báo đa thiết bị'
                  : 'Dữ liệu lưu trên máy an toàn. Bấm cấu hình để bật sync nhóm'}
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: currentTheme.cardBorder }]} />

        {/* Configure Firebase Button */}
        <TouchableOpacity
          style={styles.settingItemRow}
          onPress={() => setFirebaseModalVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.settingItemLeft}>
            <View style={[styles.settingItemIconBead, { backgroundColor: 'rgba(56, 189, 248, 0.12)' }]}>
              <Database size={18} color="#38BDF8" />
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                Cấu hình Firebase Đám mây
              </Text>
              <Text style={{ fontSize: 11, color: currentTheme.textMuted, marginTop: 2 }}>
                Nhập API Key hoặc dán nhanh mã cấu hình từ Firebase Console
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={currentTheme.textMuted} />
        </TouchableOpacity>

        {isCloudConnected && (
          <>
            <View style={[styles.divider, { backgroundColor: currentTheme.cardBorder }]} />
            <TouchableOpacity
              style={styles.settingItemRow}
              onPress={async () => {
                const ok = await syncLocalToCloud();
                if (ok) {
                  if (Platform.OS === 'web') {
                    alert('Đã đồng bộ toàn bộ dữ liệu lên Firebase Cloud thành công!');
                  } else {
                    Alert.alert('Thành công', 'Đã đồng bộ toàn bộ dữ liệu lên Firebase Cloud!');
                  }
                }
              }}
              activeOpacity={0.7}
            >
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingItemIconBead, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                  <RefreshCw size={18} color="#10B981" />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                    Đồng bộ thủ công lên Đám mây
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={currentTheme.textMuted} />
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* 5. GIAO DIỆN ỨNG DỤNG */}
      <Text style={[styles.sectionTitle, { color: currentTheme.textMuted, marginTop: 24 }]}>
        GIAO DIỆN
      </Text>
      <View style={styles.themeRow}>
        <TouchableOpacity
          style={[
            styles.themePill,
            {
              backgroundColor: themeMode === 'dark' ? currentTheme.buttonBg : currentTheme.card,
              borderColor: themeMode === 'dark' ? currentTheme.buttonBg : currentTheme.cardBorder,
            },
          ]}
          onPress={() => setThemeMode('dark')}
          activeOpacity={0.8}
        >
          <Moon
            size={14}
            color={themeMode === 'dark' ? currentTheme.buttonText : currentTheme.textSub}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.themePillText,
              {
                color: themeMode === 'dark' ? currentTheme.buttonText : currentTheme.textSub,
                fontWeight: themeMode === 'dark' ? '700' : '500',
              },
            ]}
          >
            Tối OLED
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.themePill,
            {
              backgroundColor: themeMode === 'light' ? currentTheme.buttonBg : currentTheme.card,
              borderColor: themeMode === 'light' ? currentTheme.buttonBg : currentTheme.cardBorder,
            },
          ]}
          onPress={() => setThemeMode('light')}
          activeOpacity={0.8}
        >
          <Sun
            size={14}
            color={themeMode === 'light' ? currentTheme.buttonText : currentTheme.textSub}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.themePillText,
              {
                color: themeMode === 'light' ? currentTheme.buttonText : currentTheme.textSub,
                fontWeight: themeMode === 'light' ? '700' : '500',
              },
            ]}
          >
            Sáng
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.themePill,
            {
              backgroundColor: themeMode === 'titanium' ? currentTheme.buttonBg : currentTheme.card,
              borderColor: themeMode === 'titanium' ? currentTheme.buttonBg : currentTheme.cardBorder,
            },
          ]}
          onPress={() => setThemeMode('titanium')}
          activeOpacity={0.8}
        >
          <Layers
            size={14}
            color={themeMode === 'titanium' ? currentTheme.buttonText : currentTheme.textSub}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.themePillText,
              {
                color: themeMode === 'titanium' ? currentTheme.buttonText : currentTheme.textSub,
                fontWeight: themeMode === 'titanium' ? '700' : '500',
              },
            ]}
          >
            Titanium
          </Text>
        </TouchableOpacity>
      </View>

      {/* 5. QUYỀN NĂNG PDT146 (Thai Exclusive) */}
      {isThai && (
        <>
          <Text style={[styles.sectionTitle, { color: currentTheme.textMuted, marginTop: 24 }]}>
            QUYỀN NĂNG PDT146
          </Text>
          <TouchableOpacity
            style={[
              styles.card,
              liquidGlassCardStyle,
              { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
            ]}
            onPress={() => setCustomNotifVisible(true)}
            activeOpacity={0.8}
          >
            <View style={styles.settingItemRow}>
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingItemIconBead, { backgroundColor: currentTheme.buttonBg }]}>
                  <Bell size={16} color={currentTheme.buttonText} />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[styles.settingItemTitle, { color: currentTheme.text }]}>
                    Phát thông báo tùy chỉnh
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={currentTheme.textMuted} />
            </View>
          </TouchableOpacity>
        </>
      )}

      {/* 6. TÀI KHOẢN NHẬN TIỀN VIETQR */}
      <Text style={[styles.sectionTitle, { color: currentTheme.textMuted, marginTop: 24 }]}>
        TÀI KHOẢN NHẬN TIỀN VIETQR
      </Text>
      <View
        style={[
          styles.card,
          liquidGlassCardStyle,
          { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
        ]}
      >
        <Text style={[styles.cardLabel, { color: currentTheme.textMuted }]}>NGÂN HÀNG</Text>
        <TouchableOpacity
          style={[styles.bankPickerBtn, { borderColor: currentTheme.cardBorder }]}
          onPress={() => setBankPickerVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.bankPickerBtnLeft}>
            <Landmark size={16} color={currentTheme.text} style={{ marginRight: 8 }} />
            <Text style={[styles.bankPickerBtnText, { color: currentTheme.text }]}>
              {currentBankName}
            </Text>
          </View>
          <ChevronRight size={16} color={currentTheme.textMuted} />
        </TouchableOpacity>

        <Text style={[styles.cardLabel, { color: currentTheme.textMuted, marginTop: 12 }]}>
          SỐ TÀI KHOẢN
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              color: currentTheme.text,
              backgroundColor: currentTheme.inputBg,
              borderColor: currentTheme.cardBorder,
            },
          ]}
          placeholder="Nhập số tài khoản ngân hàng..."
          placeholderTextColor={currentTheme.textMuted}
          value={bankAccount}
          onChangeText={setBankAccount}
          keyboardType="numeric"
        />

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: currentTheme.buttonBg }]}
          onPress={handleSaveAccount}
          activeOpacity={0.8}
        >
          <Text style={[styles.saveBtnText, { color: currentTheme.buttonText }]}>
            {isSavedBank ? 'ĐÃ LƯU THÀNH CÔNG' : 'CẬP NHẬT TÀI KHOẢN'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 7. LỊCH SỬ CHU KỲ ĐÃ TẤT TOÁN */}
      <Text style={[styles.sectionTitle, { color: currentTheme.textMuted, marginTop: 24 }]}>
        LỊCH SỬ TẤT TOÁN CHU KỲ ({settlements.length})
      </Text>

      {settlements.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={[styles.emptyText, { color: currentTheme.textMuted }]}>
            Chưa có chu kỳ nào được lưu lại
          </Text>
        </View>
      ) : (
        settlements.map((record) => {
          const isExpanded = expandedRecordId === record.id;
          const isCopied = copiedRecordId === record.id;
          const hasTransfers = record.transfers && record.transfers.length > 0;
          const hasMembers = record.membersSummary && Object.keys(record.membersSummary).length > 0;
          const hasTxList = record.transactions && record.transactions.length > 0;

          return (
            <View
              key={record.id}
              style={[
                styles.recordCard,
                liquidGlassCardStyle,
                { borderColor: currentTheme.cardBorder, backgroundColor: currentTheme.card },
              ]}
            >
              {/* Header: Click to toggle accordion */}
              <TouchableOpacity
                onPress={() => setExpandedRecordId(isExpanded ? null : record.id)}
                activeOpacity={0.7}
                style={styles.recordHeaderBtn}
              >
                <View style={styles.recordTop}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={[styles.recordTitle, { color: currentTheme.text }]}>
                      {record.cycleName}
                    </Text>
                    <Text style={[styles.recordDate, { color: currentTheme.textMuted }]}>
                      {formatDate(record.settledAt)} • {record.transactionCount} giao dịch
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[styles.settledBadge, { backgroundColor: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.2)' }]}>
                      <Text style={[styles.settledBadgeText, { color: '#10B981' }]}>Đã chốt</Text>
                    </View>
                    {isExpanded ? (
                      <ChevronUp size={16} color={currentTheme.textMuted} />
                    ) : (
                      <ChevronDown size={16} color={currentTheme.textMuted} />
                    )}
                  </View>
                </View>

                {/* Summary stat strip */}
                <View style={[styles.recordStats, { borderTopColor: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)' }]}>
                  <Text style={[styles.recStat, { color: currentTheme.textSub }]}>
                    Tổng chi: <Text style={{ color: currentTheme.text, fontWeight: '800' }}>{formatVND(record.totalSpent)}</Text>
                  </Text>
                  {hasTransfers ? (
                    <Text style={[styles.recStat, { color: currentTheme.text, fontWeight: '800' }]}>
                      {record.transfers!.length} khoản chuyển bù
                    </Text>
                  ) : (
                    <Text style={[styles.recStat, { color: currentTheme.text, fontWeight: '800' }]}>
                      Bù: {formatVND(record.debtAmount || 0)}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>

              {/* Expanded Detailed View */}
              {isExpanded && (
                <View style={styles.recordDetailsWrapper}>
                  {/* 1. Sơ đồ hoàn tiền / Chuyển bù nợ */}
                  <View style={styles.recordDetailSection}>
                    <Text style={[styles.recordDetailSectionTitle, { color: currentTheme.textMuted }]}>
                      KHOẢN CẦN CHUYỂN BÙ
                    </Text>

                    {hasTransfers ? (
                      record.transfers!.map((tr, idx) => {
                        const fromUser = users[tr.fromUid] || { name: tr.fromUid, avatar: tr.fromUid[0]?.toUpperCase() };
                        const toUser = users[tr.toUid] || { name: tr.toUid, avatar: tr.toUid[0]?.toUpperCase() };

                        return (
                          <View
                            key={idx}
                            style={[
                              styles.settleTransferCard,
                              { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.03)', borderColor: currentTheme.cardBorder },
                            ]}
                          >
                            <View style={styles.settleTransferParty}>
                              <UserAvatar
                                avatar={fromUser.avatar}
                                name={fromUser.name}
                                size={28}
                                backgroundColor={isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'}
                                textColor={isLight ? '#0F172A' : '#FFFFFF'}
                              />
                              <Text style={[styles.settleTransferName, { color: currentTheme.text }]} numberOfLines={1}>
                                {fromUser.name}
                              </Text>
                            </View>

                            <View style={styles.settleTransferMid}>
                              <ArrowRight size={14} color={currentTheme.textMuted} />
                              <Text style={[styles.settleTransferAmount, { color: currentTheme.text }]}>
                                {formatVND(tr.amount)}
                              </Text>
                            </View>

                            <View style={[styles.settleTransferParty, { alignItems: 'flex-end' }]}>
                              <UserAvatar
                                avatar={toUser.avatar}
                                name={toUser.name}
                                size={28}
                                backgroundColor={currentTheme.buttonBg}
                                textColor={currentTheme.buttonText}
                              />
                              <Text style={[styles.settleTransferName, { color: currentTheme.text }]} numberOfLines={1}>
                                {toUser.name}
                              </Text>
                            </View>
                          </View>
                        );
                      })
                    ) : record.debtAmount && record.debtAmount > 0 ? (
                      (() => {
                        const fromUser = users[record.payerId || ''] || { name: record.payerId || '', avatar: '?' };
                        const toUser = users[record.receiverId || ''] || { name: record.receiverId || '', avatar: '?' };
                        return (
                          <View
                            style={[
                              styles.settleTransferCard,
                              { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.03)', borderColor: currentTheme.cardBorder },
                            ]}
                          >
                            <View style={styles.settleTransferParty}>
                              <UserAvatar
                                avatar={fromUser.avatar}
                                name={fromUser.name}
                                size={28}
                                backgroundColor={isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'}
                                textColor={isLight ? '#0F172A' : '#FFFFFF'}
                              />
                              <Text style={[styles.settleTransferName, { color: currentTheme.text }]} numberOfLines={1}>
                                {fromUser.name}
                              </Text>
                            </View>

                            <View style={styles.settleTransferMid}>
                              <ArrowRight size={14} color={currentTheme.textMuted} />
                              <Text style={[styles.settleTransferAmount, { color: currentTheme.text }]}>
                                {formatVND(record.debtAmount)}
                              </Text>
                            </View>

                            <View style={[styles.settleTransferParty, { alignItems: 'flex-end' }]}>
                              <UserAvatar
                                avatar={toUser.avatar}
                                name={toUser.name}
                                size={28}
                                backgroundColor={currentTheme.buttonBg}
                                textColor={currentTheme.buttonText}
                              />
                              <Text style={[styles.settleTransferName, { color: currentTheme.text }]} numberOfLines={1}>
                                {toUser.name}
                              </Text>
                            </View>
                          </View>
                        );
                      })()
                    ) : (
                      <Text style={[styles.emptySubDetail, { color: currentTheme.textMuted }]}>
                        Chu kỳ hoàn toàn cân bằng (50 / 50), không cần chuyển bù.
                      </Text>
                    )}
                  </View>

                  {/* 2. Bảng phân bổ thành viên */}
                  {hasMembers && (
                    <View style={styles.recordDetailSection}>
                      <Text style={[styles.recordDetailSectionTitle, { color: currentTheme.textMuted }]}>
                        PHÂN BỔ CHI TIÊU THÀNH VIÊN
                      </Text>
                      <View style={styles.membersBreakdownList}>
                        {Object.entries(record.membersSummary!).map(([uid, stat]) => {
                          const mUser = users[uid] || { name: uid, avatar: uid[0]?.toUpperCase() };
                          const isPos = stat.net > 500;
                          const isNeg = stat.net < -500;

                          return (
                            <View
                              key={uid}
                              style={[
                                styles.memberStatRow,
                                { borderBottomColor: isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)' },
                              ]}
                            >
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <UserAvatar
                                  avatar={mUser.avatar}
                                  name={mUser.name}
                                  size={24}
                                  backgroundColor={isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'}
                                  textColor={isLight ? '#0F172A' : '#FFFFFF'}
                                  style={{ marginRight: 8 }}
                                />
                                <Text style={[styles.memberStatName, { color: currentTheme.text }]}>
                                  {mUser.name}
                                </Text>
                              </View>

                              <View style={{ alignItems: 'flex-end' }}>
                                <Text style={[styles.memberStatSpent, { color: currentTheme.text }]}>
                                  {formatVND(stat.spent)}
                                </Text>
                                <Text
                                  style={[
                                    styles.memberStatNet,
                                    { color: isPos ? '#10B981' : isNeg ? '#EF4444' : currentTheme.textMuted },
                                  ]}
                                >
                                  {isPos ? `+${formatVND(stat.net)}` : isNeg ? `${formatVND(stat.net)}` : 'Cân bằng'}
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* 3. Danh sách giao dịch đã chốt */}
                  {hasTxList && (
                    <View style={styles.recordDetailSection}>
                      <Text style={[styles.recordDetailSectionTitle, { color: currentTheme.textMuted }]}>
                        DANH SÁCH GIAO DỊCH ({record.transactions.length})
                      </Text>
                      <View style={styles.settleTxList}>
                        {record.transactions.map((tx) => {
                          const payer = users[tx.payerId] || { name: tx.payerId, avatar: tx.payerId[0]?.toUpperCase() };
                          return (
                            <View
                              key={tx.id}
                              style={[
                                styles.settleTxRow,
                                { borderBottomColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)' },
                              ]}
                            >
                              <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={[styles.settleTxTitle, { color: currentTheme.text }]} numberOfLines={1}>
                                  {tx.title}
                                </Text>
                                <Text style={[styles.settleTxMeta, { color: currentTheme.textMuted }]}>
                                  {payer.name} • {formatDate(tx.date)}
                                </Text>
                              </View>
                              <Text style={[styles.settleTxAmount, { color: currentTheme.text }]}>
                                {formatVND(tx.amount)}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* 4. Nút Sao Chép Tóm Tắt Chu Kỳ */}
                  <TouchableOpacity
                    style={[
                      styles.copySummaryBtn,
                      {
                        backgroundColor: isCopied ? '#10B981' : (isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'),
                        borderColor: currentTheme.cardBorder,
                      },
                    ]}
                    onPress={() => handleCopySettlementSummary(record)}
                    activeOpacity={0.8}
                  >
                    {isCopied ? (
                      <Check size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                    ) : (
                      <Copy size={14} color={currentTheme.text} style={{ marginRight: 6 }} />
                    )}
                    <Text
                      style={[
                        styles.copySummaryBtnText,
                        { color: isCopied ? '#FFFFFF' : currentTheme.text },
                      ]}
                    >
                      {isCopied ? 'ĐÃ SAO CHÉP TÓM TẮT' : 'SAO CHÉP TÓM TẮT TẤT TOÁN'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })
      )}

      {/* 8. ĐĂNG XUẤT */}
      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: currentTheme.cardBorder }]}
        onPress={logout}
        activeOpacity={0.8}
      >
        <LogOut size={16} color="#EF4444" style={{ marginRight: 8 }} />
        <Text style={styles.logoutText}>ĐĂNG XUẤT TÀI KHOẢN</Text>
      </TouchableOpacity>

      {/* Version badge */}
      <View style={styles.versionWrapper}>
        <Text style={[styles.versionText, { color: currentTheme.textMuted }]}>
          DUVANSI VIP • PHIÊN BẢN CHÍNH THỨC 1.0.0
        </Text>
      </View>

      {/* MODAL 1: CHỌN AVATAR (Có chọn từ thư viện máy cắt 1:1) */}
      <Modal
        visible={avatarModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAvatarModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, liquidGlassCardStyle, { backgroundColor: currentTheme.bg, borderColor: currentTheme.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: currentTheme.text }]}>
                TÙY CHỌN ẢNH ĐẠI DIỆN
              </Text>
              <TouchableOpacity onPress={() => setAvatarModalVisible(false)}>
                <X size={20} color={currentTheme.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Pick from Library Button (1:1 crop) */}
            <TouchableOpacity
              style={styles.galleryPickBtn}
              onPress={handlePickFromGallery}
              activeOpacity={0.8}
            >
              <ImageIcon size={18} color="#38BDF8" style={{ marginRight: 8 }} />
              <Text style={styles.galleryPickBtnText}>CHỌN TỪ THƯ VIỆN ẢNH (CẮT 1:1)</Text>
            </TouchableOpacity>

            {/* Take photo from Camera Button */}
            <TouchableOpacity
              style={[styles.galleryPickBtn, { marginTop: 8, borderColor: 'rgba(168, 85, 247, 0.35)', backgroundColor: 'rgba(168, 85, 247, 0.08)' }]}
              onPress={handlePickFromCamera}
              activeOpacity={0.8}
            >
              <Camera size={18} color="#C084FC" style={{ marginRight: 8 }} />
              <Text style={[styles.galleryPickBtnText, { color: '#C084FC' }]}>CHỤP ẢNH TỪ MÁY ẢNH (CẮT 1:1)</Text>
            </TouchableOpacity>

            {/* Presets */}
            <Text style={[styles.modalLabel, { color: currentTheme.textMuted, marginTop: 14 }]}>
              HOẶC CHỌN MẪU BI TRÒN CÓ SẴN
            </Text>
            <View style={styles.presetGrid}>
              {AVATAR_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.id}
                  style={[
                    styles.presetItem,
                    { backgroundColor: preset.bg },
                    selectedPreset === preset.value && styles.presetItemActive,
                  ]}
                  onPress={() => {
                    setSelectedPreset(preset.value);
                    handleApplyAvatar(preset.value);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.presetItemText, { color: preset.color }]}>
                    {preset.value}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Custom URL */}
            <Text style={[styles.modalLabel, { color: currentTheme.textMuted, marginTop: 14 }]}>
              HOẶC DÁN ĐƯỜNG DẪN ẢNH (URL)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: currentTheme.text,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                  marginBottom: 14,
                },
              ]}
              placeholder="https://example.com/avatar.jpg"
              placeholderTextColor={currentTheme.textMuted}
              value={customAvatarUrl}
              onChangeText={setCustomAvatarUrl}
              autoCapitalize="none"
            />

            <TouchableOpacity
              style={[
                styles.saveBtn,
                { backgroundColor: currentTheme.buttonBg, opacity: customAvatarUrl ? 1 : 0.6 },
              ]}
              disabled={!customAvatarUrl}
              onPress={() => {
                const clean = customAvatarUrl.trim();
                if (!isAvatarUrl(clean)) {
                  Alert.alert('Đường dẫn không hợp lệ', 'Vui lòng nhập link ảnh hợp lệ bắt đầu bằng http:// hoặc https://');
                  return;
                }
                handleApplyAvatar(clean);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.saveBtnText, { color: currentTheme.buttonText }]}>
                ÁP DỤNG LINK ẢNH
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: TẠO QR & LINK MỜI */}
      <Modal
        visible={inviteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setInviteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, liquidGlassCardStyle, { backgroundColor: currentTheme.bg, borderColor: currentTheme.cardBorder, alignItems: 'center' }]}>
            <View style={[styles.modalHeader, { width: '100%' }]}>
              <Text style={[styles.modalTitle, { color: currentTheme.text }]}>
                MÃ QR & LINK MỜI NHÓM
              </Text>
              <TouchableOpacity onPress={() => setInviteModalVisible(false)}>
                <X size={20} color={currentTheme.textMuted} />
              </TouchableOpacity>
            </View>

            {/* QR Code Container */}
            <View style={styles.qrWrapper}>
              <Image source={{ uri: qrImageUrl }} style={styles.qrImage} />
            </View>

            <Text style={[styles.inviteCodeLarge, { color: currentTheme.text }]}>
              {currentGroup.inviteCode}
            </Text>

            {/* Copy Link Button */}
            <TouchableOpacity
              style={[styles.copyLinkBtn, { backgroundColor: currentTheme.buttonBg }]}
              onPress={handleCopyInviteLink}
              activeOpacity={0.85}
            >
              <Copy size={16} color={currentTheme.buttonText} style={{ marginRight: 6 }} />
              <Text style={[styles.copyLinkBtnText, { color: currentTheme.buttonText }]}>
                {isCopiedLink ? 'ĐÃ SAO CHÉP MÃ MỜI' : 'SAO CHÉP MÃ LỜI MỜI'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL 3: THAM GIA BẰNG MÃ */}
      <Modal
        visible={joinModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setJoinModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, liquidGlassCardStyle, { backgroundColor: currentTheme.bg, borderColor: currentTheme.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: currentTheme.text }]}>
                THAM GIA NHÓM CHIA TIỀN
              </Text>
              <TouchableOpacity onPress={() => setJoinModalVisible(false)}>
                <X size={20} color={currentTheme.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: currentTheme.textMuted }]}>
              NHẬP MÃ MỜI CỦA NHÓM (VD: DUVANSI-8899)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: currentTheme.text,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                  marginBottom: 12,
                  textTransform: 'uppercase',
                },
              ]}
              placeholder="VD: DUVANSI-8899"
              placeholderTextColor={currentTheme.textMuted}
              value={joinCodeInput}
              onChangeText={setJoinCodeInput}
              autoCapitalize="characters"
            />

            {joinMsg ? (
              <Text style={[styles.joinResultText, { color: isJoinSuccess ? '#10B981' : '#EF4444' }]}>
                {joinMsg}
              </Text>
            ) : null}

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: currentTheme.buttonBg, marginTop: 4 }]}
              onPress={handleJoinSubmit}
              activeOpacity={0.8}
            >
              <Text style={[styles.saveBtnText, { color: currentTheme.buttonText }]}>
                GỬI YÊU CẦU THAM GIA
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL 4: ĐỔI MẬT KHẨU */}
      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, liquidGlassCardStyle, { backgroundColor: currentTheme.bg, borderColor: currentTheme.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: currentTheme.text }]}>
                ĐỔI MẬT KHẨU
              </Text>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <X size={20} color={currentTheme.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: currentTheme.textMuted }]}>
              MẬT KHẨU HIỆN TẠI
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: currentTheme.text,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                  marginBottom: 12,
                },
              ]}
              placeholder="Nhập mật khẩu cũ..."
              placeholderTextColor={currentTheme.textMuted}
              value={oldPassword}
              onChangeText={setOldPassword}
              secureTextEntry
            />

            <Text style={[styles.modalLabel, { color: currentTheme.textMuted }]}>
              MẬT KHẨU MỚI (TỐI THIỂU 4 KÝ TỰ)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: currentTheme.text,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                  marginBottom: 12,
                },
              ]}
              placeholder="Nhập mật khẩu mới..."
              placeholderTextColor={currentTheme.textMuted}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />

            <Text style={[styles.modalLabel, { color: currentTheme.textMuted }]}>
              XÁC NHẬN MẬT KHẨU MỚI
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: currentTheme.text,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: currentTheme.cardBorder,
                  marginBottom: 16,
                },
              ]}
              placeholder="Nhập lại mật khẩu mới..."
              placeholderTextColor={currentTheme.textMuted}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            {passError ? <Text style={styles.passErrorText}>{passError}</Text> : null}
            {passSuccess ? <Text style={styles.passSuccessText}>{passSuccess}</Text> : null}

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: currentTheme.buttonBg, marginTop: 4 }]}
              onPress={handleChangePasswordSubmit}
              activeOpacity={0.8}
            >
              <Text style={[styles.saveBtnText, { color: currentTheme.buttonText }]}>
                XÁC NHẬN ĐỔI MẬT KHẨU
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* External Modals */}
      <BankPickerModal
        visible={bankPickerVisible}
        onClose={() => setBankPickerVisible(false)}
        selectedBankCode={currentBankName}
        onSelectBank={handleSelectBank}
        textColor={currentTheme.text}
        bgColor={currentTheme.bg}
      />

      <CustomNotificationModal
        visible={customNotifVisible}
        onClose={() => setCustomNotifVisible(false)}
        onBroadcast={broadcastNotification}
        textColor={currentTheme.text}
        bgColor={currentTheme.bg}
      />

      <AvatarCropModal
        visible={cropModalVisible}
        imageUri={rawPickedImageUri}
        onClose={() => setCropModalVisible(false)}
        onSave={handleSaveCroppedAvatar}
        textColor={currentTheme.text}
        bgColor={currentTheme.bg}
      />

      <FirebaseConfigModal
        visible={firebaseModalVisible}
        onClose={() => setFirebaseModalVisible(false)}
      />

      <View style={{ height: 110 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  headerSub: {
    fontSize: 12,
    marginTop: 4,
    letterSpacing: 0.2,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 10,
  },
  groupCodePill: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    marginBottom: 8,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarInitial: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialText: {
    fontSize: 24,
    fontWeight: '900',
  },
  avatarImage: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#27272A',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#3B82F6',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileMeta: {
    marginLeft: 16,
    flex: 1,
  },
  profileNameTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  uidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  uidText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  profileSub: {
    fontSize: 11,
    marginTop: 6,
    fontWeight: '500',
  },
  cardLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  nameEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
    fontWeight: '600',
  },
  saveNameBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveNameBtnText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  // Group styles
  groupTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  groupMeta: {
    flex: 1,
  },
  groupNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  groupNameText: {
    fontSize: 15,
    fontWeight: '800',
  },
  groupSubText: {
    fontSize: 11,
    marginTop: 3,
    fontWeight: '500',
  },
  groupActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  groupActionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupActionBtnText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  pendingBox: {
    backgroundColor: 'rgba(234, 179, 8, 0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.25)',
    padding: 12,
    marginBottom: 14,
  },
  pendingTitle: {
    color: '#EAB308',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 10,
  },
  pendingMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  pendingActionBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  approveBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  membersList: {
    marginTop: 4,
  },
  memberItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  memberItemBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  memberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberMiniAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#27272A',
  },
  memberAvatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#27272A',
  },
  memberMiniAvatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  memberNameText: {
    fontSize: 13,
    fontWeight: '700',
  },
  memberUidText: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '500',
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 9999,
    marginLeft: 6,
  },
  hostBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#EAB308',
  },
  meBadgeText: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  kickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  kickBtnText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: '800',
  },
  // Setting items
  settingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingItemIconBead: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  settingItemTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingItemSub: {
    fontSize: 11,
    marginTop: 3,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginVertical: 12,
    opacity: 0.6,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  themePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  themePillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  themePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A1A1AA',
  },
  themePillTextActive: {
    color: '#000000',
    fontWeight: '900',
  },
  bankPickerBtn: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankPickerBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bankPickerBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  saveBtnText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  recordCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
  },
  recordTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  recordTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  recordDate: {
    fontSize: 11,
    marginTop: 3,
  },
  settledBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  settledBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },
  recordHeaderBtn: {
    width: '100%',
  },
  recordStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  recStat: {
    fontSize: 12,
    fontWeight: '600',
  },
  recordDetailsWrapper: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    gap: 14,
  },
  recordDetailSection: {
    gap: 6,
  },
  recordDetailSectionTitle: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  settleTransferCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  settleTransferParty: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  settleTransferMid: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 2,
  },
  settleTransferName: {
    fontSize: 11,
    fontWeight: '700',
    maxWidth: 65,
  },
  settleTransferAmount: {
    fontSize: 11,
    fontWeight: '900',
  },
  emptySubDetail: {
    fontSize: 11,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  membersBreakdownList: {
    gap: 6,
  },
  memberStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  memberStatName: {
    fontSize: 12,
    fontWeight: '700',
  },
  memberStatSpent: {
    fontSize: 12,
    fontWeight: '800',
  },
  memberStatNet: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  settleTxList: {
    gap: 4,
  },
  settleTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  settleTxTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  settleTxMeta: {
    fontSize: 10,
    marginTop: 2,
  },
  settleTxAmount: {
    fontSize: 12,
    fontWeight: '800',
  },
  copySummaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 9999,
    borderWidth: 1,
    marginTop: 4,
  },
  copySummaryBtnText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  logoutText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#EF4444',
    letterSpacing: 1,
  },
  versionWrapper: {
    alignItems: 'center',
    marginTop: 20,
  },
  versionText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  modalLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  galleryPickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    marginBottom: 12,
  },
  galleryPickBtnText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  presetItem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  presetItemActive: {
    borderColor: '#38BDF8',
  },
  presetItemText: {
    fontSize: 18,
    fontWeight: '900',
  },
  // QR invite modal styles
  qrWrapper: {
    width: 190,
    height: 190,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    padding: 10,
    backgroundColor: '#0A0E17',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  qrImage: {
    width: 170,
    height: 170,
    borderRadius: 12,
  },
  inviteCodeLarge: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 3,
    marginTop: 6,
  },
  inviteDesc: {
    fontSize: 11,
    textAlign: 'center',
    marginVertical: 10,
    paddingHorizontal: 12,
    lineHeight: 16,
  },
  copyLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 46,
    borderRadius: 14,
    marginTop: 6,
  },
  copyLinkBtnText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  joinResultText: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginVertical: 8,
  },
  passErrorText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  passSuccessText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
});
