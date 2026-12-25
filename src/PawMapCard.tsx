import { memo, type ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { inline, letters } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { pet, sound } from './pets';
import { Picture } from './Picture';
import { Pin } from './Pin';
import { InRing, pawPath, pawSteps, trailOf } from './RouteLine';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink, Stat } from './TicketCard';
import { formatKm, formatPace, formatTime, hasRoute, pace, stepsAlong, type Run } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const EDGE = 64;
const WIDE = 1080 - 2 * EDGE;
const PAW = 56;
const PAD = 92; // เผื่อธงกับขนมที่ปลายทาง
const PAPER = [[color.fur, 1], [color.eye, 0.24]] as const; // สีครีมแบบเดียวกับตั๋ว
const LEAF = '#A8C5A0';
const BUNTING = [[130, 130], [250, 163], [370, 181], [490, 176], [610, 156], [730, 143], [850, 132], [968, 113]]; // ธงราวเกาะตามเชือก
const WATER = '#BFDCE8';
const TREAT = pet.kind === 'dog' ? 'กระดูก' : 'ปลา';

const TREE = 'M0 0V-34';
const CROWN = 'M-34 -34C-52 -58 -34 -84 -16 -80C-10 -106 26 -104 26 -78C48 -78 52 -46 30 -34Z';
const FISH = 'M-46 0C-24 -34 22 -32 38 -4L66 -28C60 -8 60 8 66 28L38 4C22 32 -24 34 -46 0Z';
const BONE = 'M-34 -11C-44 -36 -74 -22 -60 -2C-76 16 -48 36 -34 13H34C48 36 76 16 60 -2C74 -22 44 -36 34 -11Z';

/** ต้นไม้อยู่ตามมุมที่ว่างเท่านั้น เป็นของประดับ ไม่ได้บอกว่าตรงนั้นมีต้นไม้จริง */
function treesAround(taken: { x: number; y: number }[], width: number, height: number, ring: number) {
  const spots = [[0.07, 0.1], [0.93, 0.2], [0.06, 0.7], [0.94, 0.8], [0.5, 0.45], [0.3, 0.02], [0.72, 0], [0.28, 1], [0.7, 1], [0.4, 0.6], [0.62, 0.35]];
  return spots
    .map(([x, y]) => ({ x: x * width, y: 114 + y * (height - 164) }))
    .filter(({ x, y }) => Math.hypot(x - width / 2, y - 45 - height / 2) > ring && taken.every((p) => Math.hypot(p.x - x, p.y - y + 45) > 105))
    .slice(0, 7);
}

function Treat({ size }: { size: number }) {
  const fish = pet.kind === 'cat';
  return (
    <Svg width={size} height={size * 0.75} viewBox="-80 -60 160 120">
      <Path d={fish ? FISH : BONE} fill={color.fur} stroke={color.fur} strokeWidth={22} strokeLinejoin="round" />
      <Path d={fish ? FISH : BONE} fill={color.eye} stroke={color.soot} strokeWidth={7} strokeLinejoin="round" />
      {fish && <Path d="M-22 -4V-3M-2 -14C6 -6 6 6 -2 14" fill="none" stroke={color.soot} strokeWidth={7} strokeLinecap="round" />}
    </Svg>
  );
}

