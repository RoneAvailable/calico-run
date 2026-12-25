import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { letters, MONTHS, squeeze } from './cardDetails';
import { motion } from './motion';
import { pet, sound } from './pets';
import { Pin } from './Pin';
import { Paw, Smudges } from './SignCard';
import { PetFace } from './StickerLayer';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink, Stat } from './TicketCard';
import { formatKm, formatTime } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const PAGE = 972; // ความกว้างของแผ่นปฏิทิน
const EDGE = 46;
const WIDE = PAGE - 2 * EDGE;
const HEAD = 170;
const STATS = 186;
const STACK = 16; // แผ่นเดือนถัดไปที่เห็นใต้ขอบ
const RINGS = [66, 146, 226, 306]; // ทางขวาน้องเกาะบังอยู่

/** ชานชาลารายวันหรือรายเดือน แท่งยืนบนรางรถไฟ วันที่ไกลสุดสีเข้ม */
function Bars({ bars, tall, u }: { bars: number[]; tall: number; u: number }) {
  const best = Math.max(...bars);
  const top = bars.indexOf(best);
  const slot = WIDE / bars.length;
  const thick = slot * 0.68;
  const days = bars.length > 12;
  const named = (i: number) => !days || i === 0 || (i + 1) % 5 === 0;
  return (
    <View style={{ width: WIDE * u, height: (tall + 74) * u }}>
      {/* none: Safari ปัดความสูงตอนส่งออก ถ้าคงสัดส่วนไว้แท่งจะหดเข้ากลางไม่ตรงกับวันที่ */}
      <Svg width={WIDE * u} height={(tall + 34) * u} viewBox={`0 0 ${WIDE} ${tall + 34}`} preserveAspectRatio="none">
        <Path d={Array.from({ length: 31 }, (_, i) => `M${14 + i * 28.4} ${tall + 4}V${tall + 28}`).join('')} stroke={color.ash} strokeWidth={9} strokeLinecap="round" />
        <Path d={`M0 ${tall + 10}H${WIDE}M0 ${tall + 22}H${WIDE}`} stroke={color.soot} strokeWidth={5} />
        {bars.map((meters, i) => {
          if (!meters) return null;
          const high = Math.max(14, (meters / best) * (tall - 6));
          return <Rect key={i} x={(i + 0.5) * slot - thick / 2} y={tall + 8 - high} width={thick} height={high} rx={Math.min(8, thick / 3)} fill={i === top ? color.soot : color.ginger} stroke={color.soot} strokeWidth={5} />;
        })}
      </Svg>
      {bars.map(
        (_, i) =>
          named(i) && (
            <View key={i} style={{ position: 'absolute', left: ((i + 0.5) * slot - 40) * u, top: (tall + 32) * u, width: 80 * u, alignItems: 'center' }}>
              <Ink size={28 * u} face={days ? font.num : font.textMed}>{days ? String(i + 1) : MONTHS[i]}</Ink>
            </View>
          ),
      )}
    </View>
  );
}

