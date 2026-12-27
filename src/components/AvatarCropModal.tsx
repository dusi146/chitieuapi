import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  Platform,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  X,
  Check,
  RotateCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Rotate3d,
  RefreshCw,
} from 'lucide-react-native';
import { useExpense } from '../context/ExpenseContext';

interface AvatarCropModalProps {
  visible: boolean;
  imageUri: string | null;
  onClose: () => void;
  onSave: (croppedUri: string) => void;
  textColor?: string;
  bgColor?: string;
}

const VIEWPORT_SIZE = 260;

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  visible,
  imageUri,
  onClose,
  onSave,
  textColor,
  bgColor,
}) => {
  const { themeMode, currentTheme } = useExpense();
  const isLight = themeMode === 'light';
  const effectiveTextColor = textColor || currentTheme.text;
  const effectiveBgColor = isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(14, 16, 24, 0.96)';

  const [zoom, setZoom] = useState<number>(1.1);
  const [rotation, setRotation] = useState<number>(0);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Pan dragging tracking
  const startPanRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (visible) {
      setZoom(1.1);
      setRotation(0);
      setPanX(0);
      setPanY(0);
      setIsProcessing(false);
    }
  }, [visible, imageUri]);

  // Touch / pointer gesture responder for dragging image inside crop box
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startPanRef.current = { x: panX, y: panY };
      },
      onPanResponderMove: (_: GestureResponderEvent, gestureState: PanResponderGestureState) => {
        setPanX(startPanRef.current.x + gestureState.dx);
        setPanY(startPanRef.current.y + gestureState.dy);
      },
    })
  ).current;

  if (!visible || !imageUri) return null;

  const handleZoomIn = () => setZoom((prev) => Math.min(3.5, Number((prev + 0.15).toFixed(2))));
  const handleZoomOut = () => setZoom((prev) => Math.max(0.6, Number((prev - 0.15).toFixed(2))));
  const handleRotateLeft = () => setRotation((prev) => (prev - 15) % 360);
  const handleRotateRight = () => setRotation((prev) => (prev + 15) % 360);
  const handleReset = () => {
    setZoom(1.1);
    setRotation(0);
    setPanX(0);
    setPanY(0);
  };

  const handlePan = (dx: number, dy: number) => {
    setPanX((prev) => prev + dx);
    setPanY((prev) => prev + dy);
  };

  const handleConfirmSave = async () => {
    setIsProcessing(true);
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const cropped = await new Promise<string>((resolve) => {
          const img = new (window as any).Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const OUTPUT_SIZE = 256;
            canvas.width = OUTPUT_SIZE;
            canvas.height = OUTPUT_SIZE;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(imageUri);
              return;
            }

            // Fill solid dark background in case transparent
            ctx.fillStyle = '#0F1117';
            ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

            ctx.save();
            ctx.translate(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            ctx.scale(zoom, zoom);

            const scaleRatio = OUTPUT_SIZE / VIEWPORT_SIZE;
            ctx.translate(panX * scaleRatio, panY * scaleRatio);

            const imgAspect = img.width / img.height;
            let drawW = OUTPUT_SIZE;
            let drawH = OUTPUT_SIZE;
            if (imgAspect > 1) {
              drawW = OUTPUT_SIZE * imgAspect;
            } else {
              drawH = OUTPUT_SIZE / imgAspect;
            }

            ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();

            try {
              const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
              resolve(dataUrl);
            } catch {
              resolve(imageUri);
            }
          };
          img.onerror = () => resolve(imageUri);
          img.src = imageUri;
        });
        onSave(cropped);
      } else {
        try {
          const dims = await new Promise<{ width: number; height: number }>((resolve) => {
            Image.getSize(
              imageUri,
              (w, h) => resolve({ width: w, height: h }),
              () => resolve({ width: 400, height: 400 })
            );
          });
          const minDim = Math.min(dims.width, dims.height);
          const originX = Math.max(0, Math.round((dims.width - minDim) / 2));
          const originY = Math.max(0, Math.round((dims.height - minDim) / 2));

          const actions: ImageManipulator.Action[] = [
            { crop: { originX, originY, width: minDim, height: minDim } },
            ...(rotation !== 0 ? [{ rotate: rotation }] : []),
            { resize: { width: 256, height: 256 } },
          ];

          const manipResult = await ImageManipulator.manipulateAsync(
            imageUri,
            actions,
            { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG, base64: true }
          );
          if (manipResult.base64) {
            onSave(`data:image/jpeg;base64,${manipResult.base64}`);
          } else {
            onSave(manipResult.uri);
          }
        } catch {
          onSave(imageUri);
        }
      }
    } catch {
      onSave(imageUri);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(0, 0, 0, 0.85)' }]}>
        <View style={[styles.dialogCard, { backgroundColor: effectiveBgColor, borderColor: currentTheme.cardBorder }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Rotate3d size={17} color={effectiveTextColor} style={{ marginRight: 8 }} />
              <Text style={[styles.headerTitle, { color: effectiveTextColor }]}>
                TÙY CHỈNH & CẮT ẢNH 1:1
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

          <Text style={[styles.instructionText, { color: currentTheme.textMuted }]}>
            Kéo thả di chuyển, phóng to/thu nhỏ hoặc xoay nghiêng cắt xéo theo ý thích.
          </Text>

          {/* Interactive Crop Viewport */}
          <View style={styles.viewportWrapper}>
            <View style={styles.cropViewport} {...panResponder.panHandlers}>
              {/* Scaled & Rotated Image */}
              <View
                style={[
                  styles.imageTransformWrapper,
                  {
                    transform: [
                      { translateX: panX },
                      { translateY: panY },
                      { scale: zoom },
                      { rotate: `${rotation}deg` },
                    ],
                  },
                ]}
              >
                <Image
                  source={{ uri: imageUri }}
                  style={styles.sourceImage}
                  resizeMode="cover"
                />
              </View>

              {/* Circular Vignette Overlay Mask */}
              <View pointerEvents="none" style={styles.maskContainer}>
                <View style={styles.circleCutout} />
              </View>

              {/* Alignment Crosshairs */}
              <View pointerEvents="none" style={styles.crosshairH} />
              <View pointerEvents="none" style={styles.crosshairV} />
            </View>

            {/* Live Mini Preview Bubble */}
            <View
              style={[
                styles.livePreviewRow,
                {
                  backgroundColor: isLight ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.03)',
                  borderColor: currentTheme.cardBorder,
                },
              ]}
            >
              <View style={styles.miniPreviewBead}>
                <View
                  style={[
                    styles.miniTransformWrapper,
                    {
                      transform: [
                        { translateX: panX * (44 / VIEWPORT_SIZE) },
                        { translateY: panY * (44 / VIEWPORT_SIZE) },
                        { scale: zoom },
                        { rotate: `${rotation}deg` },
                      ],
                    },
                  ]}
                >
                  <Image
                    source={{ uri: imageUri }}
                    style={styles.miniImage}
                    resizeMode="cover"
                  />
                </View>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.previewLabel, { color: effectiveTextColor }]}>
                  Xem trước bi tròn
                </Text>
                <Text style={[styles.previewSub, { color: currentTheme.textMuted }]}>
                  Zoom: {zoom.toFixed(1)}x • Xoay: {rotation}°
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleReset}
                style={[
                  styles.resetBtn,
                  { backgroundColor: currentTheme.inputBg, borderColor: currentTheme.cardBorder },
                ]}
                activeOpacity={0.7}
              >
                <RefreshCw size={12} color={currentTheme.textMuted} style={{ marginRight: 4 }} />
                <Text style={[styles.resetBtnText, { color: currentTheme.textMuted }]}>Đặt lại</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Control Toolbar */}
          <View style={styles.toolsContainer}>
            {/* Zoom Controls */}
            <View style={styles.toolSection}>
              <Text style={[styles.toolLabel, { color: currentTheme.textMuted }]}>PHÓNG TO / THU NHỎ</Text>
              <View style={styles.toolRow}>
                <TouchableOpacity
                  style={[
                    styles.toolPill,
                    {
                      backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.08)',
                      borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.12)',
                    },
                  ]}
                  onPress={handleZoomOut}
                  activeOpacity={0.7}
                >
                  <ZoomOut size={14} color={isLight ? '#0F172A' : '#FFFFFF'} style={{ marginRight: 5 }} />
                  <Text style={[styles.toolPillText, { color: isLight ? '#0F172A' : '#FFFFFF' }]}>Thu nhỏ</Text>
                </TouchableOpacity>

                <View style={styles.valueDisplay}>
                  <Text style={styles.valueDisplayText}>{zoom.toFixed(1)}x</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.toolPill,
                    {
                      backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.08)',
                      borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.12)',
                    },
                  ]}
                  onPress={handleZoomIn}
                  activeOpacity={0.7}
                >
                  <ZoomIn size={14} color={isLight ? '#0F172A' : '#FFFFFF'} style={{ marginRight: 5 }} />
                  <Text style={[styles.toolPillText, { color: isLight ? '#0F172A' : '#FFFFFF' }]}>Phóng to</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Rotate & Tilt (Cắt xéo) Controls */}
            <View style={styles.toolSection}>
              <Text style={[styles.toolLabel, { color: currentTheme.textMuted }]}>XOAY & CẮT XÉO</Text>
              <View style={styles.toolRow}>
                <TouchableOpacity
                  style={[
                    styles.toolPill,
                    {
                      backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.08)',
                      borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.12)',
                    },
                  ]}
                  onPress={handleRotateLeft}
                  activeOpacity={0.7}
                >
                  <RotateCcw size={14} color={isLight ? '#0F172A' : '#FFFFFF'} style={{ marginRight: 5 }} />
                  <Text style={[styles.toolPillText, { color: isLight ? '#0F172A' : '#FFFFFF' }]}>-15°</Text>
                </TouchableOpacity>

                {/* Tilt Preset Chips */}
                {[-45, 0, 45].map((angle) => (
                  <TouchableOpacity
                    key={angle}
                    style={[
                      styles.presetAngleChip,
                      {
                        backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.05)',
                        borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)',
                      },
                      rotation === angle && styles.presetAngleChipActive,
                    ]}
                    onPress={() => setRotation(angle)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.presetAngleText,
                        rotation === angle && styles.presetAngleTextActive,
                      ]}
                    >
                      {angle === 0 ? '0°' : `${angle > 0 ? '+' : ''}${angle}°`}
                    </Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity
                  style={[
                    styles.toolPill,
                    {
                      backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.08)',
                      borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.12)',
                    },
                  ]}
                  onPress={handleRotateRight}
                  activeOpacity={0.7}
                >
                  <RotateCw size={14} color={isLight ? '#0F172A' : '#FFFFFF'} style={{ marginRight: 5 }} />
                  <Text style={[styles.toolPillText, { color: isLight ? '#0F172A' : '#FFFFFF' }]}>+15°</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Pan Directional Pad */}
            <View style={styles.panPadRow}>
              <TouchableOpacity
                style={[
                  styles.panPadBtn,
                  {
                    backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
                    borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.07)',
                  },
                ]}
                onPress={() => handlePan(-15, 0)}
                activeOpacity={0.6}
              >
                <Text style={[styles.panPadText, { color: isLight ? '#334155' : '#A1A1AA' }]}>◀ Trái</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.panPadBtn,
                  {
                    backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
                    borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.07)',
                  },
                ]}
                onPress={() => handlePan(0, -15)}
                activeOpacity={0.6}
              >
                <Text style={[styles.panPadText, { color: isLight ? '#334155' : '#A1A1AA' }]}>▲ Lên</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.panPadBtn,
                  {
                    backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
                    borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.07)',
                  },
                ]}
                onPress={() => handlePan(0, 15)}
                activeOpacity={0.6}
              >
                <Text style={[styles.panPadText, { color: isLight ? '#334155' : '#A1A1AA' }]}>▼ Xuống</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.panPadBtn,
                  {
                    backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
                    borderColor: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.07)',
                  },
                ]}
                onPress={() => handlePan(15, 0)}
                activeOpacity={0.6}
              >
                <Text style={[styles.panPadText, { color: isLight ? '#334155' : '#A1A1AA' }]}>Phải ▶</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)',
                  borderColor: currentTheme.cardBorder,
                },
              ]}
              onPress={onClose}
              disabled={isProcessing}
              activeOpacity={0.8}
            >
              <Text style={[styles.cancelBtnText, { color: currentTheme.textMuted }]}>HỦY BỎ</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: currentTheme.buttonBg }]}
              onPress={handleConfirmSave}
              disabled={isProcessing}
              activeOpacity={0.85}
            >
              <Check size={16} color={currentTheme.buttonText} strokeWidth={2.5} style={{ marginRight: 6 }} />
              <Text style={[styles.saveBtnText, { color: currentTheme.buttonText }]}>
                {isProcessing ? 'ĐANG XỬ LÝ...' : 'LƯU ẢNH ĐÃ CẮT'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    padding: 20,
    boxShadow: '0 24px 70px rgba(0, 0, 0, 0.8), inset 0 1px 1.5px rgba(255, 255, 255, 0.15)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  instructionText: {
    fontSize: 11,
    color: '#A1A1AA',
    lineHeight: 16,
    marginBottom: 14,
  },
  viewportWrapper: {
    alignItems: 'center',
    marginBottom: 14,
  },
  cropViewport: {
    width: VIEWPORT_SIZE,
    height: VIEWPORT_SIZE,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#090A0F',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageTransformWrapper: {
    width: VIEWPORT_SIZE,
    height: VIEWPORT_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceImage: {
    width: VIEWPORT_SIZE,
    height: VIEWPORT_SIZE,
  },
  maskContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleCutout: {
    width: VIEWPORT_SIZE - 20,
    height: VIEWPORT_SIZE - 20,
    borderRadius: (VIEWPORT_SIZE - 20) / 2,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
  },
  crosshairH: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  crosshairV: {
    position: 'absolute',
    top: 20,
    bottom: 20,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  livePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 10,
    paddingHorizontal: 8,
  },
  miniPreviewBead: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: '#18181B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniTransformWrapper: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniImage: {
    width: 44,
    height: 44,
  },
  previewLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  previewSub: {
    fontSize: 10,
    color: '#71717A',
    marginTop: 2,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  resetBtnText: {
    fontSize: 10,
    color: '#A1A1AA',
    fontWeight: '700',
  },
  toolsContainer: {
    marginBottom: 16,
    gap: 10,
  },
  toolSection: {},
  toolLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#71717A',
    letterSpacing: 1,
    marginBottom: 6,
  },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  toolPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  valueDisplay: {
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
  },
  valueDisplayText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#38BDF8',
  },
  presetAngleChip: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
  },
  presetAngleChipActive: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  presetAngleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#A1A1AA',
  },
  presetAngleTextActive: {
    color: '#000000',
  },
  panPadRow: {
    flexDirection: 'row',
    gap: 6,
  },
  panPadBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panPadText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 9999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  saveBtn: {
    flex: 1.6,
    flexDirection: 'row',
    paddingVertical: 13,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
