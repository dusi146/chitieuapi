import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Animated,
  TouchableWithoutFeedback,
} from 'react-native';
import { Delete, Check } from 'lucide-react-native';
import { CATEGORIES } from '../constants/theme';
import { useExpense } from '../context/ExpenseContext';
import { CategoryId } from '../types';
import { formatVND } from '../utils/format';
import { UserAvatar } from './UserAvatar';

interface LiquidNumpadModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LiquidNumpadModal: React.FC<LiquidNumpadModalProps> = ({
  visible,
  onClose,
}) => {
  const { addTransaction, currentUser, currentTheme, currentGroup, users, themeMode } = useExpense();
  const isLight = themeMode === 'light';

  const [rawAmount, setRawAmount] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [titleError, setTitleError] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('food');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const numericAmount = parseInt(rawAmount || '0', 10);
  const isWeb = Platform.OS === 'web';

  // Synchronize members when modal opens
  useEffect(() => {
    if (visible && currentGroup?.memberUids) {
      setSelectedMembers(currentGroup.memberUids);
    }
  }, [visible, currentGroup]);

  // Animation values for floating island popup
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const translateYAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 90,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          tension: 90,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.88,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(translateYAnim, {
          toValue: 30,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const handleNumPress = (val: string) => {
    if (rawAmount.length >= 10) return;
    const newRaw = rawAmount === '0' ? val : rawAmount + val;
    setRawAmount(newRaw);
  };

  const handleDeletePress = () => {
    if (rawAmount.length === 0) return;
    setRawAmount(rawAmount.slice(0, -1));
  };

  const handleClearPress = () => {
    setRawAmount('');
  };

  const handleAddChip = (addValue: number) => {
    const current = parseInt(rawAmount || '0', 10);
    setRawAmount((current + addValue).toString());
  };

  const toggleMember = (uid: string) => {
    if (selectedMembers.includes(uid)) {
      if (selectedMembers.length <= 1) return; // Keep at least one
      setSelectedMembers(selectedMembers.filter((u) => u !== uid));
    } else {
      setSelectedMembers([...selectedMembers, uid]);
    }
  };

  const selectAllMembers = () => {
    if (currentGroup?.memberUids) {
      setSelectedMembers(currentGroup.memberUids);
    }
  };

  const handleSubmit = async () => {
    if (numericAmount <= 0) return;
    if (!title.trim()) {
      setTitleError('Vui lòng nhập tên khoản chi (bắt buộc)!');
      return;
    }

    setTitleError('');
    await addTransaction({
      amount: numericAmount,
      title: title.trim(),
      category: selectedCategory,
      splitType: 'equal_group',
      splitAmong: selectedMembers.length > 0 ? selectedMembers : currentGroup.memberUids,
    });

    setRawAmount('');
    setTitle('');
    onClose();
  };

  const webGlassBackdrop: any = isWeb
    ? {
        backdropFilter: 'blur(32px) saturate(180%)',
        WebkitBackdropFilter: 'blur(32px) saturate(180%)',
      }
    : {};

  const webCardGlass: any = isWeb
    ? {
        backdropFilter: 'blur(45px) saturate(220%)',
        WebkitBackdropFilter: 'blur(45px) saturate(220%)',
        boxShadow:
          isLight
            ? '0 24px 60px -10px rgba(0, 0, 0, 0.16), inset 0 1px 1.5px rgba(255, 255, 255, 0.95)'
            : '0 28px 70px -15px rgba(0, 0, 0, 0.85), inset 0 1px 1.5px rgba(255, 255, 255, 0.18)',
      }
    : {};

  const memberCount = selectedMembers.length;
  const perPersonAmount = memberCount > 0 ? Math.round(numericAmount / memberCount) : numericAmount;

  return (
    <View style={styles.fullscreenLayer} pointerEvents="box-none">
      {/* Tap backdrop to dismiss */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={[
            styles.backdrop,
            webGlassBackdrop,
            {
              backgroundColor: isLight ? 'rgba(15, 23, 42, 0.35)' : 'rgba(0, 0, 0, 0.65)',
              opacity: opacityAnim,
            },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Floating Island Popup Card */}
      <Animated.View
        style={[
          styles.popupCard,
          webCardGlass,
          {
            backgroundColor:
              isLight
                ? 'rgba(255, 255, 255, 0.96)'
                : 'rgba(14, 16, 24, 0.88)',
            borderColor: currentTheme.cardBorder,
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }, { translateY: translateYAnim }],
          },
        ]}
      >
        {/* Header Indicator */}
        <View style={styles.headerRow}>
          <View
            style={[
              styles.userBeadTag,
              {
                backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.05)',
                borderColor: currentTheme.cardBorder,
                borderWidth: 1,
              },
            ]}
          >
            <UserAvatar
              avatar={currentUser?.avatar}
              name={currentUser?.name}
              size={22}
              backgroundColor={currentTheme.buttonBg}
              textColor={currentTheme.buttonText}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.userTagText, { color: currentTheme.text }]}>
              {currentUser?.name || 'Thái'} chi trả
            </Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 6 }}>
          {/* Amount Display */}
          <View style={styles.amountBox}>
            <Text style={[styles.amountDisplay, { color: currentTheme.text }]}>
              {formatVND(numericAmount)}
            </Text>
            {numericAmount > 0 && memberCount > 0 && (
              <Text style={[styles.perPersonSubtext, { color: currentTheme.textMuted }]}>
                ≈ {formatVND(perPersonAmount)} / người ({memberCount} người)
              </Text>
            )}
          </View>

          {/* Member Beneficiary Selection Chips (Bi Tròn) */}
          {currentGroup && currentGroup.memberUids.length > 0 && (
            <View style={styles.splitGroupSection}>
              <View style={styles.splitHeaderRow}>
                <Text style={[styles.splitSectionLabel, { color: currentTheme.textMuted }]}>
                  CHIA TIỀN CHO:
                </Text>
                {selectedMembers.length < currentGroup.memberUids.length && (
                  <TouchableOpacity onPress={selectAllMembers}>
                    <Text style={[styles.selectAllLink, { color: currentTheme.text }]}>
                      Chọn tất cả ({currentGroup.memberUids.length})
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.memberChipsScroll}
              >
                {currentGroup.memberUids.map((uid) => {
                  const u = users[uid] || { name: uid, avatar: (uid && uid.length > 0) ? uid[0].toUpperCase() : 'U' };
                  const isIncluded = selectedMembers.includes(uid);
                  return (
                    <TouchableOpacity
                      key={uid}
                      style={[
                        styles.memberChip,
                        {
                          backgroundColor: isIncluded
                            ? currentTheme.buttonBg
                            : isLight
                            ? 'rgba(0, 0, 0, 0.04)'
                            : 'transparent',
                          borderColor: isIncluded ? currentTheme.buttonBg : currentTheme.cardBorder,
                        },
                      ]}
                      onPress={() => toggleMember(uid)}
                      activeOpacity={0.7}
                    >
                      <UserAvatar
                        avatar={u.avatar}
                        name={u.name}
                        size={18}
                        backgroundColor={
                          isIncluded
                            ? currentTheme.buttonText
                            : currentTheme.inputBg
                        }
                        textColor={
                          isIncluded
                            ? currentTheme.buttonBg
                            : currentTheme.textMuted
                        }
                      />
                      <Text
                        style={[
                          styles.memberChipName,
                          {
                            color: isIncluded
                              ? currentTheme.buttonText
                              : currentTheme.textMuted,
                            fontWeight: isIncluded ? '700' : '500',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {u.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Required Title Input */}
          <View style={styles.inputWrapper}>
            <TextInput
              style={[
                styles.textInput,
                {
                  color: currentTheme.text,
                  backgroundColor: currentTheme.inputBg,
                  borderColor: titleError ? '#EF4444' : currentTheme.cardBorder,
                  borderWidth: titleError ? 1.5 : 1,
                },
              ]}
              placeholder="Tên khoản chi (Bắt buộc: Ăn trưa, Bánh, Cà phê...)"
              placeholderTextColor={titleError ? '#EF4444' : currentTheme.textMuted}
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                if (titleError && val.trim()) {
                  setTitleError('');
                }
              }}
              maxLength={40}
            />
            {titleError ? (
              <Text style={{ color: '#EF4444', fontSize: 11, marginTop: 4, marginLeft: 14, fontWeight: '700' }}>
                * {titleError}
              </Text>
            ) : null}
          </View>

          {/* Category Horizontal Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryPill,
                    {
                      backgroundColor: isSelected
                        ? currentTheme.buttonBg
                        : isLight
                        ? 'rgba(0, 0, 0, 0.04)'
                        : 'transparent',
                      borderColor: isSelected ? currentTheme.buttonBg : currentTheme.cardBorder,
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      { color: currentTheme.textSub },
                      isSelected && { color: currentTheme.buttonText, fontWeight: '700' },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Quick Amount Chips */}
          <View style={styles.chipsRow}>
            {[50000, 100000, 200000, 500000].map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'transparent',
                    borderColor: currentTheme.cardBorder,
                  },
                ]}
                onPress={() => handleAddChip(amt)}
              >
                <Text style={[styles.chipText, { color: currentTheme.text }]}>
                  +{amt / 1000}k
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[
                styles.chip,
                styles.chipClear,
                {
                  backgroundColor: isLight ? 'rgba(239, 68, 68, 0.08)' : 'transparent',
                  borderColor: isLight ? 'rgba(239, 68, 68, 0.2)' : currentTheme.cardBorder,
                },
              ]}
              onPress={handleClearPress}
            >
              <Text style={[styles.chipText, { color: isLight ? '#EF4444' : currentTheme.textMuted }]}>Xóa</Text>
            </TouchableOpacity>
          </View>

          {/* Circular Numpad */}
          <View style={styles.numpadGrid}>
            {[
              ['1', '2', '3'],
              ['4', '5', '6'],
              ['7', '8', '9'],
              ['000', '0', 'DEL'],
            ].map((row, rIndex) => (
              <View key={`row-${rIndex}`} style={styles.numpadRow}>
                {row.map((btn) => {
                  if (btn === 'DEL') {
                    return (
                      <TouchableOpacity
                        key={btn}
                        style={[
                          styles.circularKey,
                          { backgroundColor: currentTheme.inputBg, borderColor: currentTheme.cardBorder },
                        ]}
                        onPress={handleDeletePress}
                        activeOpacity={0.6}
                      >
                        <Delete size={19} color={currentTheme.text} />
                      </TouchableOpacity>
                    );
                  }
                  return (
                    <TouchableOpacity
                      key={btn}
                      style={[
                        styles.circularKey,
                        { backgroundColor: currentTheme.inputBg, borderColor: currentTheme.cardBorder },
                      ]}
                      onPress={() => handleNumPress(btn)}
                      activeOpacity={0.6}
                    >
                      <Text style={[styles.keyText, { color: currentTheme.text }]}>{btn}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: currentTheme.buttonBg }]}
            onPress={handleSubmit}
            activeOpacity={0.85}
          >
            <Text style={[styles.submitText, { color: currentTheme.buttonText }]}>
              LƯU KHOẢN CHI
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullscreenLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 90,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  popupCard: {
    width: '92%',
    maxWidth: 400,
    borderRadius: 36,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    marginBottom: 88, // Positions popup directly above the floating bottom dock!
    elevation: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  userBeadTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  miniBead: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  miniBeadText: {
    fontSize: 10,
    fontWeight: '900',
  },
  userTagText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  amountBox: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  amountDisplay: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  perPersonSubtext: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.3,
  },
  splitGroupSection: {
    marginBottom: 12,
  },
  splitHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  splitSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  selectAllLink: {
    fontSize: 10,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  memberChipsScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 9999,
    borderWidth: 1,
    backgroundColor: 'transparent',
    gap: 5,
  },
  memberChipAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberChipAvatarText: {
    fontSize: 9,
    fontWeight: '900',
  },
  memberChipName: {
    fontSize: 11,
    maxWidth: 65,
  },
  inputWrapper: {
    marginBottom: 12,
  },
  textInput: {
    borderRadius: 9999,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13,
  },
  categoryScroll: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  chip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipClear: {
    backgroundColor: 'transparent',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  numpadGrid: {
    gap: 7,
    marginBottom: 16,
  },
  numpadRow: {
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
  },
  circularKey: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 18,
    fontWeight: '600',
  },
  submitBtn: {
    borderRadius: 9999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
});
