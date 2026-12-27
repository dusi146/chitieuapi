import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Transaction,
  SettlementRecord,
  UserProfile,
  CategoryId,
  AppNotification,
  ThemeMode,
  ExpenseGroup,
  DebtTransfer,
  SplitType,
} from '../types';
import { DEFAULT_USERS, AUTH_ACCOUNTS, THEME_PALETTES } from '../constants/theme';
import { formatVND } from '../utils/format';
import { registerForDeviceNotificationsAsync, sendDeviceNotification } from '../utils/notifications';
import {
  FirebaseConfig,
  loadStoredFirebaseConfig,
  saveFirebaseConfig,
  isValidFirebaseConfig,
} from '../config/firebase';
import {
  subscribeToCloudTransactions,
  subscribeToCloudGroup,
  subscribeToCloudNotifications,
  subscribeToCloudSettlements,
  cloudSaveTransaction,
  cloudDeleteTransaction,
  cloudUpdateGroup,
  cloudSaveSettlement,
  cloudBroadcastNotification,
  cloudSyncInitialData,
  cloudFindGroupByInviteCode,
  cloudSaveUserProfile,
  subscribeToCloudUsers,
} from '../services/firebaseService';

interface DebtCalculation {
  debtorId: string;
  creditorId: string;
  debtorName: string;
  creditorName: string;
  amount: number;
  isBalanced: boolean;
}

interface ExpenseContextType {
  currentUser: UserProfile | null;
  lastLoggedInUid: string;
  transactions: Transaction[];
  settlements: SettlementRecord[];
  users: { [id: string]: UserProfile };
  currentGroup: ExpenseGroup;
  totalSpent: number;
  userASpent: number;
  userBSpent: number;
  debt: DebtCalculation;
  memberStats: { [uid: string]: { spent: number; fairShare: number; net: number } };
  debtTransfers: DebtTransfer[];
  isLoading: boolean;
  themeMode: ThemeMode;
  currentTheme: typeof THEME_PALETTES.dark;
  activeNotification: AppNotification | null;
  isCloudConnected: boolean;
  firebaseConfig: FirebaseConfig | null;
  updateFirebaseConfig: (config: FirebaseConfig) => Promise<boolean>;
  syncLocalToCloud: () => Promise<boolean>;
  login: (uid: string, pass: string) => Promise<boolean>;
  register: (uid: string, pass: string, name: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  addTransaction: (data: {
    amount: number;
    title: string;
    category: CategoryId;
    splitType?: SplitType;
    splitAmong?: string[];
    note?: string;
  }) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateTransaction: (id: string, updated: Partial<Transaction>) => Promise<void>;
  settleCycle: (cycleName?: string) => Promise<SettlementRecord | null>;
  updateUserProfile: (userId: string, data: Partial<UserProfile>) => Promise<void>;
  changePassword: (oldPass: string, newPass: string) => Promise<{ success: boolean; message: string }>;
  toggleBiometric: (enabled: boolean) => Promise<void>;
  getStoredPassword: (uid: string) => Promise<string>;
  createGroup: (name: string) => Promise<ExpenseGroup>;
  joinGroupByCode: (code: string) => Promise<{ success: boolean; message: string }>;
  approveMember: (applicantUid: string) => Promise<{ success: boolean; message: string }>;
  rejectMember: (applicantUid: string) => Promise<{ success: boolean; message: string }>;
  kickMember: (targetUid: string) => Promise<{ success: boolean; message: string }>;
  broadcastNotification: (tag: string, title: string, message: string) => void;
  dismissNotification: () => void;
  clearAllData: () => Promise<void>;
}

const STORAGE_KEYS = {
  TRANSACTIONS: '@chitieu_transactions_v4',
  SETTLEMENTS: '@chitieu_settlements_v4',
  USERS: '@chitieu_users_v4',
  CURRENT_USER_UID: '@chitieu_current_uid_v4',
  THEME_MODE: '@chitieu_theme_mode_v4',
  PASSWORDS: '@chitieu_passwords_v4',
  GROUPS: '@chitieu_groups_v4',
};

const DEFAULT_GROUP: ExpenseGroup = {
  id: 'GRP-VIP-01',
  name: 'Nhóm Chi Tiêu VIP',
  hostUid: 'pdt146',
  memberUids: ['pdt146'],
  pendingUids: [],
  inviteCode: 'DUVANSI-8899',
  createdAt: Date.now() - 86400000 * 15,
};

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    amount: 180000,
    title: 'Lẩu bò cả nhóm',
    payerId: 'pdt146',
    category: 'food',
    date: Date.now() - 3600000 * 2,
    splitType: 'equal_group',
  },
  {
    id: 'tx-2',
    amount: 65000,
    title: 'Cà phê',
    payerId: 'nhp2006',
    category: 'party',
    date: Date.now() - 3600000 * 6,
    splitType: 'equal_group',
  },
  {
    id: 'tx-3',
    amount: 120000,
    title: 'Siêu thị đồ chung',
    payerId: 'pdt146',
    category: 'market',
    date: Date.now() - 86400000,
    splitType: 'equal_group',
  },
  {
    id: 'tx-4',
    amount: 350000,
    title: 'Tiền mạng Internet',
    payerId: 'nhp2006',
    category: 'bills',
    date: Date.now() - 86400000 * 2,
    splitType: 'equal_group',
  },
];

