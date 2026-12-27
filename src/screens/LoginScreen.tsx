import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint, Lock, User, ArrowRight, ShieldCheck, UserPlus, Sparkles } from 'lucide-react-native';
import { useExpense } from '../context/ExpenseContext';

interface LoginScreenProps {
  onLoginSuccess: (uid: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const { login, register, lastLoggedInUid, users, getStoredPassword } = useExpense();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [uid, setUid] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  // Register form state
  const [regUid, setRegUid] = useState<string>('');
  const [regName, setRegName] = useState<string>('');
  const [regPass, setRegPass] = useState<string>('');
  const [regConfirmPass, setRegConfirmPass] = useState<string>('');

  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Automatically request fingerprint on mount if a previous account exists
  useEffect(() => {
    if (lastLoggedInUid && authMode === 'login') {
      const timer = setTimeout(() => {
        handleBiometricAuth();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [lastLoggedInUid, authMode]);

  const handleLogin = async () => {
    const targetUid = uid.trim();
    const targetPass = password.trim();

    if (!targetUid || !targetPass) {
      setErrorMsg('Vui lòng nhập mã định danh (UID) và mật khẩu');
      return;
    }

    const success = await login(targetUid, targetPass);
    if (success) {
      setErrorMsg('');
      onLoginSuccess(targetUid);
    } else {
      setErrorMsg('Mã định danh hoặc mật khẩu không chính xác');
    }
  };

  const handleRegister = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!regUid.trim() || !regName.trim() || !regPass.trim()) {
      setErrorMsg('Vui lòng điền đầy đủ các mục');
      return;
    }
    if (regPass !== regConfirmPass) {
      setErrorMsg('Mật khẩu xác nhận không khớp');
      return;
    }

    const res = await register(regUid.trim(), regPass.trim(), regName.trim());
    if (res.success) {
      setSuccessMsg(res.message);
      setTimeout(() => {
        onLoginSuccess(regUid.trim());
      }, 800);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleBiometricAuth = async () => {
    try {
      if (!lastLoggedInUid) {
        setErrorMsg('Vui lòng đăng nhập hoặc đăng ký tài khoản lần đầu tiên trên thiết bị này.');
        return;
      }

      const targetUid = lastLoggedInUid;
      const userProfile = users[targetUid];

      if (userProfile && userProfile.biometricEnabled === false) {
        setErrorMsg('Đăng nhập sinh trắc học đã tắt. Vui lòng nhập mật khẩu.');
        return;
      }

      const pass = await getStoredPassword(targetUid);
      if (!pass) {
        setErrorMsg('Vui lòng đăng nhập bằng mật khẩu lần đầu tiên.');
        return;
      }

      if (Platform.OS === 'web') {
        await login(targetUid, pass);
        onLoginSuccess(targetUid);
        return;
      }

      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && isEnrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Xác thực Face ID / Vân tay DUVANSI',
          fallbackLabel: 'Nhập mật khẩu',
        });

        if (result.success) {
          await login(targetUid, pass);
          onLoginSuccess(targetUid);
          return;
        } else {
          setErrorMsg('Xác thực sinh trắc học không thành công.');
        }
      } else {
        setErrorMsg('Thiết bị chưa kích hoạt vân tay hoặc Face ID. Vui lòng nhập mật khẩu.');
      }
    } catch {
      setErrorMsg('Không thể xác thực sinh trắc học. Vui lòng nhập mật khẩu.');
    }
  };

  const isWeb = Platform.OS === 'web';
  const webGlassStyle: any = isWeb
    ? {
        backdropFilter: 'blur(40px) saturate(220%)',
        WebkitBackdropFilter: 'blur(40px) saturate(220%)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
      }
    : {};

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, webGlassStyle]}>
          {/* Logo Bead with specular ring */}
          <View style={styles.logoBead}>
            <Text style={styles.logoText}>QD</Text>
          </View>

          <Text style={styles.title}>DUVANSI VIP</Text>
          <Text style={styles.subtitle}>Sổ Chi Tiêu Nhóm Đồng Bộ Thời Gian Thực</Text>

