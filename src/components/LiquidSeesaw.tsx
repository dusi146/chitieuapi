import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, ScrollView, Image } from 'react-native';
import { ArrowRight, Users, Check, Crown, ArrowUpRight, UserPlus, QrCode } from 'lucide-react-native';
import { THEME, DEFAULT_USERS } from '../constants/theme';
import { useExpense } from '../context/ExpenseContext';
import { formatVND, isAvatarUrl, getAvatarInitial } from '../utils/format';
import { UserAvatar } from './UserAvatar';

interface LiquidSeesawProps {
  onSettlePress: () => void;
  onInvitePress?: () => void;
}

export const LiquidSeesaw: React.FC<LiquidSeesawProps> = ({ onSettlePress, onInvitePress }) => {
  const {
    users,
    currentGroup,
    currentUser,
    userASpent,
    userBSpent,
    debt,
    totalSpent,
    memberStats,
    debtTransfers,
    transactions,
    currentTheme,
    themeMode,
  } = useExpense();

  const activeMembers = currentGroup?.memberUids && currentGroup.memberUids.length > 0
    ? currentGroup.memberUids
    : (currentUser ? [currentUser.uid] : []);

  const isMultiMember = activeMembers.length > 2;
  const isSingleMember = activeMembers.length <= 1;

  const isWeb = Platform.OS === 'web';
  const isLight = themeMode === 'light';
  const cardBg = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(12, 14, 20, 0.75)';
  const cardBorder = isLight ? 'rgba(226, 232, 240, 0.95)' : 'rgba(255, 255, 255, 0.14)';

  const liquidGlassStyle: any = isWeb
    ? {
        backdropFilter: 'blur(36px) saturate(210%)',
        WebkitBackdropFilter: 'blur(36px) saturate(210%)',
        boxShadow: isLight
          ? '0 18px 45px -10px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(15, 23, 42, 0.03), inset 0 1px 1.5px rgba(255, 255, 255, 1)'
          : '0 24px 60px -12px rgba(0, 0, 0, 0.75), inset 0 1px 1.5px rgba(255, 255, 255, 0.18)',
      }
    : {};

  // 1. RENDER SINGLE-MEMBER SPACE (Clean slate, NO fake member!)
  if (isSingleMember) {
    const userAId = activeMembers[0] || (currentUser?.uid || 'pdt146');
    const userA = users[userAId] || currentUser || DEFAULT_USERS['pdt146'];

    return (
      <View style={[styles.card, liquidGlassStyle, { backgroundColor: cardBg, borderColor: cardBorder }]}>
        {/* Header Pill */}
        <View style={styles.topRow}>
          <View style={[styles.statusPill, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)', borderColor: currentTheme.cardBorder }]}>
            <View style={[styles.dot, { backgroundColor: '#38BDF8' }]} />
            <Text style={[styles.statusText, { color: currentTheme.text }]}>KHÔNG GIAN CÁ NHÂN</Text>
          </View>
          <Text style={[styles.countText, { color: currentTheme.textMuted }]}>{transactions.length} giao dịch</Text>
        </View>

        {/* 2 Circular Beads: User A + Invite Slot (No fake Phuc!) */}
        <View style={styles.usersRow}>
          {/* User A */}
          <View style={styles.userColumn}>
            <UserAvatar
              avatar={userA.avatar}
              name={userA.name}
              size={52}
              backgroundColor={isLight ? '#0F172A' : '#FFFFFF'}
              textColor={isLight ? '#FFFFFF' : '#000000'}
              style={{ marginBottom: 8 }}
            />
            <Text style={[styles.userName, { color: currentTheme.text }]}>{userA.name}</Text>
            <Text style={[styles.userAmount, { color: currentTheme.text }]}>{formatVND(userASpent)}</Text>
            <Text style={[styles.userPercent, { color: currentTheme.textMuted }]}>100%</Text>
          </View>

          {/* Center: Awaiting Member Pill */}
          <View style={styles.centerBox}>
            <View style={[styles.balancedPill, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)', borderColor: currentTheme.cardBorder }]}>
              <Text style={[styles.balancedText, { color: currentTheme.text }]}>1 Người</Text>
              <Text style={[styles.balancedSub, { color: currentTheme.textMuted }]}>Chờ bạn bè</Text>
            </View>
          </View>

          {/* Slot 2: Invite Member Placeholder */}
          <TouchableOpacity
            style={styles.userColumn}
            onPress={onInvitePress || onSettlePress}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.inviteAvatarPlaceholder,
                { borderColor: isLight ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.2)' },
              ]}
            >
              <UserPlus size={22} color={currentTheme.textMuted} />
            </View>
            <Text style={[styles.userName, { color: currentTheme.textMuted }]}>Mời bạn bè</Text>
            <Text style={[styles.userAmount, { color: currentTheme.textMuted }]}>0 đ</Text>
            <Text style={[styles.userPercent, { color: currentTheme.textMuted }]}>0%</Text>
          </TouchableOpacity>
        </View>

        {/* Minimalist Pebble Slider Track */}
        <View style={[styles.track, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)' }]}>
          <View style={[styles.fillA, { flex: 1, backgroundColor: currentTheme.buttonBg }]} />
        </View>

        {/* Invite Button */}
        <TouchableOpacity
          style={[styles.settleButton, { backgroundColor: currentTheme.buttonBg }]}
          onPress={onInvitePress || onSettlePress}
          activeOpacity={0.85}
        >
          <Text style={[styles.settleButtonText, { color: currentTheme.buttonText }]}>
            MỜI BẠN BÈ VÀO NHÓM (MÃ: {currentGroup?.inviteCode || 'DUVANSI'})
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 2. RENDER 2-PERSON SEESAW (When there are actually 2 members!)
  if (!isMultiMember) {
    const userAId = activeMembers[0];
    const userBId = activeMembers[1];
    const userA = users[userAId] || currentUser || DEFAULT_USERS['pdt146'];
    const userB = users[userBId] || { uid: userBId, name: userBId, avatar: 'U' };

    const total = userASpent + userBSpent;
    const percentA = total > 0 ? Math.round((userASpent / total) * 100) : 50;
    const percentB = 100 - percentA;

    return (
      <View style={[styles.card, liquidGlassStyle, { backgroundColor: cardBg, borderColor: cardBorder }]}>
        {/* Header Pill */}
        <View style={styles.topRow}>
          <View style={[styles.statusPill, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)', borderColor: currentTheme.cardBorder }]}>
            <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
            <Text style={[styles.statusText, { color: currentTheme.text }]}>CÁN CÂN CHI TIÊU</Text>
          </View>
          <Text style={[styles.countText, { color: currentTheme.textMuted }]}>{transactions.length} giao dịch</Text>
        </View>

        {/* 2 Circular Beads (Bi tròn) & Values */}
        <View style={styles.usersRow}>
          {/* User A */}
          <View style={styles.userColumn}>
            <UserAvatar
              avatar={userA.avatar}
              name={userA.name}
              size={52}
              backgroundColor={isLight ? '#0F172A' : '#FFFFFF'}
              textColor={isLight ? '#FFFFFF' : '#000000'}
              style={{ marginBottom: 8 }}
            />
            <Text style={[styles.userName, { color: currentTheme.text }]}>{userA.name}</Text>
            <Text style={[styles.userAmount, { color: currentTheme.text }]}>{formatVND(userASpent)}</Text>
            <Text style={[styles.userPercent, { color: currentTheme.textMuted }]}>{percentA}%</Text>
          </View>

          {/* Center Minimalist Debt Indicator */}
          <View style={styles.centerBox}>
            {debt.isBalanced ? (
              <View style={[styles.balancedPill, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)', borderColor: currentTheme.cardBorder }]}>
                <Text style={[styles.balancedText, { color: currentTheme.text }]}>50 / 50</Text>
                <Text style={[styles.balancedSub, { color: currentTheme.textMuted }]}>Cân bằng</Text>
              </View>
            ) : (
              <View style={styles.debtWrapper}>
                <Text style={[styles.debtLabel, { color: currentTheme.textMuted }]}>CẦN CHUYỂN</Text>
                <Text style={[styles.debtValue, { color: currentTheme.text }]}>{formatVND(debt.amount)}</Text>
                <View style={styles.directionRow}>
                  <Text style={[styles.directionName, { color: currentTheme.textMuted }]}>{debt.debtorName}</Text>
                  <ArrowRight size={11} color={currentTheme.textMuted} style={{ marginHorizontal: 4 }} />
                  <Text style={[styles.directionNameActive, { color: currentTheme.text }]}>{debt.creditorName}</Text>
                </View>
              </View>
            )}
          </View>

          {/* User B */}
          <View style={styles.userColumn}>
            <UserAvatar
              avatar={userB.avatar}
              name={userB.name}
              size={52}
              backgroundColor={isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)'}
              textColor={isLight ? '#0F172A' : '#A1A1AA'}
              style={{ marginBottom: 8 }}
            />
            <Text style={[styles.userName, { color: currentTheme.text }]}>{userB.name}</Text>
            <Text style={[styles.userAmount, { color: currentTheme.text }]}>{formatVND(userBSpent)}</Text>
            <Text style={[styles.userPercent, { color: currentTheme.textMuted }]}>{percentB}%</Text>
          </View>
        </View>

        {/* Minimalist Pebble Slider Track */}
        <View style={[styles.track, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)' }]}>
          <View style={[styles.fillA, { flex: Math.max(1, percentA), backgroundColor: currentTheme.buttonBg }]} />
          <View style={styles.beadDivider} />
          <View style={[styles.fillB, { flex: Math.max(1, percentB), backgroundColor: isLight ? '#94A3B8' : '#52525B' }]} />
        </View>

        {/* Minimalist White Pebble Button */}
        <TouchableOpacity
          style={[styles.settleButton, { backgroundColor: currentTheme.buttonBg }]}
          onPress={onSettlePress}
          activeOpacity={0.85}
        >
          <Text style={[styles.settleButtonText, { color: currentTheme.buttonText }]}>TẤT TOÁN & TẠO VIETQR</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 2. RENDER MULTI-MEMBER LIQUID ISLAND (3 TO 10 MEMBERS)
  const fairShare = activeMembers.length > 0 ? Math.round(totalSpent / activeMembers.length) : 0;

  return (
    <View style={[styles.card, liquidGlassStyle, { backgroundColor: cardBg, borderColor: cardBorder }]}>
      {/* Top Header */}
      <View style={styles.topRow}>
        <View style={[styles.statusPill, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)', borderColor: currentTheme.cardBorder }]}>
          <Users size={12} color="#38BDF8" style={{ marginRight: 5 }} />
          <Text style={[styles.statusText, { color: currentTheme.text }]}>{currentGroup.name.toUpperCase()}</Text>
        </View>
        <Text style={[styles.countText, { color: currentTheme.textMuted }]}>{activeMembers.length} thành viên • {transactions.length} GD</Text>
      </View>

      {/* Group Spending Overview */}
      <View style={[styles.multiOverviewRow, { borderBottomColor: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.06)' }]}>
        <View>
          <Text style={[styles.multiOverviewLabel, { color: currentTheme.textMuted }]}>TỔNG CHI TIÊU NHÓM</Text>
          <Text style={[styles.multiTotalText, { color: currentTheme.text }]}>{formatVND(totalSpent)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.multiOverviewLabel, { color: currentTheme.textMuted }]}>ĐỊNH MỨC / NGƯỜI</Text>
          <Text style={styles.multiFairText}>{formatVND(fairShare)}</Text>
        </View>
      </View>

      {/* Member Financial Position: 3-column grid for 3 members, horizontal carousel for 4+ */}
      <Text style={[styles.multiPebbleTitle, { color: currentTheme.textMuted, marginTop: 14 }]}>VỊ THẾ TÀI CHÍNH THÀNH VIÊN</Text>
      {activeMembers.length === 3 ? (
        <View style={styles.threeColGrid}>
          {activeMembers.map((uid) => {
            const member = users[uid] || { name: uid, uid, avatar: 'U' };
            const stats = memberStats[uid] || { spent: 0, fairShare: 0, net: 0 };
            const isNetPositive = stats.net > 500;
            const isNetNegative = stats.net < -500;
            const isHost = uid === currentGroup.hostUid;
            const isMe = uid === currentUser?.uid;

            return (
              <View
                key={uid}
                style={[
                  styles.memberPebbleCard,
                  styles.memberPebbleCardThree,
                  {
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.03)',
                    borderColor: isMe
                      ? (isLight ? 'rgba(15, 23, 42, 0.25)' : 'rgba(255, 255, 255, 0.28)')
                      : currentTheme.cardBorder,
                  },
                ]}
              >
                <View style={styles.pebbleAvatarWrapper}>
                  <UserAvatar
                    avatar={member.avatar}
                    name={member.name}
                    size={42}
                    isHost={isHost}
                    backgroundColor={isMe ? currentTheme.buttonBg : (isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)')}
                    textColor={isMe ? currentTheme.buttonText : currentTheme.text}
                  />
                </View>

                <Text style={[styles.pebbleName, { color: currentTheme.text }]} numberOfLines={1}>
                  {member.name}
                </Text>

                <Text style={[styles.pebblePaid, { color: currentTheme.textMuted }]} numberOfLines={1}>
                  {formatVND(stats.spent)}
                </Text>

                <View
                  style={[
                    styles.netChip,
                    isNetPositive && styles.netChipPos,
                    isNetNegative && styles.netChipNeg,
                  ]}
                >
                  <Text
                    style={[
                      styles.netChipText,
                      isNetPositive && styles.netChipTextPos,
                      isNetNegative && styles.netChipTextNeg,
                    ]}
                    numberOfLines={1}
                  >
                    {isNetPositive ? `+${formatVND(stats.net)}` : isNetNegative ? `${formatVND(stats.net)}` : 'Cân bằng'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pebblesScroll}
        >
          {activeMembers.map((uid) => {
            const member = users[uid] || { name: uid, uid, avatar: 'U' };
            const stats = memberStats[uid] || { spent: 0, fairShare: 0, net: 0 };
            const isNetPositive = stats.net > 500;
            const isNetNegative = stats.net < -500;
            const isHost = uid === currentGroup.hostUid;
            const isMe = uid === currentUser?.uid;

            return (
              <View
                key={uid}
                style={[
                  styles.memberPebbleCard,
                  {
                    backgroundColor: isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.03)',
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
              >
                <View style={styles.pebbleAvatarWrapper}>
                  <UserAvatar
                    avatar={member.avatar}
                    name={member.name}
                    size={44}
                    isHost={isHost}
                    backgroundColor={isMe ? currentTheme.buttonBg : (isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)')}
                    textColor={isMe ? currentTheme.buttonText : currentTheme.text}
                  />
                </View>

                <Text style={[styles.pebbleName, { color: currentTheme.text }]} numberOfLines={1}>
                  {member.name} {isMe && '(Bạn)'}
                </Text>

                <Text style={[styles.pebblePaid, { color: currentTheme.textMuted }]}>{formatVND(stats.spent)}</Text>

                <View
                  style={[
                    styles.netChip,
                    isNetPositive && styles.netChipPos,
                    isNetNegative && styles.netChipNeg,
                  ]}
                >
                  <Text
                    style={[
                      styles.netChipText,
                      isNetPositive && styles.netChipTextPos,
                      isNetNegative && styles.netChipTextNeg,
                    ]}
                  >
                    {isNetPositive ? `+${formatVND(stats.net)}` : isNetNegative ? `${formatVND(stats.net)}` : '0 đ (Cân)'}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Minimalist Multi-Debtor Plan */}
      {debtTransfers.length > 0 && (
        <View style={[styles.transfersPlanBox, { backgroundColor: isLight ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.02)', borderColor: currentTheme.cardBorder }]}>
          <Text style={[styles.transfersPlanTitle, { color: currentTheme.textMuted }]}>KẾ HOẠCH BÙ TIỀN TỐI ƯU</Text>
          {debtTransfers.slice(0, 3).map((item, index) => {
            const debtor = users[item.fromUid]?.name || item.fromUid;
            const creditor = users[item.toUid]?.name || item.toUid;
            return (
              <View key={index} style={styles.transferRow}>
                <Text style={styles.transferDebtor}>{debtor}</Text>
                <View style={styles.transferArrowWrapper}>
                  <ArrowRight size={10} color={currentTheme.textMuted} />
                </View>
                <Text style={styles.transferCreditor}>{creditor}</Text>
                <Text style={[styles.transferAmount, { color: currentTheme.text }]}>{formatVND(item.amount)}</Text>
              </View>
            );
          })}
          {debtTransfers.length > 3 && (
            <Text style={[styles.moreTransfersText, { color: currentTheme.textMuted }]}>
              +{debtTransfers.length - 3} khoản chuyển tiếp theo
            </Text>
          )}
        </View>
      )}

      {/* Settle Button */}
      <TouchableOpacity
        style={[styles.settleButton, { backgroundColor: currentTheme.buttonBg }]}
        onPress={onSettlePress}
        activeOpacity={0.85}
      >
        <Text style={[styles.settleButtonText, { color: currentTheme.buttonText }]}>TẤT TOÁN NHÓM & TẠO VIETQR</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 0,
    borderRadius: 32,
    borderWidth: 1,
    padding: 18,
    marginTop: 10,
    elevation: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  countText: {
    fontSize: 11,
    color: '#71717A',
    fontWeight: '600',
  },
  usersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  userColumn: {
    alignItems: 'center',
    flex: 1,
  },
  circleBead: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  circleBeadActive: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  circleBeadImg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginBottom: 8,
  },
  beadInitial: {
    fontSize: 20,
    fontWeight: '900',
    color: '#000000',
  },
  inviteAvatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  userAmount: {
    fontSize: 14,
    fontWeight: '900',
  },
  userPercent: {
    fontSize: 10,
    color: '#71717A',
    marginTop: 2,
    fontWeight: '600',
  },
  centerBox: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  balancedPill: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  balancedText: {
    fontSize: 12,
    fontWeight: '900',
  },
  balancedSub: {
    fontSize: 9,
    color: '#71717A',
    marginTop: 1,
    fontWeight: '600',
  },
  debtWrapper: {
    alignItems: 'center',
  },
  debtLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  debtValue: {
    fontSize: 14,
    fontWeight: '900',
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  directionName: {
    fontSize: 10,
    color: '#A1A1AA',
    fontWeight: '600',
  },
  directionNameActive: {
    fontSize: 10,
    fontWeight: '800',
  },
  track: {
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 9999,
    flexDirection: 'row',
    overflow: 'hidden',
    marginTop: 18,
    marginBottom: 18,
    alignItems: 'center',
  },
  fillA: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 9999,
  },
  beadDivider: {
    width: 3,
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  fillB: {
    height: '100%',
    backgroundColor: '#52525B',
    borderRadius: 9999,
  },
  settleButton: {
    height: 48,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
    marginTop: 6,
  },
  settleButtonText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 1.2,
  },

  // Multi-member styles
  multiOverviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  multiOverviewLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1,
    marginBottom: 3,
  },
  multiTotalText: {
    fontSize: 18,
    fontWeight: '900',
  },
  multiFairText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#38BDF8',
  },
  multiPebbleTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1,
    marginBottom: 10,
  },
  pebblesScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  threeColGrid: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  memberPebbleCard: {
    width: 114,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    alignItems: 'center',
  },
  memberPebbleCardThree: {
    width: undefined,
    flex: 1,
    paddingHorizontal: 6,
  },
  pebbleAvatarWrapper: {
    position: 'relative',
    marginBottom: 6,
  },
  pebbleAvatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#27272A',
  },
  pebbleAvatarInitial: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pebbleAvatarInitialMe: {
    backgroundColor: '#FFFFFF',
  },
  pebbleInitialText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pebbleHostCrown: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: 'rgba(0,0,0,0.85)',
    borderRadius: 8,
    padding: 2,
  },
  pebbleName: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
    textAlign: 'center',
  },
  pebblePaid: {
    fontSize: 10,
    color: '#A1A1AA',
    fontWeight: '600',
    marginBottom: 6,
  },
  netChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  netChipPos: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  netChipNeg: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  netChipText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#A1A1AA',
  },
  netChipTextPos: {
    color: '#10B981',
  },
  netChipTextNeg: {
    color: '#EF4444',
  },
  transfersPlanBox: {
    marginTop: 14,
    marginBottom: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  transfersPlanTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1,
    marginBottom: 8,
  },
  transferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  transferDebtor: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
    flex: 1,
  },
  transferArrowWrapper: {
    marginHorizontal: 6,
  },
  transferCreditor: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
    flex: 1,
  },
  transferAmount: {
    fontSize: 11,
    fontWeight: '900',
  },
  moreTransfersText: {
    fontSize: 10,
    color: '#71717A',
    fontStyle: 'italic',
    marginTop: 4,
    textAlign: 'center',
  },
});