const SAMPLE_SETTLEMENTS: SettlementRecord[] = [
  {
    id: 'settle-sample-01',
    settledAt: Date.now() - 86400000 * 5,
    cycleName: 'Chu kỳ chi tiêu tuần trước',
    totalSpent: 960000,
    userASpent: 580000,
    userBSpent: 380000,
    payerId: 'nhp2006',
    receiverId: 'pdt146',
    debtAmount: 100000,
    transactionCount: 3,
    transfers: [
      {
        fromUid: 'nhp2006',
        toUid: 'pdt146',
        amount: 100000,
      },
    ],
    membersSummary: {
      pdt146: { spent: 580000, net: 100000 },
      nhp2006: { spent: 380000, net: -100000 },
    },
    transactions: [
      {
        id: 'tx-hist-1',
        amount: 420000,
        title: 'Lẩu nướng cuối tuần',
        payerId: 'pdt146',
        category: 'food',
        date: Date.now() - 86400000 * 6,
        splitType: 'equal_group',
      },
      {
        id: 'tx-hist-2',
        amount: 160000,
        title: 'Gia vị & đồ khô siêu thị',
        payerId: 'pdt146',
        category: 'market',
        date: Date.now() - 86400000 * 7,
        splitType: 'equal_group',
      },
      {
        id: 'tx-hist-3',
        amount: 380000,
        title: 'Tiền điện nước sinh hoạt',
        payerId: 'nhp2006',
        category: 'bills',
        date: Date.now() - 86400000 * 7,
        splitType: 'equal_group',
      },
    ],
  },
];

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export const ExpenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [lastLoggedInUid, setLastLoggedInUid] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [users, setUsers] = useState<{ [id: string]: UserProfile }>(DEFAULT_USERS);
  const [customPasswords, setCustomPasswords] = useState<{ [uid: string]: string }>({});
  const [currentGroup, setCurrentGroup] = useState<ExpenseGroup>(DEFAULT_GROUP);
  const [themeMode, setThemeState] = useState<ThemeMode>('dark');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeNotification, setActiveNotification] = useState<AppNotification | null>(null);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [firebaseConfigState, setFirebaseConfigState] = useState<FirebaseConfig | null>(null);

  // Load state from AsyncStorage & Firebase Config
  useEffect(() => {
    const loadState = async () => {
      try {
        const storedTx = await AsyncStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
        const storedSettlements = await AsyncStorage.getItem(STORAGE_KEYS.SETTLEMENTS);
        const storedUsers = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
        const storedUid = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_USER_UID);
        const storedTheme = await AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE);
        const storedPasswords = await AsyncStorage.getItem(STORAGE_KEYS.PASSWORDS);
        const storedGroup = await AsyncStorage.getItem(STORAGE_KEYS.GROUPS);

        // Check Firebase config
        try {
          const storedFb = await loadStoredFirebaseConfig();
          if (storedFb && isValidFirebaseConfig(storedFb)) {
            setFirebaseConfigState(storedFb);
            setIsCloudConnected(true);
          }
        } catch (fbErr) {
          console.warn('Could not load stored Firebase config:', fbErr);
        }

        if (storedPasswords) {
          try {
            setCustomPasswords(JSON.parse(storedPasswords));
          } catch {}
        }

        let effectiveUsers = DEFAULT_USERS;
        if (storedUsers) {
          try {
            const parsed = JSON.parse(storedUsers);
            effectiveUsers = { ...DEFAULT_USERS, ...parsed };
            setUsers(effectiveUsers);
          } catch {
            setUsers(DEFAULT_USERS);
          }
        } else {
          setUsers(DEFAULT_USERS);
        }

        if (storedGroup) {
          try {
            setCurrentGroup(JSON.parse(storedGroup));
          } catch {
            setCurrentGroup(DEFAULT_GROUP);
          }
        } else {
          setCurrentGroup(DEFAULT_GROUP);
        }

        if (storedTx) {
          setTransactions(JSON.parse(storedTx));
        } else {
          setTransactions([]);
        }

        if (storedSettlements && JSON.parse(storedSettlements).length > 0) {
          setSettlements(JSON.parse(storedSettlements));
        } else {
          setSettlements([]);
        }

        if (storedTheme) {
          setThemeState(storedTheme as ThemeMode);
        }

        if (storedUid && effectiveUsers[storedUid]) {
          setCurrentUser(effectiveUsers[storedUid]);
          setLastLoggedInUid(storedUid);
        } else {
          setCurrentUser(null);
          setLastLoggedInUid('');
        }
      } catch (err) {
        console.warn('Error loading storage, fallback:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadState();
    registerForDeviceNotificationsAsync();
  }, []);

  // Real-time Cloud Synchronization Listeners
  useEffect(() => {
    if (!isCloudConnected || !currentGroup.id) return;

    // 1. Transactions subscription - Cloud is the source of truth for group transactions
    const unsubTx = subscribeToCloudTransactions(currentGroup.id, (cloudTxs) => {
      if (cloudTxs) {
        const sorted = [...cloudTxs].sort((a, b) => b.date - a.date);
        setTransactions(sorted);
        AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(sorted)).catch(() => {});
      }
    });

    // 2. Group metadata subscription
    const unsubGroup = subscribeToCloudGroup(currentGroup.id, (cloudGroup) => {
      if (cloudGroup) {
        setCurrentGroup(cloudGroup);
        AsyncStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(cloudGroup)).catch(() => {});
      }
    });

    // 3. Settlements subscription
    const unsubSettlements = subscribeToCloudSettlements(currentGroup.id, (cloudSettlements) => {
      if (cloudSettlements && cloudSettlements.length > 0) {
        setSettlements(cloudSettlements);
        AsyncStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(cloudSettlements)).catch(() => {});
      }
    });

    // 4. Group Notifications subscription
    const unsubNotif = subscribeToCloudNotifications(
      currentGroup.id,
      currentUser?.uid || '',
      (notif) => {
        setActiveNotification(notif);
        sendDeviceNotification(`[${notif.tag}] ${notif.title}`, notif.message);
      }
    );

    // 5. User Profiles subscription (sync avatars, names, banks across devices)
    const unsubUsers = subscribeToCloudUsers((cloudUsersMap) => {
      if (cloudUsersMap && Object.keys(cloudUsersMap).length > 0) {
        setUsers((prev) => {
          const merged = { ...prev, ...cloudUsersMap };
          AsyncStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(merged)).catch(() => {});
          return merged;
        });
        if (currentUser?.uid && cloudUsersMap[currentUser.uid]) {
          setCurrentUser((prev) => (prev ? { ...prev, ...cloudUsersMap[currentUser.uid] } : null));
        }
      }
    });

    return () => {
      unsubTx?.();
      unsubGroup?.();
      unsubSettlements?.();
      unsubNotif?.();
      unsubUsers?.();
    };
  }, [isCloudConnected, currentGroup.id, currentUser?.uid]);

  const saveTransactions = async (newTx: Transaction[]) => {
    setTransactions(newTx);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(newTx));
    } catch (e) {
      console.error(e);
    }
  };

  const saveGroup = async (group: ExpenseGroup) => {
    setCurrentGroup(group);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(group));
      if (isCloudConnected && group.id) {
        await cloudUpdateGroup(group);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getStoredPassword = async (uid: string): Promise<string> => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.PASSWORDS);
      if (stored) {
        const map = JSON.parse(stored);
        if (map[uid]) return map[uid];
      }
    } catch {}
    return customPasswords[uid] || AUTH_ACCOUNTS[uid]?.password || '';
  };

  const login = async (uid: string, pass: string): Promise<boolean> => {
    let passwordsMap = customPasswords;
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.PASSWORDS);
      if (stored) {
        passwordsMap = { ...passwordsMap, ...JSON.parse(stored) };
        setCustomPasswords(passwordsMap);
      }
    } catch {}

    const validPassword = passwordsMap[uid] || AUTH_ACCOUNTS[uid]?.password;
    if (validPassword && validPassword === pass) {
      const user = users[uid] || DEFAULT_USERS[uid];
      setCurrentUser(user);
      setLastLoggedInUid(uid);
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER_UID, uid);
      return true;
    }
    return false;
  };

  const register = async (
    uid: string,
    pass: string,
    name: string
  ): Promise<{ success: boolean; message: string }> => {
    const cleanUid = uid.trim().toLowerCase();
    const cleanPass = pass.trim();
    const cleanName = name.trim();

    if (!cleanUid || !cleanPass || !cleanName) {
      return { success: false, message: 'Vui lòng điền đầy đủ thông tin' };
    }
    if (cleanUid.length < 3) {
      return { success: false, message: 'UID phải từ 3 ký tự trở lên' };
    }
    if (cleanPass.length < 4) {
      return { success: false, message: 'Mật khẩu phải từ 4 ký tự trở lên' };
    }
    if (users[cleanUid] || AUTH_ACCOUNTS[cleanUid]) {
      return { success: false, message: 'UID này đã có người sử dụng' };
    }

    const personalGroup: ExpenseGroup = {
      id: `GRP-${cleanUid}`,
      name: `Không gian của ${cleanName}`,
      hostUid: cleanUid,
      memberUids: [cleanUid],
      pendingUids: [],
      inviteCode: `DV-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: Date.now(),
    };

    const newUser: UserProfile = {
      id: cleanUid,
      uid: cleanUid,
      name: cleanName,
      shortName: cleanName.split(' ')[0] || cleanName,
      color: '#FFFFFF',
      bankName: 'MBBANK',
      bankAccount: '',
      avatar: cleanName.charAt(0).toUpperCase() || 'U',
      biometricEnabled: true,
      groupId: personalGroup.id,
    };

    const updatedUsers = { ...users, [cleanUid]: newUser };
    setUsers(updatedUsers);
    await AsyncStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));

    const updatedPasswords = { ...customPasswords, [cleanUid]: cleanPass };
    setCustomPasswords(updatedPasswords);
    await AsyncStorage.setItem(STORAGE_KEYS.PASSWORDS, JSON.stringify(updatedPasswords));

    // Save and switch to personal group with fresh empty transactions
    await saveGroup(personalGroup);
    setTransactions([]);
    setSettlements([]);
    await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
    await AsyncStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify([]));

    setCurrentUser(newUser);
    setLastLoggedInUid(cleanUid);
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER_UID, cleanUid);
    if (isCloudConnected) {
      await cloudSaveUserProfile(newUser);
    }

    broadcastNotification('ĐĂNG KÝ', `Chào mừng ${cleanName} tham gia hệ thống`, cleanUid);
    return { success: true, message: 'Đăng ký tài khoản thành công!' };
  };

  const changePassword = async (
    oldPass: string,
    newPass: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };
    const currentPass = await getStoredPassword(currentUser.uid);
    if (oldPass !== currentPass) {
      return { success: false, message: 'Mật khẩu hiện tại không chính xác' };
    }
    if (!newPass || newPass.trim().length < 4) {
      return { success: false, message: 'Mật khẩu mới phải từ 4 ký tự trở lên' };
    }
    const updated = { ...customPasswords, [currentUser.uid]: newPass.trim() };
    setCustomPasswords(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.PASSWORDS, JSON.stringify(updated));
    broadcastNotification('BẢO MẬT', 'Đã đổi mật khẩu thành công', currentUser.name);
    return { success: true, message: 'Đổi mật khẩu thành công' };
  };

  const toggleBiometric = async (enabled: boolean): Promise<void> => {
    if (!currentUser) return;
    await updateUserProfile(currentUser.uid, { biometricEnabled: enabled });
  };

  const logout = async () => {
    setCurrentUser(null);
    await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_USER_UID);
  };

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeState(mode);
    await AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, mode);
  };

  // Group operations
  const createGroup = async (name: string): Promise<ExpenseGroup> => {
    const host = currentUser?.uid || 'pdt146';
    const newGroup: ExpenseGroup = {
      id: `GRP-${Date.now().toString().slice(-4)}`,
      name: name.trim() || 'Nhóm Chi Tiêu VIP',
      hostUid: host,
      memberUids: [host],
      pendingUids: [],
      inviteCode: `DV-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: Date.now(),
    };
    await saveGroup(newGroup);
    broadcastNotification('NHÓM MỚI', `Đã tạo nhóm "${newGroup.name}"`, host);
    return newGroup;
  };

  const joinGroupByCode = async (code: string): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) return { success: false, message: 'Chưa đăng nhập' };
    const cleanCode = code.trim().toUpperCase();

    // Check if target is current group, default group, or cloud group
    let targetGroup: ExpenseGroup | null = null;
    if (cleanCode === currentGroup.inviteCode.toUpperCase()) {
      targetGroup = currentGroup;
    } else if (cleanCode === DEFAULT_GROUP.inviteCode.toUpperCase()) {
      targetGroup = DEFAULT_GROUP;
    } else {
      targetGroup = await cloudFindGroupByInviteCode(cleanCode);
    }

    if (!targetGroup) {
      return { success: false, message: 'Mã mời không tồn tại hoặc đã hết hạn' };
    }

    if (targetGroup.memberUids.includes(currentUser.uid)) {
      await saveGroup(targetGroup);
      return { success: true, message: `Bạn đã là thành viên của nhóm "${targetGroup.name}"` };
    }

    if (targetGroup.memberUids.length >= 10) {
      return { success: false, message: 'Nhóm đã đạt số lượng tối đa 10 người' };
    }

    if (targetGroup.pendingUids.includes(currentUser.uid)) {
      return { success: false, message: 'Yêu cầu của bạn đang chờ chủ nhóm duyệt' };
    }

    const updatedGroup: ExpenseGroup = {
      ...targetGroup,
      pendingUids: [...targetGroup.pendingUids, currentUser.uid],
    };
    await saveGroup(updatedGroup);
    if (isCloudConnected) {
      await cloudSaveUserProfile(currentUser);
    }

    broadcastNotification('YÊU CẦU MỚI', `${currentUser.name} vừa gửi yêu cầu tham gia nhóm`, currentUser.uid);
    return { success: true, message: 'Đã gửi yêu cầu tham gia! Vui lòng chờ chủ nhóm phê duyệt.' };
  };

  const approveMember = async (applicantUid: string): Promise<{ success: boolean; message: string }> => {
    if (!currentUser || currentUser.uid !== currentGroup.hostUid) {
      return { success: false, message: 'Chỉ chủ nhóm mới có quyền duyệt thành viên' };
    }

    if (currentGroup.memberUids.length >= 10) {
      return { success: false, message: 'Nhóm đã đạt tối đa 10 người, không thể duyệt thêm' };
    }

    const updatedGroup = {
      ...currentGroup,
      memberUids: [...currentGroup.memberUids.filter((u) => u !== applicantUid), applicantUid],
      pendingUids: currentGroup.pendingUids.filter((u) => u !== applicantUid),
    };
    await saveGroup(updatedGroup);

    const applicant = users[applicantUid]?.name || applicantUid;
    broadcastNotification('THÀNH VIÊN MỚI', `Chủ nhóm đã duyệt ${applicant} vào nhóm`, currentGroup.name);
    return { success: true, message: `Đã duyệt ${applicant} vào nhóm thành công!` };
  };

  const rejectMember = async (applicantUid: string): Promise<{ success: boolean; message: string }> => {
    if (!currentUser || currentUser.uid !== currentGroup.hostUid) {
      return { success: false, message: 'Chỉ chủ nhóm mới có quyền từ chối' };
    }

    const updatedGroup = {
      ...currentGroup,
      pendingUids: currentGroup.pendingUids.filter((u) => u !== applicantUid),
    };
    await saveGroup(updatedGroup);
    return { success: true, message: 'Đã từ chối yêu cầu tham gia' };
  };

  const kickMember = async (targetUid: string): Promise<{ success: boolean; message: string }> => {
    if (!currentUser || currentUser.uid !== currentGroup.hostUid) {
      return { success: false, message: 'Chỉ chủ nhóm mới có quyền xóa thành viên' };
    }
    if (targetUid === currentGroup.hostUid) {
      return { success: false, message: 'Chủ nhóm không thể tự kick chính mình' };
    }

    const updatedGroup = {
      ...currentGroup,
      memberUids: currentGroup.memberUids.filter((u) => u !== targetUid),
    };
    await saveGroup(updatedGroup);

    const kickedName = users[targetUid]?.name || targetUid;
    broadcastNotification('NHÓM', `${kickedName} đã được mời ra khỏi nhóm`, currentGroup.name);
    return { success: true, message: `Đã xóa ${kickedName} khỏi nhóm` };
  };

  // Broadcast notification (both in-app banner & phone system notification & cloud sync)
  const broadcastNotification = (tag: string, title: string, message: string) => {
    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title,
      message,
      tag: tag.toUpperCase(),
      timestamp: Date.now(),
      senderId: currentUser?.uid || 'pdt146',
      senderName: currentUser?.name || 'Thái',
    };
    setActiveNotification(notif);
    sendDeviceNotification(`[${tag.toUpperCase()}] ${title}`, message);

    if (isCloudConnected && currentGroup.id) {
      cloudBroadcastNotification(currentGroup.id, notif);
    }
  };

  const dismissNotification = () => {
    setActiveNotification(null);
  };

  // Add transaction
  const addTransaction = async (data: {
    amount: number;
    title: string;
    category: CategoryId;
    splitType?: SplitType;
    splitAmong?: string[];
    note?: string;
  }) => {
    if (!currentUser) return;

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      amount: data.amount,
      title: data.title,
      payerId: currentUser.uid,
      category: data.category,
      date: Date.now(),
      splitType: data.splitType || 'equal_group',
      splitAmong: data.splitAmong || currentGroup.memberUids,
      note: data.note,
    };

    const updated = [newTx, ...transactions];
    await saveTransactions(updated);

    if (isCloudConnected && currentGroup.id) {
      await cloudSaveTransaction(currentGroup.id, newTx);
    }

    broadcastNotification('CHI TIÊU', `${currentUser.name} vừa chi ${formatVND(data.amount)}`, data.title);
  };

  const deleteTransaction = async (id: string) => {
    const target = transactions.find((t) => t.id === id);
    const updated = transactions.filter((t) => t.id !== id);
    await saveTransactions(updated);

    if (isCloudConnected && currentGroup.id) {
      await cloudDeleteTransaction(currentGroup.id, id);
    }

    if (target) {
      broadcastNotification('HỦY CHI', `Đã xóa giao dịch ${formatVND(target.amount)}`, target.title);
    }
  };

  const updateTransaction = async (id: string, updated: Partial<Transaction>) => {
    const list = transactions.map((t) => (t.id === id ? { ...t, ...updated } : t));
    await saveTransactions(list);

    if (isCloudConnected && currentGroup.id) {
      const target = list.find((t) => t.id === id);
      if (target) {
        await cloudSaveTransaction(currentGroup.id, target);
      }
    }
  };

  // MULTI-MEMBER DEBT CALCULATION & TRANSFERS
  const activeMembers = currentGroup.memberUids && currentGroup.memberUids.length > 0
    ? currentGroup.memberUids
    : (currentUser ? [currentUser.uid] : []);

  const totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0);

  // Compute stats for each member
  const memberStats: { [uid: string]: { spent: number; fairShare: number; net: number } } = {};
  activeMembers.forEach((uid) => {
    memberStats[uid] = { spent: 0, fairShare: 0, net: 0 };
  });

  transactions.forEach((tx) => {
    if (memberStats[tx.payerId]) {
      memberStats[tx.payerId].spent += tx.amount;
    }
    const beneficiaries = tx.splitAmong && tx.splitAmong.length > 0
      ? tx.splitAmong.filter((u) => activeMembers.includes(u))
      : activeMembers;

    const count = Math.max(1, beneficiaries.length);
    const baseShare = Math.floor(tx.amount / count);
    const remainder = tx.amount - baseShare * count;

    beneficiaries.forEach((u, idx) => {
      if (memberStats[u]) {
        memberStats[u].fairShare += baseShare + (idx === 0 ? remainder : 0);
      }
    });
  });

  activeMembers.forEach((uid) => {
    memberStats[uid].net = memberStats[uid].spent - memberStats[uid].fairShare;
  });

  // Calculate Min-Cash-Flow Transfers
  const creditors: { uid: string; amount: number }[] = [];
  const debtors: { uid: string; amount: number }[] = [];

  activeMembers.forEach((uid) => {
    const net = memberStats[uid].net;
    if (net > 500) {
      creditors.push({ uid, amount: net });
    } else if (net < -500) {
      debtors.push({ uid, amount: -net });
    }
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const debtTransfers: DebtTransfer[] = [];
  let debtorIdx = 0;
  let creditorIdx = 0;

  while (debtorIdx < debtors.length && creditorIdx < creditors.length) {
    const d = debtors[debtorIdx];
    const c = creditors[creditorIdx];
    const minAmt = Math.min(d.amount, c.amount);

    if (minAmt > 0) {
      debtTransfers.push({
        fromUid: d.uid,
        toUid: c.uid,
        amount: Math.round(minAmt),
      });
      d.amount -= minAmt;
      c.amount -= minAmt;
    }

    if (d.amount <= 100) debtorIdx++;
    if (c.amount <= 100) creditorIdx++;
  }

  // 2-person legacy seesaw compatibility
  const userAId = activeMembers[0] || (currentUser?.uid || 'pdt146');
  const userBId = activeMembers[1] || '';
  const userA = users[userAId] || currentUser || DEFAULT_USERS['pdt146'];
  const userB = userBId ? (users[userBId] || { uid: userBId, name: userBId, avatar: 'U' }) : null;
  const userASpent = memberStats[userAId]?.spent || 0;
  const userBSpent = userBId && memberStats[userBId] ? memberStats[userBId].spent : 0;

  let debt: DebtCalculation;
  if (!userBId || activeMembers.length < 2) {
    debt = {
      debtorId: '',
      creditorId: '',
      debtorName: '',
      creditorName: '',
      amount: 0,
      isBalanced: true,
    };
  } else if (userASpent === userBSpent) {
    debt = {
      debtorId: '',
      creditorId: '',
      debtorName: '',
      creditorName: '',
      amount: 0,
      isBalanced: true,
    };
  } else if (userASpent > userBSpent) {
    const diff = Math.round((userASpent - userBSpent) / 2);
    debt = {
      debtorId: userBId,
      creditorId: userAId,
      debtorName: userB?.name || userBId,
      creditorName: userA?.name || userAId,
      amount: diff,
      isBalanced: diff === 0,
    };
  } else {
    const diff = Math.round((userBSpent - userASpent) / 2);
    debt = {
      debtorId: userAId,
      creditorId: userBId,
      debtorName: userA?.name || userAId,
      creditorName: userB?.name || userBId,
      amount: diff,
      isBalanced: diff === 0,
    };
  }

  // Settle cycle
  const settleCycle = async (cycleName?: string): Promise<SettlementRecord | null> => {
    if (transactions.length === 0) return null;

    const cycleTitle = cycleName || `Chu kỳ ngày ${new Date().toLocaleDateString('vi-VN')}`;
    const membersSummary: { [uid: string]: { spent: number; net: number } } = {};
    activeMembers.forEach((uid) => {
      membersSummary[uid] = {
        spent: memberStats[uid].spent,
        net: memberStats[uid].net,
      };
    });

    const totalTransferDebt = debtTransfers.reduce((sum, tr) => sum + tr.amount, 0);
    const primaryTransfer = debtTransfers[0];

    const newRecord: SettlementRecord = {
      id: `settle-${Date.now()}`,
      settledAt: Date.now(),
      cycleName: cycleTitle,
      totalSpent,
      userASpent,
      userBSpent,
      payerId: activeMembers.length > 2 ? (primaryTransfer?.fromUid || '') : debt.debtorId,
      receiverId: activeMembers.length > 2 ? (primaryTransfer?.toUid || '') : debt.creditorId,
      debtAmount: activeMembers.length > 2 ? totalTransferDebt : debt.amount,
      transactionCount: transactions.length,
      transactions: [...transactions],
      transfers: [...debtTransfers],
      membersSummary,
    };

    const updatedSettlements = [newRecord, ...settlements];
    setSettlements(updatedSettlements);
    await AsyncStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(updatedSettlements));
    await saveTransactions([]);

    if (isCloudConnected && currentGroup.id) {
      await cloudSaveSettlement(currentGroup.id, newRecord);
      // Remove settled transactions from cloud
      for (const t of transactions) {
        await cloudDeleteTransaction(currentGroup.id, t.id);
      }
    }

    broadcastNotification('TẤT TOÁN NHÓM', `Đã tất toán chu kỳ ${cycleTitle}`, currentGroup.name);
    return newRecord;
  };

  const updateFirebaseConfig = async (config: FirebaseConfig): Promise<boolean> => {
    const ok = await saveFirebaseConfig(config);
    if (ok) {
      setFirebaseConfigState(config);
      setIsCloudConnected(true);
      await cloudSyncInitialData(currentGroup, transactions, settlements);
      broadcastNotification('ĐÁM MÂY', 'Đã kết nối Firebase Cloud thành công!', 'Dữ liệu nhóm được đồng bộ real-time.');
      return true;
    }
    return false;
  };

  const syncLocalToCloud = async (): Promise<boolean> => {
    if (!isCloudConnected) return false;
    const ok = await cloudSyncInitialData(currentGroup, transactions, settlements);
    if (ok) {
      // Also upload all local users to cloud so names & avatars sync
      for (const u of Object.values(users)) {
        await cloudSaveUserProfile(u);
      }
      broadcastNotification('ĐỒNG BỘ', 'Đã tải toàn bộ dữ liệu cục bộ lên Firebase', currentGroup.name);
    }
    return ok;
  };

  const updateUserProfile = async (userId: string, data: Partial<UserProfile>) => {
    const updated = {
      ...users,
      [userId]: { ...users[userId], ...data },
    };
    setUsers(updated);
    if (currentUser?.uid === userId) {
      setCurrentUser(updated[userId]);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updated));
    if (isCloudConnected && updated[userId]) {
      await cloudSaveUserProfile(updated[userId]);
    }
  };

  const clearAllData = async () => {
    await AsyncStorage.clear();
    setTransactions([]);
    setSettlements([]);
    setUsers(DEFAULT_USERS);
    setCustomPasswords({});
    setCurrentGroup(DEFAULT_GROUP);
    setCurrentUser(null);
  };

  const currentTheme = THEME_PALETTES[themeMode] || THEME_PALETTES.dark;

  return (
    <ExpenseContext.Provider
      value={{
        currentUser,
        lastLoggedInUid,
        transactions,
        settlements,
        users,
        currentGroup,
        totalSpent,
        userASpent,
        userBSpent,
        debt,
        memberStats,
        debtTransfers,
        isLoading,
        themeMode,
        currentTheme,
        activeNotification,
        isCloudConnected,
        firebaseConfig: firebaseConfigState,
        updateFirebaseConfig,
        syncLocalToCloud,
        login,
        register,
        logout,
        setThemeMode,
        addTransaction,
        deleteTransaction,
        updateTransaction,
        settleCycle,
        updateUserProfile,
        changePassword,
        toggleBiometric,
        getStoredPassword,
        createGroup,
        joinGroupByCode,
        approveMember,
        rejectMember,
        kickMember,
        broadcastNotification,
        dismissNotification,
        clearAllData,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpense = () => {
  const context = useContext(ExpenseContext);
  if (!context) {
    throw new Error('useExpense must be used within an ExpenseProvider');
  }
  return context;
};
