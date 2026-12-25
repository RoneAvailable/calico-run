import { useEffect, useState, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Cutout } from './cardStore';
import { Decor } from './Decor';
import { decorSize } from './decorList';
import { motion } from './motion';
import { pet } from './pets';
import { petSticker } from './petStickers';
import { Picture } from './Picture';
import { lean, KCAL, MEDAL, type Box, type Face, type Fact, type Spot, type Sticker } from './stickers';

const fact = (kind: Fact, x: number, y: number): Sticker => ({ id: kind, kind, on: true, x, y, size: 1, turn: 0 });

// เรียงจากล่างขึ้นบน อันเล็กอยู่บนสุดจะได้หยิบได้เสมอ น้องอยู่หลังระยะทางจะได้ไม่บังตัวเลข
export const STICKERS: Sticker[] = [
  fact('route', 0.96, 0.3),
  { id: 'pet', kind: 'pet', pet: pet.id, face: 'normal', x: 0.99, y: 0.64, size: 1, turn: 0 },
  fact('distance', 0.08, 0.8),
  fact('title', 0.08, 0.12),
  fact('place', 0.08, 0.215),
  fact('time', 0.08, 0.92),
  fact('pace', 0.5, 0.92),
  fact('date', 0.94, 0.91),
  fact('clock', 0.08, 0.32),
  fact('temp', 0.08, 0.405),
  // ชิ้นท้ายเรียงตามที่เพิ่มเข้ามา และค่าเท่ากับที่ readStickers เติมให้การ์ดเก่า การ์ดเก่าจะได้ไม่ดูเหมือนถูกแก้ ของใหม่ต่อท้ายเสมอ
  MEDAL,
  { ...fact('stack', 0.5, 0.5), on: false } as Sticker,
  KCAL,
];

export type Pasted = { stickers: Sticker[]; cutouts: Cutout[] };
export type Hands = {
  shrink: number; // การ์ดถูกย่อลงบนจอเท่าไร
  onGrab(id: string): void;
  onDrop(): void;
  onSize(id: string, box: Box): void;
};

// บอก Safari ก่อนนิ้วแตะ ไม่งั้นมันเลื่อนหรือซูมทั้งหน้า และเปิดเมนูรูปเมื่อกดค้าง
export const NO_BROWSER_GESTURES =
  Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as object) : undefined;

/**
 * ที่วางของสติกเกอร์ สูตรเดียวกับ centerOf ใน stickers.ts แต่ใช้เปอร์เซ็นต์ของตัวมันเอง จึงถูกตั้งแต่เฟรมแรกโดยไม่ต้องวัดก่อน
 * เลื่อนด้วย transform ไม่ใช่ left ไม่งั้นข้อความชิดขวาถูกบีบ
 */
export function pose(spot: Spot, card: Box): ViewStyle {
  const { along, across } = lean(spot);
  const [x, y] = [0.5 - spot.x, 0.5 - spot.y];
  const own = (n: number) => `${n * 100}%`;
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    transform: [
      { translateX: spot.x * card.width },
      { translateY: spot.y * card.height },
      { translateX: own(along * x - 0.5) },
      { translateY: own(along * y - 0.5) },
      // ตอนเอียง ความสูงกินที่แนวนอนและความกว้างกินที่แนวตั้งด้วย หมุนแกนชั่วคราวเพื่อเลื่อนข้ามแกน
      ...(across ? [{ rotate: '90deg' }, { translateX: own(across * y) }, { translateY: own(-across * x) }, { rotate: '-90deg' }] : []),
      { rotate: `${spot.turn}deg` },
      { scale: spot.size },
    ],
  };
}

function Piece({ sticker, card, hands, children }: { sticker: Sticker; card: Box; hands?: Hands; children: ReactNode }) {
  const { id, size } = sticker;
  const grab = () => hands?.onGrab(id);
  // ที่จับกว้างกว่าสติกเกอร์ เพราะบนจอบางอันสูงไม่ถึง 44 ยิ่งย่อเล็กยิ่งต้องเผื่อ
  const reach = hands ? -(13 + 14 * Math.max(0, 1 - size)) / hands.shrink / size : 0;
  return (
    <View
      {...({ dataSet: { sticker: id } } as object)}
      onLayout={hands && (({ nativeEvent: { layout } }) => hands.onSize(id, { width: layout.width, height: layout.height }))}
      style={[pose(sticker, card), hands && NO_BROWSER_GESTURES]}
      // แค่บอกว่านิ้วลงที่อันไหน การลากเป็นของกรอบการ์ดใน CardScreen นิ้วที่สองจึงลงตรงไหนก็ได้
      // นิ้วแรกอยู่บนรูปแล้ว onStartShouldSetResponder ของนิ้วที่สองไม่ถูกเรียก ส่วนเมาส์ไม่มี onTouchStart จึงต้องมีทั้งคู่
      onTouchStart={grab}
      onTouchEnd={hands?.onDrop}
      onTouchCancel={hands?.onDrop}
      onStartShouldSetResponder={() => {
        grab();
        return false;
      }}
    >
      <View style={{ position: 'absolute', left: reach, right: reach, top: reach, bottom: reach }} />
      {children}
    </View>
  );
}

/** หน้าน้องพร้อมขอบขาว โหลดเมื่อขึ้นจอเท่านั้น ยังไม่มาก็ยังไม่วาด */
export function PetFace({ id, face, style }: { id: string; face: Face; style: StyleProp<ViewStyle> }) {
  const [uri, setUri] = useState('');
  useEffect(() => {
    let live = true;
    petSticker(id, face).then((data) => live && setUri(data), () => {}); // keepFile จดลง log แล้ว
    return () => {
      live = false;
    };
  }, [id, face]);
  return uri !== '' && <Picture source={{ uri }} style={style} />;
}

/** วางสติกเกอร์ที่เปิดไว้และมีเนื้อหา ไม่ส่ง layout ได้แบบตั้งต้น จับได้เมื่อส่ง hands มา */
export function StickerLayer({ facts, layout, hands, km, ...card }: Box & { facts: Record<Fact, ReactNode>; layout?: Pasted; hands?: Hands; km?: string }) {
  const u = card.width / 1080;

  function draw(sticker: Sticker) {
    if (sticker.kind === 'pet') {
      return (
        // กรอบเท่าหัวน้อง ส่วนหัวใจ หยดน้ำ และ Zz ล้นออกไปได้
        <View {...motion('pop')} style={{ width: 422 * u, height: 412 * u }}>
          <PetFace id={sticker.pet} face={sticker.face} style={{ position: 'absolute', left: -45 * u, top: -33 * u, width: 512 * u, height: 512 * u }} />
        </View>
      );
    }
    if (sticker.kind === 'cutout') {
      const cutout = layout?.cutouts.find((c) => c.id === sticker.cutout);
      const scale = cutout && (420 * u) / Math.max(cutout.width, cutout.height);
      return (
        scale && (
          <View {...motion('pop')}>
            <Picture source={cutout} style={{ width: cutout.width * scale, height: cutout.height * scale }} />
          </View>
        )
      );
    }
    if (sticker.kind === 'decor') {
      return (
        <View {...motion('pop')}>
          <Decor id={sticker.decor} words={sticker.words} size={decorSize(sticker.decor) * u} km={km} />
        </View>
      );
    }
    return sticker.on && facts[sticker.kind];
  }

  return (layout?.stickers ?? STICKERS).map((sticker) => {
    const content = draw(sticker);
    return content && <Piece key={sticker.id} sticker={sticker} card={card} hands={hands}>{content}</Piece>;
  });
}
