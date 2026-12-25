import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forDevice } from './device';
import { barlow, font, space, thai } from './theme';

const HOLD = 1200;
const HINT = 'กดค้างเพื่อเปิดจอ';
const WARNING = forDevice({
  ios: 'เครื่องนี้อาจดับจอเอง ตั้งล็อกอัตโนมัติเป็น "ไม่เลย" ก่อนนะ',
  android: 'เครื่องนี้อาจดับจอเอง ตั้งเวลาพักหน้าจอให้นานขึ้นก่อนนะ',
});

type Props = { distance: string; time: string; size: number; maySleep: boolean; onClose(): void };

export function Pocket({ distance, time, size, maySleep, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [progress, setProgress] = useState(0);
  const hold = useRef<{ x: number; y: number; timer: ReturnType<typeof setInterval> } | null>(null);

  function cancel() {
    if (hold.current) clearInterval(hold.current.timer);
    hold.current = null;
    setProgress(0);
  }

  function start(x: number, y: number) {
    if (hold.current) return cancel();
    const began = Date.now();
    const timer = setInterval(() => {
      const fraction = (Date.now() - began) / HOLD;
      if (fraction >= 1) {
        cancel();
        onClose();
      } else setProgress(fraction);
    }, 30);
    hold.current = { x, y, timer };
  }

  function move(x: number, y: number) {
    const from = hold.current;
    if (from && Math.hypot(x - from.x, y - from.y) > 24) cancel();
  }

  useEffect(() => {
    const theme = Platform.OS === 'web' && document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const old = theme && theme.content;
    if (theme) theme.content = '#000000';
    if (Platform.OS === 'web') window.addEventListener('blur', cancel);
    return () => {
      if (hold.current) clearInterval(hold.current.timer);
      if (theme && old) theme.content = old;
      if (Platform.OS === 'web') window.removeEventListener('blur', cancel);
    };
  }, []);

  return (
    <Modal statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.black}>
        <Text style={[styles.km, { fontSize: size, lineHeight: size }]}>{distance}</Text>
        <Text style={[thai.label, styles.dim]}>กิโลเมตร</Text>
        <Text style={styles.time}>{time}</Text>
        <View style={[styles.bottom, { bottom: insets.bottom + space.control }]}>
          <View>
            <Text style={[thai.body, styles.dim]}>{HINT}</Text>
            <View aria-hidden style={[styles.clip, { width: `${progress * 100}%` }]}>
              <Text style={[thai.body, styles.bright]}>{HINT}</Text>
            </View>
          </View>
          {maySleep && <Text style={[thai.fine, styles.dim]}>{WARNING}</Text>}
        </View>
        {Platform.OS === 'web' ? (
          <button
            aria-label="เปิดจอ"
            style={{ position: 'absolute', inset: 0, opacity: 0, touchAction: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary) return cancel();
              e.currentTarget.setPointerCapture(e.pointerId);
              start(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => move(e.clientX, e.clientY)}
            onPointerUp={cancel}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
            onClick={(e) => { if (e.detail === 0) onClose(); }}
          />
        ) : (
          <View
            style={StyleSheet.absoluteFill}
            accessible accessibilityRole="button" accessibilityLabel="เปิดจอ" onAccessibilityTap={onClose}
            onStartShouldSetResponder={() => true}
            onResponderGrant={({ nativeEvent: e }) => start(e.pageX, e.pageY)}
            onResponderMove={({ nativeEvent: e }) => move(e.pageX, e.pageY)}
            onResponderRelease={cancel}
            onResponderTerminate={cancel}
          />
        )}
      </View>
    </Modal>
  );
}

const dim = '#5A5A5A';
const styles = StyleSheet.create({
  black: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', userSelect: 'none' },
  km: { fontFamily: font.numItalic, fontVariant: ['tabular-nums'], color: dim },
  time: { ...barlow.medium, fontFamily: font.num, fontVariant: ['tabular-nums'], marginTop: space.inside, color: dim },
  dim: { color: dim, textAlign: 'center' },
  bottom: { position: 'absolute', alignItems: 'center', paddingHorizontal: space.edge, gap: space.inside },
  clip: { position: 'absolute', overflow: 'hidden', alignItems: 'flex-start' },
  bright: { color: '#FFFFFF', width: 200 },
});
