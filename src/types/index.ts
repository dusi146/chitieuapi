export type CategoryId = 'food' | 'rent' | 'market' | 'bills' | 'party' | 'travel' | 'other';

export interface CategoryItem {
  id: CategoryId;
  name: string;
  icon: string;
  color: string;
}

export interface UserProfile {
  id: string; // uid
  uid: string;
  name: string;
  shortName: string;
  color: string;
  bankName: string;
  bankAccount: string;
  avatar: string;
  biometricEnabled?: boolean;
  groupId?: string;
}

export interface ExpenseGroup {
  id: string;
  name: string;
  hostUid: string; // Chủ nhóm có quyền duyệt và kick
  memberUids: string[]; // Tối đa 10 người
  pendingUids: string[]; // Đang chờ chủ nhóm duyệt
  inviteCode: string;
  createdAt: number;
}

export type SplitType = '50_50' | '100_payer' | 'equal_group' | 'custom';

export interface Transaction {
  id: string;
  amount: number;
  title: string;
  payerId: string;
  category: CategoryId;
  date: number;
  splitType: SplitType;
  splitAmong?: string[]; // Danh sách uid chia tiền (mặc định toàn bộ nhóm)
  note?: string;
}

export interface DebtTransfer {
  fromUid: string;
  toUid: string;
  amount: number;
}

export interface SettlementRecord {
  id: string;
  settledAt: number;
  cycleName: string;
  totalSpent: number;
  userASpent?: number;
  userBSpent?: number;
  payerId?: string;
  receiverId?: string;
  debtAmount?: number;
  transactionCount: number;
  transactions: Transaction[];
  transfers?: DebtTransfer[];
  membersSummary?: { [uid: string]: { spent: number; net: number } };
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  tag: string;
  timestamp: number;
  senderId: string;
  senderName: string;
}

export type ActiveTab = 'dashboard' | 'ledger' | 'analytics' | 'vault';
export type ThemeMode = 'dark' | 'light' | 'titanium';
