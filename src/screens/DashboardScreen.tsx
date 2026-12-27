import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useExpense } from '../context/ExpenseContext';
import { LiquidSeesaw } from '../components/LiquidSeesaw';
import { UserAvatar } from '../components/UserAvatar';
import { formatVND, formatDate } from '../utils/format';
import { ActiveTab } from '../types';

interface DashboardScreenProps {
  onOpenSettleModal: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onOpenSettleModal,
  onNavigateTab,
}) => {
  const {
    totalSpent,
    users,
    transactions,
    currentUser,
    currentTheme,
    currentGroup,
    memberStats,
  } = useExpense();

  const myUid = currentUser?.uid || 'pdt146';
  const mySpent = memberStats[myUid]?.spent || 0;
  const recentTransactions = transactions.slice(0, 4);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: currentTheme.bg }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.appTitle, { color: currentTheme.text }]}>CHI TIÊU</Text>
          <Text style={[styles.appSubtitle, { color: currentTheme.textMuted }]}>
            {currentGroup?.name || 'Sổ chi tiêu'} • {currentGroup?.memberUids?.length || 1} thành viên
          </Text>
        </View>

        {/* User Identity Bead */}
        <View
          style={[
            styles.userBeadPill,
            { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder },
          ]}
        >
          <UserAvatar
            avatar={currentUser?.avatar}
            name={currentUser?.name}
            size={24}
            isHost={currentUser?.uid === currentGroup?.hostUid}
            backgroundColor={currentTheme.buttonBg}
            textColor={currentTheme.buttonText}
            style={{ marginRight: 8 }}
          />
          <Text style={[styles.userNameText, { color: currentTheme.text }]}>
            {currentUser?.name || 'Thái'}
          </Text>
        </View>
      </View>

      {/* Cán Cân Bi Tròn */}
      <LiquidSeesaw
        onSettlePress={onOpenSettleModal}
        onInvitePress={() => onNavigateTab('vault')}
      />

      {/* 2 Clean Stat Cards */}
      <View style={styles.statsGrid}>
        <View
          style={[
            styles.statCard,
            { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder },
          ]}
        >
          <Text style={[styles.statLabel, { color: currentTheme.textMuted }]}>TỔNG CHI</Text>
          <Text style={[styles.statValue, { color: currentTheme.text }]}>
            {formatVND(totalSpent)}
          </Text>
          <Text style={[styles.statSub, { color: currentTheme.textMuted }]}>Chu kỳ này</Text>
        </View>

        <View
          style={[
            styles.statCard,
            {
              backgroundColor: currentTheme.buttonBg,
              borderColor: currentTheme.buttonBg,
            },
          ]}
        >
          <Text style={[styles.statLabel, { color: currentTheme.buttonText, opacity: 0.7 }]}>
            TÔI ĐÃ CHI
          </Text>
          <Text style={[styles.statValue, { color: currentTheme.buttonText }]}>
            {formatVND(mySpent)}
          </Text>
          <Text style={[styles.statSub, { color: currentTheme.buttonText, opacity: 0.6 }]}>
            {totalSpent > 0 ? Math.round((mySpent / totalSpent) * 100) : 0}% tổng chi tiêu
          </Text>
        </View>
      </View>

      {/* Recent Activity Header */}
      <View style={styles.recentHeader}>
        <Text style={[styles.sectionTitle, { color: currentTheme.textMuted }]}>GIAO DỊCH GẦN ĐÂY</Text>
        <TouchableOpacity
          style={styles.seeAllBtn}
          onPress={() => onNavigateTab('ledger')}
          activeOpacity={0.7}
        >
          <Text style={[styles.seeAllText, { color: currentTheme.textMuted }]}>Tất cả</Text>
          <ChevronRight size={13} color={currentTheme.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Transaction List */}
      {recentTransactions.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
          <Text style={[styles.emptyText, { color: currentTheme.textMuted }]}>
            Chưa có giao dịch trong chu kỳ này
          </Text>
        </View>
      ) : (
        recentTransactions.map((tx) => {
          const payer = users[tx.payerId] || { name: tx.payerId, avatar: tx.payerId[0]?.toUpperCase() };
          return (
            <View
              key={tx.id}
              style={[
                styles.txItem,
                { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder },
              ]}
            >
              <UserAvatar
                avatar={payer?.avatar}
                name={payer?.name}
                size={34}
                isHost={tx.payerId === currentGroup?.hostUid}
                backgroundColor={currentTheme.inputBg}
                textColor={currentTheme.text}
                style={{ marginRight: 12 }}
              />

              <View style={styles.txContent}>
                <Text style={[styles.txTitle, { color: currentTheme.text }]} numberOfLines={1}>
                  {tx.title}
                </Text>
                <Text style={[styles.txMeta, { color: currentTheme.textMuted }]}>
                  {payer?.name} • {formatDate(tx.date)}
                </Text>
              </View>

              <Text style={[styles.txAmount, { color: currentTheme.text }]}>
                {formatVND(tx.amount)}
              </Text>
            </View>
          );
        })
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 4,
  },
  appTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },
  appSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  userBeadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 12,
    borderRadius: 9999,
  },
  userBead: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  userBeadText: {
    fontSize: 11,
    fontWeight: '900',
  },
  userNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '900',
    marginVertical: 4,
    letterSpacing: -0.3,
  },
  statSub: {
    fontSize: 10,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 11,
    fontWeight: '600',
  },
  txItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 10,
  },
  txBead: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  txBeadText: {
    fontSize: 13,
    fontWeight: '800',
  },
  txContent: {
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
  txAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    borderRadius: 20,
    borderWidth: 1,
  },
  emptyText: {
    fontSize: 12,
  },
});