          {/* Mode Switcher Pills */}
          <View style={styles.tabSwitcher}>
            <TouchableOpacity
              style={[styles.switchPill, authMode === 'login' && styles.switchPillActive]}
              onPress={() => {
                setAuthMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.switchPillText, authMode === 'login' && styles.switchPillTextActive]}>
                ĐĂNG NHẬP
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.switchPill, authMode === 'register' && styles.switchPillActive]}
              onPress={() => {
                setAuthMode('register');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.switchPillText, authMode === 'register' && styles.switchPillTextActive]}>
                ĐĂNG KÝ MỚI
              </Text>
            </TouchableOpacity>
          </View>

          {/* LOGIN FORM */}
          {authMode === 'login' ? (
            <>
              {/* UID Input */}
              <View style={styles.inputWrapper}>
                <User size={16} color="#71717A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mã định danh (UID)"
                  placeholderTextColor="#52525B"
                  value={uid}
                  onChangeText={(t) => {
                    setUid(t);
                    setErrorMsg('');
                  }}
                  autoCapitalize="none"
                />
              </View>

              {/* Password Input */}
              <View style={styles.inputWrapper}>
                <Lock size={16} color="#71717A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mật khẩu đăng nhập"
                  placeholderTextColor="#52525B"
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    setErrorMsg('');
                  }}
                  secureTextEntry
                />
              </View>

              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
              {successMsg ? <Text style={styles.successText}>{successMsg}</Text> : null}

              {/* Login Button */}
              <TouchableOpacity
                style={styles.loginBtn}
                onPress={handleLogin}
                activeOpacity={0.85}
              >
                <Text style={styles.loginBtnText}>ĐĂNG NHẬP HỆ THỐNG</Text>
                <ArrowRight size={15} color="#000000" style={{ marginLeft: 6 }} />
              </TouchableOpacity>

              {/* Biometric Button */}
              <TouchableOpacity
                style={styles.bioBtn}
                onPress={handleBiometricAuth}
                activeOpacity={0.8}
              >
                <Fingerprint size={18} color="#38BDF8" style={{ marginRight: 8 }} />
                <Text style={styles.bioBtnText}>VÂN TAY / FACE ID</Text>
              </TouchableOpacity>
            </>
          ) : (
            /* REGISTER FORM */
            <>
              {/* Desired UID */}
              <View style={styles.inputWrapper}>
                <User size={16} color="#71717A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mã UID mong muốn (VD: hoang99)"
                  placeholderTextColor="#52525B"
                  value={regUid}
                  onChangeText={(t) => {
                    setRegUid(t);
                    setErrorMsg('');
                  }}
                  autoCapitalize="none"
                />
              </View>

              {/* Full Name */}
              <View style={styles.inputWrapper}>
                <Sparkles size={16} color="#71717A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Họ và tên hiển thị"
                  placeholderTextColor="#52525B"
                  value={regName}
                  onChangeText={(t) => {
                    setRegName(t);
                    setErrorMsg('');
                  }}
                />
              </View>

              {/* Password */}
              <View style={styles.inputWrapper}>
                <Lock size={16} color="#71717A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mật khẩu (tối thiểu 4 ký tự)"
                  placeholderTextColor="#52525B"
                  value={regPass}
                  onChangeText={(t) => {
                    setRegPass(t);
                    setErrorMsg('');
                  }}
                  secureTextEntry
                />
              </View>

              {/* Confirm Password */}
              <View style={styles.inputWrapper}>
                <Lock size={16} color="#71717A" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Xác nhận lại mật khẩu"
                  placeholderTextColor="#52525B"
                  value={regConfirmPass}
                  onChangeText={(t) => {
                    setRegConfirmPass(t);
                    setErrorMsg('');
                  }}
                  secureTextEntry
                />
              </View>

              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
              {successMsg ? <Text style={styles.successText}>{successMsg}</Text> : null}

              {/* Register Button */}
              <TouchableOpacity
                style={styles.loginBtn}
                onPress={handleRegister}
                activeOpacity={0.85}
              >
                <UserPlus size={16} color="#000000" style={{ marginRight: 6 }} />
                <Text style={styles.loginBtnText}>TẠO TÀI KHOẢN MỚI</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Official Production Footer */}
          <View style={styles.officialFooter}>
            <ShieldCheck size={12} color="#52525B" style={{ marginRight: 5 }} />
            <Text style={styles.officialFooterText}>BẢN PHÁT HÀNH CHÍNH THỨC V1.0</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(12, 14, 18, 0.85)',
    padding: 26,
    alignItems: 'center',
  },
  logoBead: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 11,
    color: '#71717A',
    marginTop: 4,
    marginBottom: 20,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  tabSwitcher: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 9999,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  switchPill: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9999,
  },
  switchPillActive: {
    backgroundColor: '#FFFFFF',
  },
  switchPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1,
  },
  switchPillTextActive: {
    color: '#000000',
    fontWeight: '900',
  },
  inputWrapper: {
    width: '100%',
    height: 50,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  successText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  loginBtn: {
    width: '100%',
    height: 50,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  loginBtnText: {
    color: '#000000',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  bioBtn: {
    width: '100%',
    height: 48,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    backgroundColor: 'rgba(56, 189, 248, 0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  bioBtnText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  officialFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    width: '100%',
    justifyContent: 'center',
  },
  officialFooterText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#52525B',
    letterSpacing: 1.2,
  },
});
