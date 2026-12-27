import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  TrendingUp,
  Award,
  Users,
  Calendar,
  Layers,
  Activity,
  Sparkles,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react-native';
import { CATEGORIES } from '../constants/theme';
import { useExpense } from '../context/ExpenseContext';
import { formatVND, formatDate } from '../utils/format';
import { UserAvatar } from '../components/UserAvatar';

type TimeFilter = 'all' | 'month' | 'week';

export const AnalyticsScreen: React.FC = () => {
  const {
    transactions,
    totalSpent,
    users,
    currentGroup,
    currentUser,
    memberStats,
    currentTheme,
    themeMode,
  } = useExpense();

  const isLight = themeMode === 'light';
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');

  // Filter transactions by selected time range
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    if (timeFilter === 'week') {
      const oneWeekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
      return transactions.filter((t) => t.date >= oneWeekAgo);
    }
    if (timeFilter === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      return transactions.filter((t) => t.date >= startOfMonth);
    }
    return transactions;
  }, [transactions, timeFilter]);

  // Aggregate stats based on filtered transactions
  const activeTotal = useMemo(() => {
    return filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  const averagePerTx = filteredTransactions.length > 0
    ? Math.round(activeTotal / filteredTransactions.length)
    : 0;

  const highestTx = useMemo(() => {
    if (filteredTransactions.length === 0) return null;
    return [...filteredTransactions].sort((a, b) => b.amount - a.amount)[0];
  }, [filteredTransactions]);

  const activeMemberCount = Math.max(1, currentGroup?.memberUids?.length || 1);
  const fairSharePerMember = Math.round(activeTotal / activeMemberCount);

  // Category breakdown
  const categoryStats = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const catTxs = filteredTransactions.filter((t) => t.category === cat.id);
      const catTotal = catTxs.reduce((sum, t) => sum + t.amount, 0);
      const percent = activeTotal > 0 ? Math.round((catTotal / activeTotal) * 100) : 0;
      return {
        ...cat,
        total: catTotal,
        count: catTxs.length,
        percent,
      };
    })
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [filteredTransactions, activeTotal]);

  // Member contribution breakdown (dynamically computed for all group members)
  const memberContributions = useMemo(() => {
    const members = currentGroup?.memberUids || (currentUser ? [currentUser.uid] : []);
    const filteredFairShare: { [uid: string]: number } = {};
    members.forEach((uid) => {
      filteredFairShare[uid] = 0;
    });

    filteredTransactions.forEach((tx) => {
      const beneficiaries = tx.splitAmong && tx.splitAmong.length > 0
        ? tx.splitAmong.filter((u) => members.includes(u))
        : members;
      const count = Math.max(1, beneficiaries.length);
      const baseShare = Math.floor(tx.amount / count);
      const remainder = tx.amount - baseShare * count;
      beneficiaries.forEach((u, idx) => {
        filteredFairShare[u] = (filteredFairShare[u] || 0) + baseShare + (idx === 0 ? remainder : 0);
      });
    });

    return members
      .map((uid) => {
        const u = users[uid] || { name: uid, uid, avatar: 'U' };
        const memberTxs = filteredTransactions.filter((t) => t.payerId === uid);
        const spent = memberTxs.reduce((sum, t) => sum + t.amount, 0);
        const percent = activeTotal > 0 ? Math.round((spent / activeTotal) * 100) : 0;
        const net = timeFilter === 'all'
          ? (memberStats[uid]?.net ?? (spent - (filteredFairShare[uid] || 0)))
          : (spent - (filteredFairShare[uid] || 0));
        return {
          uid,
          user: u,
          spent,
          percent,
          count: memberTxs.length,
          net,
        };
      })
      .sort((a, b) => b.spent - a.spent);
  }, [currentGroup, users, currentUser, filteredTransactions, activeTotal, memberStats, timeFilter]);

  // Top 5 largest expenses
  const topExpenses = useMemo(() => {
    return [...filteredTransactions]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [filteredTransactions]);

  // Daily Spending Chart for the last 7 days
  const dailyChartData = useMemo(() => {
    const days: { label: string; dateStr: string; amount: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      const dayTotal = transactions
        .filter((t) => t.date >= dayStart && t.date < dayEnd)
        .reduce((sum, t) => sum + t.amount, 0);

      const dayName = i === 0 ? 'H.nay' : i === 1 ? 'H.qua' : `T${d.getDay() === 0 ? 'CN' : d.getDay() + 1}`;
      days.push({
        label: dayName,
        dateStr: `${d.getDate()}/${d.getMonth() + 1}`,
        amount: dayTotal,
      });
    }
    const maxAmount = Math.max(1, ...days.map((d) => d.amount));
    return { days, maxAmount };
  }, [transactions]);

  // Top category insight
  const topCategory = categoryStats[0];
  const topMember = memberContributions[0];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: currentTheme.bg }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Screen Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.headerTitle, { color: currentTheme.text }]}>PHÂN TÍCH TÀI CHÍNH</Text>
          <Text style={[styles.headerSub, { color: currentTheme.textMuted }]}>
            {currentGroup?.name || 'Sổ chi tiêu'} • {filteredTransactions.length} khoản chi
          </Text>
        </View>
      </View>

      {/* Time Range Filter Pills */}
      <View style={styles.filterPillsRow}>
        {[
          { id: 'all', label: 'Tất cả' },
          { id: 'month', label: 'Tháng này' },
          { id: 'week', label: '7 ngày qua' },
        ].map((f) => {
          const isActive = timeFilter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[
                styles.filterPill,
                {
                  backgroundColor: isActive ? currentTheme.buttonBg : currentTheme.card,
                  borderColor: isActive ? currentTheme.buttonBg : currentTheme.cardBorder,
                },
              ]}
              onPress={() => setTimeFilter(f.id as TimeFilter)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterPillText,
                  {
                    color: isActive ? currentTheme.buttonText : currentTheme.textMuted,
                    fontWeight: isActive ? '700' : '500',
                  },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 4 Financial KPI Summary Cards */}
      <View style={styles.kpiGrid}>
        {/* Total Spent */}
        <View style={[styles.kpiCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
          <View style={styles.kpiHeader}>
            <Text style={[styles.kpiLabel, { color: currentTheme.textMuted }]}>TỔNG CHI</Text>
            <Activity size={14} color="#38BDF8" />
          </View>
          <Text style={[styles.kpiValue, { color: currentTheme.text }]} numberOfLines={1}>
            {formatVND(activeTotal)}
          </Text>
          <Text style={[styles.kpiSub, { color: currentTheme.textMuted }]}>
            {filteredTransactions.length} giao dịch
          </Text>
        </View>

        {/* Average Per Transaction */}
        <View style={[styles.kpiCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
          <View style={styles.kpiHeader}>
            <Text style={[styles.kpiLabel, { color: currentTheme.textMuted }]}>TRUNG BÌNH</Text>
            <TrendingUp size={14} color="#10B981" />
          </View>
          <Text style={[styles.kpiValue, { color: currentTheme.text }]} numberOfLines={1}>
            {formatVND(averagePerTx)}
          </Text>
          <Text style={[styles.kpiSub, { color: currentTheme.textMuted }]}>Mỗi khoản chi</Text>
        </View>

        {/* Highest Single Expense */}
        <View style={[styles.kpiCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
          <View style={styles.kpiHeader}>
            <Text style={[styles.kpiLabel, { color: currentTheme.textMuted }]}>LỚN NHẤT</Text>
            <Award size={14} color="#F59E0B" />
          </View>
          <Text style={[styles.kpiValue, { color: currentTheme.text }]} numberOfLines={1}>
            {highestTx ? formatVND(highestTx.amount) : '0 đ'}
          </Text>
          <Text style={[styles.kpiSub, { color: currentTheme.textMuted }]} numberOfLines={1}>
            {highestTx ? highestTx.title : '-'}
          </Text>
        </View>

        {/* Fair Share Per Member */}
        <View style={[styles.kpiCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
          <View style={styles.kpiHeader}>
            <Text style={[styles.kpiLabel, { color: currentTheme.textMuted }]}>BÌNH QUÂN</Text>
            <Users size={14} color="#A855F7" />
          </View>
          <Text style={[styles.kpiValue, { color: currentTheme.text }]} numberOfLines={1}>
            {formatVND(fairSharePerMember)}
          </Text>
          <Text style={[styles.kpiSub, { color: currentTheme.textMuted }]}>
            / {activeMemberCount} người
          </Text>
        </View>
      </View>

      {/* Visual Spending Bar Chart (7 Days) */}
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Calendar size={15} color={currentTheme.text} style={{ marginRight: 6 }} />
            <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>TIẾN ĐỘ 7 NGÀY GẦN NHẤT</Text>
          </View>
          <Text style={[styles.chartPeakText, { color: currentTheme.textMuted }]}>
            Đỉnh: {formatVND(dailyChartData.maxAmount)}
          </Text>
        </View>

        <View style={styles.barChartContainer}>
          {dailyChartData.days.map((d, index) => {
            const heightPercent = Math.max(8, Math.round((d.amount / dailyChartData.maxAmount) * 100));
            const isPeak = d.amount > 0 && d.amount === dailyChartData.maxAmount;
            return (
              <View key={index} style={styles.barColumn}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${heightPercent}%`,
                        backgroundColor: isPeak
                          ? '#10B981'
                          : isLight
                          ? '#0F172A'
                          : '#FFFFFF',
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barLabel, { color: isPeak ? '#10B981' : currentTheme.textMuted }]}>
                  {d.label}
                </Text>
                <Text style={[styles.barDate, { color: currentTheme.textMuted }]}>
                  {d.dateStr}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Member Contribution Breakdown (100% Dynamic for All Members) */}
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Users size={15} color={currentTheme.text} style={{ marginRight: 6 }} />
            <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>TỶ LỆ ĐÓNG GÓP THÀNH VIÊN</Text>
          </View>
          <Text style={[styles.chartPeakText, { color: currentTheme.textMuted }]}>
            {memberContributions.length} thành viên
          </Text>
        </View>

        {memberContributions.length === 0 ? (
          <Text style={[styles.emptyHint, { color: currentTheme.textMuted }]}>Chưa có thành viên nào chi tiêu</Text>
        ) : (
          memberContributions.map((item, idx) => {
            const isHost = item.uid === currentGroup?.hostUid;
            const isMe = item.uid === currentUser?.uid;
            const isNetPositive = item.net >= 0;

            return (
              <View key={item.uid} style={[styles.memberRow, idx > 0 && styles.memberRowBorder]}>
                <UserAvatar
                  avatar={item.user.avatar}
                  name={item.user.name}
                  size={36}
                  isHost={isHost}
                  backgroundColor={isMe ? currentTheme.buttonBg : 'rgba(255, 255, 255, 0.08)'}
                  textColor={isMe ? currentTheme.buttonText : '#FFFFFF'}
                  style={{ marginRight: 10 }}
                />

                <View style={styles.memberMeta}>
                  <View style={styles.memberNameLine}>
                    <Text style={[styles.memberItemName, { color: currentTheme.text }]} numberOfLines={1}>
                      {item.user.name} {isMe ? '(Bạn)' : ''}
                    </Text>
                    <Text style={[styles.memberSpentAmount, { color: currentTheme.text }]}>
                      {formatVND(item.spent)}
                    </Text>
                  </View>

                  {/* Contribution Progress Bar */}
                  <View style={[styles.memberTrack, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)' }]}>
                    <View
                      style={[
                        styles.memberBar,
                        {
                          width: `${item.percent}%`,
                          backgroundColor: idx === 0 ? '#10B981' : idx === 1 ? '#38BDF8' : currentTheme.buttonBg,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.memberSubLine}>
                    <Text style={[styles.memberPctText, { color: currentTheme.textMuted }]}>
                      {item.percent}% tổng chi • {item.count} khoản
                    </Text>
                    <Text
                      style={[
                        styles.memberNetText,
                        { color: isNetPositive ? '#10B981' : '#F59E0B' },
                      ]}
                    >
                      {isNetPositive ? `Đã chi dư +${formatVND(item.net)}` : `Cần bù thêm -${formatVND(Math.abs(item.net))}`}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Category Distribution Deep-Dive */}
      <View style={[styles.sectionCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <PieChart size={15} color={currentTheme.text} style={{ marginRight: 6 }} />
            <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>CƠ CẤU CHI THEO DANH MỤC</Text>
          </View>
        </View>

        {categoryStats.length === 0 ? (
          <Text style={[styles.emptyHint, { color: currentTheme.textMuted }]}>Chưa có khoản chi nào</Text>
        ) : (
          categoryStats.map((cat) => (
            <View key={cat.id} style={styles.catItemRow}>
              <View style={styles.catHeaderLine}>
                <Text style={[styles.catNameText, { color: currentTheme.text }]}>{cat.name}</Text>
                <Text style={[styles.catAmountText, { color: currentTheme.text }]}>{formatVND(cat.total)}</Text>
              </View>

              <View style={[styles.catTrack, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)' }]}>
                <View
                  style={[
                    styles.catBar,
                    { width: `${cat.percent}%`, backgroundColor: currentTheme.buttonBg },
                  ]}
                />
              </View>

              <View style={styles.catMetaLine}>
                <Text style={[styles.catSubText, { color: currentTheme.textMuted }]}>
                  {cat.count} giao dịch
                </Text>
                <Text style={[styles.catSubText, { color: currentTheme.textMuted, fontWeight: '700' }]}>
                  {cat.percent}%
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Top 5 Highest Expenses */}
      {topExpenses.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: currentTheme.card, borderColor: currentTheme.cardBorder }]}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Layers size={15} color={currentTheme.text} style={{ marginRight: 6 }} />
              <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>TOP KHOẢN CHI LỚN NHẤT</Text>
            </View>
          </View>

          {topExpenses.map((tx, idx) => {
            const payer = users[tx.payerId] || { name: tx.payerId, avatar: 'U' };
            const isHost = tx.payerId === currentGroup?.hostUid;
            return (
              <View key={tx.id} style={[styles.topTxRow, idx > 0 && styles.topTxBorder]}>
                <View style={styles.topTxIndexCircle}>
                  <Text style={styles.topTxIndexText}>{idx + 1}</Text>
                </View>

                <View style={styles.topTxCenter}>
                  <Text style={[styles.topTxTitle, { color: currentTheme.text }]} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={[styles.topTxMeta, { color: currentTheme.textMuted }]}>
                    {payer.name} • {formatDate(tx.date)}
                  </Text>
                </View>

                <Text style={[styles.topTxAmount, { color: currentTheme.text }]}>
                  {formatVND(tx.amount)}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Smart Financial Insights Card */}
      <View
        style={[
          styles.insightCard,
          {
            backgroundColor: isLight ? 'rgba(56, 189, 248, 0.08)' : 'rgba(56, 189, 248, 0.05)',
            borderColor: isLight ? 'rgba(56, 189, 248, 0.25)' : 'rgba(56, 189, 248, 0.2)',
          },
        ]}
      >
        <View style={styles.insightHeader}>
          <Sparkles size={16} color="#38BDF8" style={{ marginRight: 6 }} />
          <Text style={[styles.insightTitle, { color: '#38BDF8' }]}>NHẬN ĐỊNH TÀI CHÍNH</Text>
        </View>
        <Text style={[styles.insightBody, { color: currentTheme.text }]}>
          {topCategory
            ? `• Danh mục tốn nhiều chi phí nhất là "${topCategory.name}" với ${topCategory.percent}% tổng ngân sách (${formatVND(topCategory.total)}).`
            : '• Chưa có đủ dữ liệu chi tiêu để phân tích.'}
        </Text>
        {topMember && (
          <Text style={[styles.insightBody, { color: currentTheme.text, marginTop: 4 }]}>
            • Thành viên chi trả năng nổ nhất là {topMember.user.name} với {topMember.percent}% tổng tiền ({formatVND(topMember.spent)}).
          </Text>
        )}
      </View>

      <View style={{ height: 110 }} />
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
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  filterPillsRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9999,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    minWidth: '47%',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  kpiSub: {
    fontSize: 11,
    marginTop: 3,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  chartPeakText: {
    fontSize: 11,
    fontWeight: '500',
  },
  barChartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    paddingTop: 10,
    paddingHorizontal: 4,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barTrack: {
    height: 80,
    width: 14,
    justifyContent: 'flex-end',
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    marginBottom: 6,
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  barDate: {
    fontSize: 9,
    marginTop: 1,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  memberRowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  memberMeta: {
    flex: 1,
  },
  memberNameLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  memberItemName: {
    fontSize: 13,
    fontWeight: '700',
  },
  memberSpentAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  memberTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 5,
  },
  memberBar: {
    height: '100%',
    borderRadius: 3,
  },
  memberSubLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberPctText: {
    fontSize: 11,
  },
  memberNetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  catItemRow: {
    marginBottom: 12,
  },
  catHeaderLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  catNameText: {
    fontSize: 13,
    fontWeight: '600',
  },
  catAmountText: {
    fontSize: 13,
    fontWeight: '700',
  },
  catTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  catBar: {
    height: '100%',
    borderRadius: 3,
  },
  catMetaLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  catSubText: {
    fontSize: 10,
  },
  topTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
  },
  topTxBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  topTxIndexCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  topTxIndexText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  topTxCenter: {
    flex: 1,
  },
  topTxTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  topTxMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  topTxAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  insightCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  insightTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  insightBody: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  emptyHint: {
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 12,
  },
});