/** น้องพูดชื่อการ์ด ไม่ได้ตั้งชื่อก็ชมให้เอง · กรอบซ้อนสองชั้นแทน borderWidth ซึ่ง html2canvas วาดมุมโค้งมีรอยต่อ */
function Bubble({ words, u }: { words: string; u: number }) {
  const size = letters(words) > 26 ? 44 : 54;
  return (
    <View style={{ maxWidth: 484 * u, padding: 8 * u, borderRadius: 52 * u, backgroundColor: color.soot }}>
      <View style={{ paddingHorizontal: 34 * u, paddingVertical: 14 * u, borderRadius: 44 * u, backgroundColor: color.fur }}>
        <Text
          allowFontScaling={false}
          style={[{ fontFamily: font.textBold, fontSize: size * u, lineHeight: size * 1.5 * u, textAlign: 'center', color: color.soot }, { textWrap: 'balance' } as object]}
        >
          {words}
        </Text>
      </View>
      <Svg width={62 * u} height={56 * u} viewBox="0 0 62 56" style={{ position: 'absolute', right: -44 * u, bottom: 40 * u }}>
        <Path d="M2 6C24 16 40 22 58 24C44 40 24 48 2 48Z" fill={color.fur} />
        <Path d="M10 6C28 16 42 22 58 24C44 40 28 46 10 48" fill="none" stroke={color.soot} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** สรุปทั้งเดือนหรือทั้งปีเป็นปฏิทินแขวน น้องเกาะอยู่ขอบบน ใช้ได้เฉพาะการ์ดสรุป (run.period) */
export function CalendarCard({ run, title, place, date, kcal, photo, pictured, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const { span, bars, count, far } = run.period!;
  const story = height > width * 1.5;
  const km = formatKm(run.distance);
  // มีรูปแล้วแผ่นเตี้ยลงและน้องเล็กลง ให้เหลือที่พอสำหรับหน้าคน
  const [hero, plot, face] = story ? (pictured ? [250, 150, 400] : [330, 236, 570]) : pictured ? [180, 90, 300] : [250, 150, 470];
  const middle = PAGE + 22 - face / 2; // กลางหน้าน้อง วัดจากขอบซ้ายของแผ่น
  const row = place ? 70 : 0;
  const tall = HEAD + row + hero + plot + 104 + STATS;
  // สตอรี่มีแถบของแอปทับขอบล่าง
  const top = height / u - tall - (story ? 166 : 48);
  return (
    <>
      <View {...motion('still')} style={[StyleSheet.absoluteFill, { backgroundColor: color.pad }]} />
      {/* จบใต้ขอบบนของแผ่น กลางรูปจึงอยู่กลางที่ที่เห็น ไม่หลบอยู่หลังปฏิทิน */}
      <View {...motion('photo')} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: (top + 60) * u }}>{photo}</View>
      <Smudges distance={run.distance} u={u} bottom={height - 200 * u} />
      {/* คางอยู่ที่ 83% ของไฟล์รูป ต่ำกว่านั้นว่างเปล่า */}
      <View {...motion('pop')} style={{ position: 'absolute', right: 24 * u, top: (top + 16 - face * 0.83) * u }}>
        <PetFace id={pet.id} face="happy" style={{ width: face * u, height: face * u }} />
      </View>
      <View {...motion('pop')} style={{ position: 'absolute', left: 40 * u, bottom: height - (top - 56) * u, width: 484 * u, alignItems: 'flex-end' }}>
        <Bubble words={title || `${span === 'month' ? 'เดือน' : 'ปี'}นี้เก่งมาก\n${sound}!`} u={u} />
      </View>
      <View {...motion('rise')} style={{ position: 'absolute', left: 46 * u, top: top * u, width: PAGE * u, height: tall * u }}>
        <Svg width={(PAGE + 2 * STACK) * u} height={(tall + 2 * STACK) * u} viewBox={`0 0 ${PAGE + 2 * STACK} ${tall + 2 * STACK}`} style={{ position: 'absolute' }}>
          <Rect x={STACK + 5} y={STACK + 5} width={PAGE - 10} height={tall - 10} rx={34} fill={color.pad} stroke={color.soot} strokeWidth={9} />
          <Rect x={5} y={5} width={PAGE - 10} height={tall - 10} rx={34} fill={color.fur} />
          <Rect x={5} y={5} width={PAGE - 10} height={tall - 10} rx={34} fill={color.eye} fillOpacity={0.24} stroke={color.soot} strokeWidth={9} />
          <Path d={`M5 ${HEAD}V39Q5 5 39 5H${PAGE - 39}Q${PAGE - 5} 5 ${PAGE - 5} 39V${HEAD}Z`} fill={color.ginger} stroke={color.soot} strokeWidth={9} />
          <Path d={`M${EDGE} ${tall - STATS}H${PAGE - EDGE}`} stroke={color.soot} strokeWidth={9} strokeLinecap="round" strokeDasharray="0.1 22" />
          <Path d={`M334 ${tall - STATS + 34}V${tall - 34}M622 ${tall - STATS + 34}V${tall - 34}`} stroke={color.ash} strokeWidth={2} />
        </Svg>
        <Svg width={PAGE * u} height={80 * u} viewBox={`0 0 ${PAGE} 80`} preserveAspectRatio="none" style={{ position: 'absolute', top: -34 * u }}>
          {RINGS.map((x) => (
            <Circle key={x} cx={x} cy={62} r={12} fill={color.soot} />
          ))}
          <Path d={RINGS.map((x) => `M${x} 60V10`).join('')} stroke={color.soot} strokeWidth={22} strokeLinecap="round" />
          <Path d={RINGS.map((x) => `M${x} 58V10`).join('')} stroke={color.fur} strokeWidth={8} strokeLinecap="round" />
        </Svg>
        <View {...motion('fade')} style={{ height: HEAD * u, paddingTop: 52 * u, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={(kcal ? 52 : 78) * u} face={font.textBold}>{kcal ? `${date} · ${kcal}` : date}</Ink>
        </View>
        {place !== '' && (
          <View {...motion('fade')} style={{ height: row * u, paddingTop: 10 * u, paddingHorizontal: EDGE * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 * u }}>
            <Pin size={40 * u} />
            <Ink size={(letters(place) > 24 ? 36 : 44) * u}>{place}</Ink>
          </View>
        )}
        <View {...motion('fade')} style={{ height: hero * u, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
          <Text
            {...motion('count')}
            allowFontScaling={false}
            style={{ fontFamily: font.numItalic, fontSize: hero * squeeze(km) * u, lineHeight: hero * u, paddingRight: 16 * u, color: color.soot }}
          >
            {km}
          </Text>
          <Ink size={66 * u} face={font.textBold}>กม.</Ink>
        </View>
        <View {...motion('fade')} style={{ marginLeft: EDGE * u }}>
          <Bars bars={bars} tall={plot} u={u} />
        </View>
        <View {...motion('fade')} style={{ position: 'absolute', left: (EDGE + 8) * u, top: (tall - STATS + 24) * u, flexDirection: 'row', gap: 20 * u }}>
          <Stat label="ออกวิ่ง" value={String(count)} unit="รอบ" u={u} />
          <Stat label="รอบไกลสุด" value={formatKm(far)} unit="กม." u={u} />
          <Stat label="เวลารวม" value={formatTime(run.activeMs)} u={u} />
        </View>
      </View>
      <View style={{ position: 'absolute', left: 46 * u, top: (top - 38) * u }}>
        <Paw left={middle - face * 0.57} u={u} fill={pet.paws[0]} />
        <Paw left={middle + face * 0.2} u={u} fill={pet.paws[1]} />
      </View>
    </>
  );
}