/** ทางเดินเป็นรอยเท้า มีธงที่จุดเริ่มและของอร่อยรออยู่ที่จุดจบ */
const Trail = memo(function Trail({ run, height, u }: { run: Run; height: number; u: number }) {
  const { d, lines, start, end, ring } = trailOf(run, WIDE, height, hasRoute(run) ? PAD : 60);
  const paws = pawSteps(lines, PAW, 92);
  // วิ่งวนกลับมาที่เดิม ธงกับของอร่อยจะซ้อนกัน ขยับของอร่อยไปข้าง ๆ แต่ไม่ให้ตกลงไปโดนตัวเลข
  const near = Math.hypot(start.x - end.x, start.y - end.y) < 130;
  const treat = near ? { x: start.x + (start.x > WIDE / 2 ? -96 : 96), y: Math.min(start.y + 44, height - 64) } : end;
  const prints = paws.map((step) => pawPath(step, PAW)).join('');
  const box = { width: WIDE * u, height: height * u };
  return (
    <View style={box}>
      <View {...motion('still')} style={StyleSheet.absoluteFill}>
        <Svg {...box} viewBox={`0 0 ${WIDE} ${height}`}>
          {treesAround([...stepsAlong(lines, 50), treat, { x: start.x, y: start.y - 60 }], WIDE, height, ring).map(({ x, y }, i) => {
            const at = `translate(${x} ${y}) scale(${i % 2 ? 0.86 : 1.06})`;
            return [
              <Path key={`${i}t`} d={TREE} transform={at} stroke={color.ash} strokeWidth={9} strokeLinecap="round" />,
              <Path key={`${i}c`} d={CROWN} transform={at} fill={LEAF} stroke={color.ash} strokeWidth={5} strokeLinejoin="round" />,
            ];
          })}
        </Svg>
      </View>
      <View {...motion('trail')} style={StyleSheet.absoluteFill}>
        <Svg {...box} viewBox={`0 0 ${WIDE} ${height}`}>
          {/* เส้นแรกต้องกว้างสุดเสมอ วิดีโอเผยภาพตามแนวของเส้นนี้ (cardVideo.ts) */}
          <Path d={d} fill="none" stroke={color.fur} strokeOpacity={0} strokeWidth={104} strokeLinecap="round" strokeLinejoin="round" />
          <Path d={d} fill="none" stroke={color.ginger} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="16 24" />
          {/* คั่นรอยเท้ากับเส้นประด้วยสีเดียวกับกระดาษ */}
          {PAPER.map(([tint, opacity]) => (
            <Path key={tint} d={prints} fill={tint} fillOpacity={opacity} stroke={tint} strokeOpacity={opacity} strokeWidth={18} strokeLinejoin="round" />
          ))}
          <Path d={prints} fill={pet.palette.patch[1]} />
        </Svg>
      </View>
      {ring > 0 ? (
        <InRing ring={ring * 0.8} width={WIDE} height={height} u={u} />
      ) : (
        <>
          <View {...motion('pop')} style={{ position: 'absolute', left: (treat.x - 80) * u, top: (treat.y - 60) * u }}>
            <Treat size={160 * u} />
          </View>
          <View {...motion('drop')} style={{ position: 'absolute', left: (start.x - 20) * u, top: (start.y - 116) * u }}>
            <Svg width={110 * u} height={130 * u} viewBox="-20 -116 110 130">
              <Path d="M0 0V-104" stroke={color.fur} strokeWidth={22} strokeLinecap="round" />
              <Path d="M0 -104C26 -118 44 -88 76 -100V-54C44 -42 26 -72 0 -58Z" fill={color.ginger} stroke={color.soot} strokeWidth={7} strokeLinejoin="round" />
              <Path d="M0 0V-104" stroke={color.soot} strokeWidth={9} strokeLinecap="round" />
              <Circle r={9} fill={color.soot} />
            </Svg>
          </View>
        </>
      )}
    </View>
  );
});

/** รูปถ่ายใบเล็กแปะเทปเอียง ๆ ป้าย photo อยู่ชั้นนอกที่ไม่เอียง เพราะตัวทำวิดีโอถ่ายชิ้นในกรอบเอียงไม่ได้ */
function Taped({ photo, width, height, u }: { photo: ComponentProps<Template['Card']>['photo']; width: number; height: number; u: number }) {
  return (
    <View {...motion('photo')} style={{ width: (width + 40) * u, height: (height + 40) * u, margin: -20 * u, padding: 20 * u }}>
      <View style={{ flex: 1, transform: [{ rotate: '3deg' }] }}>
        <Svg width={width * u} height={height * u} viewBox={`0 0 ${width} ${height}`} style={StyleSheet.absoluteFill}>
          <Rect x={3} y={3} width={width - 6} height={height - 6} rx={6} fill={color.fur} stroke={color.pad} strokeWidth={6} />
        </Svg>
        <View style={{ position: 'absolute', left: 20 * u, right: 20 * u, top: 20 * u, bottom: 20 * u }}>{photo}</View>
        <Svg width={150 * u} height={54 * u} viewBox="0 0 150 54" style={{ position: 'absolute', left: (width / 2 - 75) * u, top: -26 * u }}>
          <Path d="M4 6L12 14L4 22L12 30L4 38L10 48H142L148 40L140 32L148 24L140 16L146 6Z" fill={color.ginger} fillOpacity={0.8} />
        </Svg>
      </View>
    </View>
  );
}

