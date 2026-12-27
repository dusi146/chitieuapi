import React, { useState, useEffect } from 'react';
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
import {
  X,
  Cloud,
  Check,
  CloudOff,
  RefreshCw,
  Sparkles,
  ClipboardPaste,
  ShieldCheck,
} from 'lucide-react-native';
import { FirebaseConfig } from '../config/firebase';
import { useExpense } from '../context/ExpenseContext';

interface FirebaseConfigModalProps {
  visible: boolean;
  onClose: () => void;
}

export const FirebaseConfigModal: React.FC<FirebaseConfigModalProps> = ({ visible, onClose }) => {
  const {
    isCloudConnected,
    firebaseConfig,
    updateFirebaseConfig,
    syncLocalToCloud,
    currentTheme,
    themeMode,
  } = useExpense();

  const isLight = themeMode === 'light';

  const [apiKey, setApiKey] = useState('');
  const [projectId, setProjectId] = useState('');
  const [appId, setAppId] = useState('');
  const [authDomain, setAuthDomain] = useState('');
  const [storageBucket, setStorageBucket] = useState('');
  const [messagingSenderId, setMessagingSenderId] = useState('');

  const [pasteJsonInput, setPasteJsonInput] = useState('');
  const [showJsonPaste, setShowJsonPaste] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (firebaseConfig) {
      setApiKey(firebaseConfig.apiKey || '');
      setProjectId(firebaseConfig.projectId || '');
      setAppId(firebaseConfig.appId || '');
      setAuthDomain(firebaseConfig.authDomain || '');
      setStorageBucket(firebaseConfig.storageBucket || '');
      setMessagingSenderId(firebaseConfig.messagingSenderId || '');
    }
  }, [firebaseConfig, visible]);

  // Parse JSON snippet copied directly from Firebase Console
  const handleParseJson = () => {
    try {
      const text = pasteJsonInput.trim();
      if (!text) return;

      const match = text.match(/\{[\s\S]*\}/);
      const jsonCandidate = match ? match[0] : text;

      const cleaned = jsonCandidate
        .replace(/([{\s,])(\w+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"')
        .replace(/,(\s*[}\]])/g, '$1');

      const parsed = JSON.parse(cleaned);

      if (parsed.apiKey) setApiKey(parsed.apiKey);
      if (parsed.projectId) setProjectId(parsed.projectId);
      if (parsed.appId) setAppId(parsed.appId);
      if (parsed.authDomain) setAuthDomain(parsed.authDomain);
      if (parsed.storageBucket) setStorageBucket(parsed.storageBucket);
      if (parsed.messagingSenderId) setMessagingSenderId(parsed.messagingSenderId);

      setShowJsonPaste(false);
      setPasteJsonInput('');
      setStatusMessage({ text: 'Đã nhận dạng cấu hình Firebase thành công!', isError: false });
    } catch (e) {
      setStatusMessage({
        text: 'Không thể phân tích đoạn mã đã dán. Vui lòng kiểm tra định dạng hoặc nhập thủ công.',
        isError: true,
      });
    }
  };

  const handleSave = async () => {
    if (!apiKey.trim() || !projectId.trim() || !appId.trim()) {
      setStatusMessage({
        text: 'Vui lòng điền tối thiểu API Key, Project ID và App ID!',
        isError: true,
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);

    const config: FirebaseConfig = {
      apiKey: apiKey.trim(),
      projectId: projectId.trim(),
      appId: appId.trim(),
      authDomain: authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
      storageBucket: storageBucket.trim() || `${projectId.trim()}.appspot.com`,
      messagingSenderId: messagingSenderId.trim() || '000000000000',
    };

    const success = await updateFirebaseConfig(config);
    setIsSaving(false);

    if (success) {
      setStatusMessage({ text: 'Kết nối Firebase Cloud thành công! Đang đồng bộ...', isError: false });
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setStatusMessage({
        text: 'Không thể khởi tạo Firebase với cấu hình này. Vui lòng kiểm tra lại.',
        isError: true,
      });
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    const ok = await syncLocalToCloud();
    setIsSyncing(false);
    if (ok) {
      setStatusMessage({ text: 'Đã đồng bộ toàn bộ dữ liệu lên Đám mây!', isError: false });
    } else {
      setStatusMessage({ text: 'Đồng bộ thất bại, vui lòng kiểm tra kết nối mạng.', isError: true });
    }
  };

  const isWeb = Platform.OS === 'web';
  const webStyle: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(200%)',
        WebkitBackdropFilter: 'blur(36px) saturate(200%)',
      }
    : {};

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.overlay,
          webStyle,
          { backgroundColor: isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(0, 0, 0, 0.85)' },
        ]}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(15, 17, 26, 0.98)',
              borderColor: currentTheme.cardBorder,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: isLight ? '#CBD5E1' : '#27272A' }]} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={[styles.cloudBead, { backgroundColor: isCloudConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(56, 189, 248, 0.15)' }]}>
                {isCloudConnected ? (
                  <ShieldCheck size={18} color="#10B981" />
                ) : (
                  <Cloud size={18} color="#38BDF8" />
                )}
              </View>
              <Text style={[styles.title, { color: currentTheme.text }]}>
                ĐỒNG BỘ ĐÁM MÂY FIREBASE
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

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Status Card */}
            <View
              style={[
                styles.statusBanner,
                {
                  backgroundColor: isCloudConnected
                    ? 'rgba(16, 185, 129, 0.1)'
                    : isLight
                    ? 'rgba(245, 158, 11, 0.1)'
                    : 'rgba(245, 158, 11, 0.08)',
                  borderColor: isCloudConnected
                    ? 'rgba(16, 185, 129, 0.3)'
                    : 'rgba(245, 158, 11, 0.3)',
                },
              ]}
            >
              <View style={styles.statusRow}>
                {isCloudConnected ? (
                  <ShieldCheck size={20} color="#10B981" style={{ marginRight: 8 }} />
                ) : (
                  <CloudOff size={20} color="#F59E0B" style={{ marginRight: 8 }} />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.statusTitle,
                      { color: isCloudConnected ? '#10B981' : '#F59E0B' },
                    ]}
                  >
                    {isCloudConnected
                      ? 'Đang kết nối Real-time với Firebase Cloud'
                      : 'Chế độ Cục bộ (Offline-first)'}
                  </Text>
                  <Text style={[styles.statusSubtitle, { color: currentTheme.textSub }]}>
                    {isCloudConnected
                      ? 'Mọi chi tiêu, tất toán và thông báo được đồng bộ tức thì giữa các thiết bị thành viên.'
                      : 'Dữ liệu được lưu an toàn trên máy. Kết nối Firebase để bật đồng bộ đa thiết bị và thông báo nhóm.'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Notification message */}
            {statusMessage && (
              <View
                style={[
                  styles.msgBox,
                  {
                    backgroundColor: statusMessage.isError
                      ? 'rgba(239, 68, 68, 0.12)'
                      : 'rgba(16, 185, 129, 0.12)',
                    borderColor: statusMessage.isError
                      ? 'rgba(239, 68, 68, 0.3)'
                      : 'rgba(16, 185, 129, 0.3)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.msgText,
                    { color: statusMessage.isError ? '#EF4444' : '#10B981' },
                  ]}
                >
                  {statusMessage.text}
                </Text>
              </View>
            )}

            {/* Quick JSON paste accordion */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.fieldLabel, { color: currentTheme.textMuted }]}>
                CẤU HÌNH DỰ ÁN FIREBASE
              </Text>
              <TouchableOpacity
                onPress={() => setShowJsonPaste(!showJsonPaste)}
                style={styles.pasteToggleBtn}
                activeOpacity={0.7}
              >
                <ClipboardPaste size={12} color="#38BDF8" style={{ marginRight: 4 }} />
                <Text style={styles.pasteToggleText}>
                  {showJsonPaste ? 'Ẩn dán JSON' : 'Dán nhanh mã JSON'}
                </Text>
              </TouchableOpacity>
            </View>

            {showJsonPaste && (
              <View style={[styles.pasteContainer, { backgroundColor: currentTheme.inputBg, borderColor: currentTheme.cardBorder }]}>
                <Text style={[styles.pasteTip, { color: currentTheme.textSub }]}>
                  Dán đoạn mã cấu hình sao chép từ Firebase Console (Project Settings ➜ Web App):
                </Text>
                <TextInput
                  style={[styles.jsonInput, { color: currentTheme.text }]}
                  placeholder={`const firebaseConfig = {\n  apiKey: "...",\n  projectId: "...",\n  appId: "..."\n};`}
                  placeholderTextColor={currentTheme.textMuted}
                  multiline
                  numberOfLines={4}
                  value={pasteJsonInput}
                  onChangeText={setPasteJsonInput}
                />
                <TouchableOpacity
                  style={[styles.parseBtn, { backgroundColor: '#38BDF8' }]}
                  onPress={handleParseJson}
                  activeOpacity={0.8}
                >
                  <Sparkles size={14} color="#000000" style={{ marginRight: 6 }} />
                  <Text style={styles.parseBtnText}>Tự động nhận diện</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Config Input Fields */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: currentTheme.textSub }]}>API Key *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: currentTheme.inputBg,
                    color: currentTheme.text,
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
                placeholder="AIzaSy..."
                placeholderTextColor={currentTheme.textMuted}
                value={apiKey}
                onChangeText={setApiKey}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: currentTheme.textSub }]}>Project ID *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: currentTheme.inputBg,
                    color: currentTheme.text,
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
                placeholder="my-expense-app"
                placeholderTextColor={currentTheme.textMuted}
                value={projectId}
                onChangeText={setProjectId}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: currentTheme.textSub }]}>App ID *</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: currentTheme.inputBg,
                    color: currentTheme.text,
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
                placeholder="1:123456789:web:abcdef..."
                placeholderTextColor={currentTheme.textMuted}
                value={appId}
                onChangeText={setAppId}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: currentTheme.textSub }]}>Auth Domain (Tùy chọn)</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: currentTheme.inputBg,
                    color: currentTheme.text,
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
                placeholder={`${projectId ? projectId + '.firebaseapp.com' : 'my-app.firebaseapp.com'}`}
                placeholderTextColor={currentTheme.textMuted}
                value={authDomain}
                onChangeText={setAuthDomain}
                autoCapitalize="none"
              />
            </View>

            {/* Actions */}
            <TouchableOpacity
              style={[
                styles.saveBtn,
                { backgroundColor: currentTheme.buttonBg, opacity: isSaving ? 0.7 : 1 },
              ]}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              <Check size={16} color={currentTheme.buttonText} style={{ marginRight: 8 }} />
              <Text style={[styles.saveBtnText, { color: currentTheme.buttonText }]}>
                {isSaving ? 'Đang kết nối...' : 'Lưu & Kích hoạt Đồng bộ'}
              </Text>
            </TouchableOpacity>

            {isCloudConnected && (
              <TouchableOpacity
                style={[
                  styles.syncBtn,
                  {
                    backgroundColor: isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)',
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
                onPress={handleManualSync}
                disabled={isSyncing}
                activeOpacity={0.8}
              >
                <RefreshCw size={15} color={currentTheme.text} style={{ marginRight: 8 }} />
                <Text style={[styles.syncBtnText, { color: currentTheme.text }]}>
                  {isSyncing ? 'Đang tải dữ liệu lên...' : 'Đồng bộ toàn bộ dữ liệu lên Cloud'}
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '88%',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  cloudBead: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  statusBanner: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  statusSubtitle: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  msgBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 14,
  },
  msgText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  pasteToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
  },
  pasteToggleText: {
    fontSize: 11,
    color: '#38BDF8',
    fontWeight: '600',
  },
  pasteContainer: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  pasteTip: {
    fontSize: 11,
    marginBottom: 8,
  },
  jsonInput: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    borderWidth: 0,
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    marginBottom: 10,
    minHeight: 80,
  },
  parseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
  },
  parseBtnText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 12,
    marginBottom: 10,
  },
  saveBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  syncBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
