import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Trash2 } from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { THEME, CATEGORIES } from '../constants/theme';
import { useExpense } from '../context/ExpenseContext';
import { formatVND, formatDate } from '../utils/format';
import { UserAvatar } from '../components/UserAvatar';
import { Transaction } from '../types';

export const LedgerScreen: React.FC = () => {
  const { transactions, deleteTransaction, users, currentGroup, currentUser, currentTheme, themeMode } = useExpense();
  const isLight = themeMode === 'light';
  const [filterUser, setFilterUser] = useState<string>('all');

  const groupMembers = (currentGroup?.memberUids || [])
    .map((uid) => users[uid] || { id: uid, uid, name: uid, shortName: uid, color: '#FFF', avatar: 'U' })
    .filter(Boolean);

  const filteredList = transactions.filter((tx) => {
    if (filterUser === 'all') return true;
    return tx.payerId === filterUser;
  });

  const handleDelete = async (tx: Transaction) => {
    if (tx.payerId !== currentUser?.uid) {
      if (Platform.OS === 'web') {
        alert('Chỉ người chi tiền mới có quyền xóa giao dịch này.');
      } else {
        Alert.alert('Không thể xóa', 'Chỉ người đã chi khoản này mới có quyền xóa giao dịch.');
      }
      return;
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && isEnrolled) {
        const auth = await LocalAuthentication.authenticateAsync({
          promptMessage: `Xác thực vân tay để xóa khoản "${tx.title}"`,
          fallbackLabel: 'Hủy',
        });
        if (!auth.success) {
          return;
        }
      } else {
        const confirmed = await new Promise<boolean>((resolve) => {
          if (Platform.OS === 'web' && typeof window !== 'undefined' && window.confirm) {
            resolve(window.confirm(`Xóa khoản chi "${tx.title}"?`));
          } else {
            Alert.alert('Xác nhận xóa', `Xóa khoản chi "${tx.title}"?`, [
              { text: 'Hủy', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Xóa', style: 'destructive', onPress: () => resolve(true) },
            ]);
          }
        });
        if (!confirmed) return;
      }

      await deleteTransaction(tx.id);
    } catch (err) {
      console.warn('Delete error:', err);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: currentTheme.text }]}>SỔ GIAO DỊCH</Text>
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        <TouchableOpacity
          style={[
            styles.filterPill,
            {
              backgroundColor: filterUser === 'all' ? currentTheme.buttonBg : currentTheme.card,
              borderColor: filterUser === 'all' ? currentTheme.buttonBg : currentTheme.cardBorder,
            },
          ]}
          onPress={() => setFilterUser('all')}
        >
          <Text
            style={[
              styles.filterText,
              {
                color: filterUser === 'all' ? currentTheme.buttonText : currentTheme.textSub,
                fontWeight: filterUser === 'all' ? '700' : '500',
              },
            ]}
          >
            Tất cả
          </Text>
        </TouchableOpacity>

        {groupMembers.map((user) => {
          const memberUid = user.uid || user.id;
          const isActive = filterUser === memberUid;
          return (
            <TouchableOpacity
              key={memberUid}
              style={[
                styles.filterPill,
                {
                  backgroundColor: isActive ? currentTheme.buttonBg : currentTheme.card,
                  borderColor: isActive ? currentTheme.buttonBg : currentTheme.cardBorder,
                },
              ]}
              onPress={() => setFilterUser(memberUid)}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color: isActive ? currentTheme.buttonText : currentTheme.textSub,
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {user.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Transaction List */}
      <ScrollView
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        {filteredList.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: currentTheme.textMuted }]}>Chưa có giao dịch</Text>
          </View>
        ) : (
          filteredList.map((tx) => {
            const payer = users[tx.payerId] || { name: tx.payerId, avatar: tx.payerId[0]?.toUpperCase() };
            const cat = CATEGORIES.find((c) => c.id === tx.category) || CATEGORIES[0];
            const groupSize = groupMembers.length || 1;
            const splitCount = tx.splitAmong && tx.splitAmong.length > 0
              ? tx.splitAmong.filter((u) => (currentGroup?.memberUids || []).includes(u)).length || groupSize
              : groupSize;
            const splitLabel = groupSize > 2
              ? (splitCount < groupSize ? `Chia ${splitCount}/${groupSize}` : `Chia đều ${groupSize} người`)
              : '';

            return (
              <View
                key={tx.id}
                style={[
                  styles.card,
                  { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder },
                ]}
              >
                {/* Circular Bead */}
                <UserAvatar
                  avatar={payer.avatar}
                  name={payer.name}
                  size={36}
                  isHost={tx.payerId === currentGroup?.hostUid}
                  backgroundColor={isLight ? 'rgba(0, 0, 0, 0.06)' : '#18181B'}
                  textColor={isLight ? '#0F172A' : '#FFFFFF'}
                  style={{ marginRight: 12 }}
                />

                {/* Content */}
                <View style={styles.cardCenter}>
                  <Text style={[styles.txTitle, { color: currentTheme.text }]}>{tx.title}</Text>
                  <Text style={[styles.txMeta, { color: currentTheme.textMuted }]} numberOfLines={1}>
                    {payer.name} • {cat.name}{splitLabel ? ` • ${splitLabel}` : ''} • {formatDate(tx.date)}
                  </Text>
                </View>

                {/* Right: Amount & Delete (Chỉ người chi mới có quyền xóa) */}
                <View style={styles.cardRight}>
                  <Text style={[styles.txAmount, { color: currentTheme.text }]}>{formatVND(tx.amount)}</Text>
                  {tx.payerId === currentUser?.uid && (
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(tx)}
                      activeOpacity={0.6}
                    >
                      <Trash2 size={14} color="#EF4444" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    marginBottom: 16,
    marginTop: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  filterPill: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 9999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
  },
  listContainer: {
    paddingBottom: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 10,
  },
  avatarBead: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  cardCenter: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  txTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  txMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  cardRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
  deleteBtn: {
    padding: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyTitle: {
    fontSize: 13,
    color: '#52525B',
  },
});