/** แผนที่ปิกนิกวาดมือ น้องเดินทิ้งรอยเท้าไว้ตามทางที่วิ่งจริง */
export function PawMapCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const tall = height / u;
  // สตอรี่มีแถบของแอปทับขอบบนกับขอบล่าง ตรงนั้นเหลือแต่ของประดับ
  const story = height > width * 1.5;
  const [top, bottom] = story ? [250, 176] : [66, 62];
  const name = title || `แผนที่ล่า${TREAT}ของ${pet.name}`;
  const n = letters(name);
  const km = formatKm(run.distance);
  const when = inline(date, clock, temp, kcal);
  const column = pictured ? 540 : WIDE;
  const long = n > 26; // ไม่มีรูปแบ่งที่ ชื่อสั้นอยู่บรรทัดเดียว ชื่อยาวขึ้นสองบรรทัด
  const size = pictured ? Math.min(66, 1600 / n) : long ? Math.min(62, 2200 / n) : Math.min(76, 1500 / n);
  const head = pictured ? (story ? 430 : 316) : (long ? 190 : 118) + (place ? 62 : 0) + (when ? 54 : 0);
  const foot = 330;
  const words = pictured ? 'flex-start' : 'center';
  return (
    <>
      <View {...motion(pictured ? 'still' : 'photo')} style={[StyleSheet.absoluteFill, { backgroundColor: color.fur }]}>
        <Svg width={width} height={height} viewBox={`0 0 1080 ${tall}`}>
          {PAPER.map(([tint, opacity]) => <Rect key={tint} width={1080} height={tall} fill={tint} fillOpacity={opacity} />)}
          {story && (
            <>
              <Path d={`M0 ${tall - 118}C150 ${tall - 176} 260 ${tall - 70} 430 ${tall - 118}S740 ${tall - 178} 1080 ${tall - 104}V${tall}H0Z`} fill={WATER} />
              <Path d={[[90, 84], [300, 52], [520, 92], [730, 60], [930, 82]].map(([x, up]) => `M${x} ${tall - up}q18 -15 36 0t36 0`).join('')} fill="none" stroke={color.fur} strokeWidth={7} strokeLinecap="round" />
              <Path d="M40 96Q300 210 540 168T1040 96" fill="none" stroke={color.soot} strokeWidth={5} />
              {BUNTING.map(([x, y], i) => (
                <Path key={x} d="M-34 -2L34 2L2 74Z" transform={`translate(${x} ${y})`} fill={[pet.palette.patch[0], color.fur, color.pad][i % 3]} stroke={color.soot} strokeWidth={5} strokeLinejoin="round" />
              ))}
            </>
          )}
          <Path d={`M360 0V${tall}M720 0V${tall}M0 ${tall / 3}H1080M0 ${(tall * 2) / 3}H1080`} stroke={color.ash} strokeOpacity={0.12} strokeWidth={5} />
          <Rect x={26} y={26} width={1028} height={tall - 52} rx={30} fill="none" stroke={color.soot} strokeWidth={5} />
          <Rect x={40} y={40} width={1000} height={tall - 80} rx={20} fill="none" stroke={color.ginger} strokeWidth={5} strokeLinecap="round" strokeDasharray="14 18" />
        </Svg>
      </View>
      <View style={{ position: 'absolute', left: EDGE * u, top: top * u, width: WIDE * u }}>
        <View style={{ height: head * u, flexDirection: 'row', justifyContent: pictured ? 'space-between' : 'center' }}>
          <View {...motion('fade')} style={{ width: column * u, alignItems: words, justifyContent: 'center', gap: 2 * u }}>
            <Text allowFontScaling={false} style={[{ fontFamily: font.textBold, fontSize: size * u, lineHeight: size * 1.45 * u, textAlign: pictured ? 'left' : 'center', color: color.soot }, { textWrap: 'balance' } as object]}>
              {name}
            </Text>
            {place !== '' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 * u, maxWidth: column * u }}>
                <Pin size={42 * u} />
                <Text allowFontScaling={false} numberOfLines={2} style={{ flexShrink: 1, fontFamily: font.textMed, fontSize: (letters(place) > 22 ? 34 : 40) * u, lineHeight: 54 * u, color: color.soot }}>{place}</Text>
              </View>
            )}
            {when !== '' && <Ink size={34 * u} tint={color.ash}>{when}</Ink>}
          </View>
          {pictured && <Taped photo={photo} width={380} height={head - 24} u={u} />}
        </View>
        <Trail run={run} height={tall - top - bottom - head - foot} u={u} />
        <View style={{ height: foot * u, justifyContent: 'flex-end' }}>
          {/* เหนือหัวน้อง คาบมุมแผนที่ซึ่งเส้นทางเว้นขอบไว้ */}
          <Medal records={records} u={u * 0.8} style={{ right: 8 * u, bottom: 262 * u }} />
          <View {...motion('fade')} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 * u }}>
            <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.numItalic, fontSize: (km.length > 6 ? 180 : 216) * u, lineHeight: 186 * u, paddingRight: 14 * u, color: color.soot }}>
              {km}
            </Text>
            <Ink size={58 * u} face={font.textBold}>กม.</Ink>
          </View>
          <View {...motion('fade')} style={{ flexDirection: 'row', gap: 40 * u }}>
            <Stat label="เวลา" value={formatTime(run.activeMs)} u={u} />
            <Stat label="เพซ" value={formatPace(pace(run.distance, run.activeMs))} unit="/กม." u={u} />
          </View>
          <View {...motion('pop')} style={{ position: 'absolute', right: 0, bottom: 0, alignItems: 'center' }}>
            {/* ไม่มีเส้นทาง น้องไปเดินวนอยู่กลางแผนที่แล้ว ตรงนี้จึงเหลือแต่ของอร่อย */}
            {hasRoute(run) ? <Picture source={pet.face!} style={{ width: 236 * u, height: 236 * u, marginBottom: -26 * u }} /> : <Treat size={230 * u} />}
            <Ink size={32 * u} face={font.textBold}>{`${hasRoute(run) ? 'อร่อยไหม' : 'ขออีกนะ'}${sound}`}</Ink>
          </View>
        </View>
      </View>
    </>
  );
}
