import { useRef, type ComponentProps, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { mood, pet } from './pets';

// x, y คือสัดส่วนของที่ว่างในการ์ด: 0 ชิดซ้ายหรือบน 1 ชิดขวาหรือล่าง
// ค่าในช่วงนี้จึงอยู่ในการ์ดเสมอ แม้เปลี่ยนขนาดการ์ดหรือชื่อยาวขึ้น
type Spot = { label: string; on: boolean; x: number; y: number };
type Name = 'route' | 'cat' | 'distance' | 'title' | 'place' | 'time' | 'pace' | 'date' | 'clock' | 'temp';
export type Stickers = Record<Name, Spot>;

// เรียงจากล่างขึ้นบน อันเล็กอยู่บนสุดจะได้หยิบได้เสมอ แมวอยู่หลังระยะทางจะได้ไม่บังตัวเลข
export const STICKERS: Stickers = {
  route: { label: 'เส้นทาง 🗺️', on: true, x: 0.96, y: 0.3 },
  cat: { label: `${pet.name} ${mood.face}`, on: true, x: 0.99, y: 0.64 },
  distance: { label: 'ระยะทาง 🏁', on: true, x: 0.08, y: 0.8 },
  title: { label: 'ชื่อ ✏️', on: true, x: 0.08, y: 0.12 },
  place: { label: 'สถานที่ 📍', on: true, x: 0.08, y: 0.215 },
  time: { label: 'เวลา ⏱️', on: true, x: 0.08, y: 0.92 },
  pace: { label: 'เพซ 💨', on: true, x: 0.5, y: 0.92 },
  date: { label: 'วันที่ 📅', on: true, x: 0.94, y: 0.91 },
  clock: { label: 'เวลาเริ่ม 🕕', on: true, x: 0.08, y: 0.32 },
  temp: { label: 'อุณหภูมิ 🌡️', on: true, x: 0.08, y: 0.405 },
};

export type Hands = {
  spots: Stickers;
  shrink: number; // การ์ดถูกย่อลงบนจอเท่าไร
  onMove(name: Name, x: number, y: number): void;
  onHold(held: boolean): void;
};

// บอก Safari ก่อนนิ้วแตะ ไม่งั้นมันเลื่อนหรือซูมทั้งหน้า และเปิดเมนูรูปเมื่อกดค้าง
export const NO_BROWSER_GESTURES =
  Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as object) : undefined;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function Sticker({ name, width, height, hands, children }: {
  name: Name;
  width: number;
  height: number;
  hands?: Hands;
  children: ReactNode;
}) {
  const { x, y } = (hands?.spots ?? STICKERS)[name];
  const size = useRef({ width: 0, height: 0 });
  const grab = useRef({ finger: 0, pageX: 0, pageY: 0, x, y });
  const reach = hands ? -13 / hands.shrink : 0;
  return (
    <View
      onLayout={(e) => {
        size.current = e.nativeEvent.layout;
      }}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          // เลื่อนด้วย transform ไม่ใช่ left ไม่งั้นข้อความชิดขวาถูกบีบ
          transform: [{ translateX: x * width }, { translateX: `${-x * 100}%` }, { translateY: y * height }, { translateY: `${-y * 100}%` }],
        },
        hands && NO_BROWSER_GESTURES,
      ]}
      {...(hands && {
        onStartShouldSetResponder: () => true,
        onResponderTerminationRequest: () => false,
        onResponderGrant: ({ nativeEvent: { identifier, pageX, pageY } }) => {
          grab.current = { finger: identifier, pageX, pageY, x, y };
          hands.onHold(true);
        },
        onResponderMove: ({ nativeEvent: { touches } }) => {
          const from = grab.current;
          const finger = touches.find((t) => t.identifier === from.finger);
          if (!finger) return;
          const slide = (moved: number, free: number) => moved / hands.shrink / Math.max(1, free);
          hands.onMove(
            name,
            clamp(from.x + slide(finger.pageX - from.pageX, width - size.current.width), 0, 1),
            clamp(from.y + slide(finger.pageY - from.pageY, height - size.current.height), 0, 1),
          );
        },
        onResponderRelease: () => hands.onHold(false),
        onResponderTerminate: () => hands.onHold(false),
      } satisfies ComponentProps<typeof View>)}
    >
      {/* ที่จับกว้างกว่าสติกเกอร์ เพราะบนจอบางอันสูงไม่ถึง 44 */}
      <View style={{ position: 'absolute', left: reach, right: reach, top: reach, bottom: reach }} />
      {children}
    </View>
  );
}

/** วางสติกเกอร์ที่เปิดไว้และมีเนื้อหา ลากได้เมื่อส่ง hands มา */
export function StickerLayer({ pieces, ...rest }: {
  pieces: Record<Name, ReactNode>;
  width: number;
  height: number;
  hands?: Hands;
}) {
  const spots = rest.hands?.spots ?? STICKERS;
  return (Object.keys(STICKERS) as Name[]).map(
    (name) => spots[name].on && pieces[name] && <Sticker key={name} name={name} {...rest}>{pieces[name]}</Sticker>,
  );
}
