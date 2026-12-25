import { useMemo, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { inline, letters } from './cardDetails';
import { CornerMedal } from './Medal';
import { motion } from './motion';
import { Name } from './NewspaperCard';
import { Buddy, PAW, PawGround, Tilt } from './PaperBits';
import { pet, sound } from './pets';
import { Line } from './SignCard';
import { fastest, leftover, splitLines, splits } from './splits';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink } from './TicketCard';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx ส่วนในใบเสร็จคูณ v เพราะแต่ละขนาดมีที่ให้ไม่เท่ากัน
const EDGE = 42;
const TOOTH = 18;
const SHADE = 24; // ที่ของเงา อยู่นอกกรอบ svg แล้วไม่ติดไปในรูปที่บันทึก
const ROW = 46;
const MOST = 12; // บรรทัดของกิโล

type Part = { tall: number; rule?: 'dash' | 'double'; body?: ReactNode };

/** ตัวเลขล้วนกลายเป็นแท่งบาร์โค้ด เลขเดิมได้ลายเดิม */
function bars(digits: string, wide: number, tall: number) {
  const steps = [...digits].flatMap((n) => [1 + (Number(n) % 4), 1 + (Number(n) % 2), 1 + (Number(n) % 3), 2]);
  const one = wide / steps.reduce((a, b) => a + b);
  let x = 0;
  return steps.map((step, i) => {
    const from = x;
    x += step * one;
    return i % 2 ? '' : `M${from.toFixed(1)} 0H${x.toFixed(1)}V${tall}H${from.toFixed(1)}Z`;
  }).join('');
}

function PawMark({ turn, size }: { turn: number; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={PAW} fill={color.ginger} transform={`rotate(${turn} 50 50)`} />
    </Svg>
  );
}

/** ใบเสร็จของร้านน้อง กิโลละหนึ่งบรรทัด */
export function ReceiptCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const each = useMemo(() => splits(run), [run]); // ลากรูปหนึ่งครั้งวาดใหม่หลายสิบเฟรม
  const u = width / 1080;
  const story = height > width * 1.5;
  // มีรูปต้องเป็นใบแคบชิดขวา คนที่ยืนกลางรูปจะได้ไม่โดนบัง · ต้องหารด้วย 24 ลงตัว ฟันกระดาษถึงจบพอดีขอบ
  const wide = pictured ? 504 : 600;
  const inner = wide - 2 * EDGE;
  const v = u * (pictured ? 0.88 : story ? 1.14 : 1);
  const smallest = pictured ? 0.94 : 0.84; // ย่อทั้งใบได้ถึงเท่านี้ ก่อนจะรวมหลายกิโลเป็นบรรทัดเดียว
  const km = formatKm(run.distance);
  const time = formatTime(run.activeMs);
  const speed = formatPace(pace(run.distance, run.activeMs));
  const branch = place && `สาขา${place}`;
  const code = `${km}${time}`.replace(/\D/g, '').padStart(10, '0');

  const words = (text: string, size: number, tall: number, face?: string, tint?: string): Part => {
    const room = inner / (0.66 * letters(text)); // ตัวพิมพ์ใหญ่ล้วนกว้างราวเท่านี้
    const long = size > room;
    return { tall: long ? tall * 1.8 : tall, body: <Line size={Math.min(size, room * 1.8) * v} lines={long ? 2 : 1} face={face} tint={tint}>{text}</Line> };
  };
  const row = (label: string, value: string, unit = '', best = false): Part => ({
    tall: ROW,
    body: (
      <View style={{ height: ROW * v, flexDirection: 'row', alignItems: 'center', gap: 12 * v }}>
        <Ink size={31 * v}>{label}</Ink>
        {best && (
          <View style={{ paddingHorizontal: 12 * v, borderRadius: 18 * v, backgroundColor: color.ginger }}>
            <Ink size={23 * v} face={font.textBold}>ไวสุด</Ink>
          </View>
        )}
        {/* จุดไข่ปลาพาสายตาข้ามไปหาตัวเลข เพราะใบเสร็จเอียง */}
        <View style={{ flex: 1, height: 12 * v, borderBottomWidth: 3 * v, borderStyle: 'dotted', borderColor: color.pad }} />
        {value !== '' && <Ink size={39 * v} face={font.num}>{value}</Ink>}
        {unit !== '' && <Ink size={30 * v}>{unit}</Ink>}
      </View>
    ),
  });

  const head: Part[] = [
    { tall: 24 },
    { tall: 40, body: <Line size={27 * v} face={font.textMed} tint={color.ash}>ร้านสะดวกวิ่ง</Line> },
    {
      tall: 122,
      body: (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 * v, paddingTop: 10 * v }}>
          <PawMark turn={-18} size={46 * v} />
          <Name size={72 * v} tint={color.soot}>{pet.name}</Name>
          <PawMark turn={18} size={46 * v} />
        </View>
      ),
    },
    ...(branch ? [words(branch, 30, 46, font.textMed)] : []),
    ...[date, inline(clock, temp, kcal)].filter(Boolean).map((text) => words(text, 28, 42, font.textMed, color.ash)),
    { tall: 26, rule: 'dash' },
    ...(title ? [words(title, 36, 56), { tall: 8 }] : []),
  ];
  const foot: Part[] = [
    { tall: 26, rule: 'dash' },
    {
      tall: 126,
      body: (
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Ink size={40 * v} face={font.textBold}>{pictured ? 'รวม' : 'รวมทั้งสิ้น'}</Ink>
          <View style={{ flex: 1 }} />
          <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.numItalic, fontSize: [136, 118, 100, 86][km.length - 4] * v, lineHeight: 126 * v, paddingRight: 10 * v, color: color.soot }}>
            {km}
          </Text>
          <Ink size={40 * v} face={font.textBold}>กม.</Ink>
        </View>
      ),
    },
    { tall: 30, rule: 'double' },
    ...(!pictured || !each.length ? [row('จ่ายด้วย', '', 'เหงื่อล้วน ๆ'), row('เงินทอน', '', 'รอยยิ้มกว้าง ๆ')] : []),
    { tall: 20 },
    {
      tall: 76,
      body: (
        <Svg width={inner * v} height={76 * v} viewBox={`0 0 ${inner} 76`}>
          <Path d={bars(code, inner, 76)} fill={color.soot} />
        </Svg>
      ),
    },
    { tall: 14 },
    { tall: 50, body: <Line size={31 * v}>{`ขอบคุณที่มาวิ่งด้วยกันนะ${sound}`}</Line> },
    { tall: 38, body: <Line size={25 * v} face={font.textMed} tint={color.ash}>วิ่งแล้วไม่รับเปลี่ยนหรือคืน</Line> },
    { tall: 20 },
  ];
  const sum = (parts: Part[]) => parts.reduce((all, { tall }) => all + tall, 2 * TOOTH);

  // เวลากับเพซและเศษกิโลต้องมีที่เสมอ ที่เหลือเป็นของกิโลเต็ม
  const page = (pictured ? (story ? 1320 : 1200) : story ? 1590 : 1290) * (u / v);
  const room = page / smallest - sum([...head, ...foot]) - 26 - 3 * ROW;
  const lines = splitLines(each, Math.max(2, Math.min(MOST, Math.floor(room / ROW))));
  const best = fastest(lines);
  const rest = leftover(run, lines);
  const parts: Part[] = [
    ...head,
    ...(run.period
      ? [row('ออกวิ่ง', String(run.period.count), 'รอบ'), row('รอบไกลสุด', formatKm(run.period.far), 'กม.')]
      : lines.length
      ? lines.map((line) => row(`กิโลที่ ${line.from}${line.to > line.from ? `-${line.to}` : ''}`, formatTime(line.ms), '', line === best))
      : [row('ระยะ', km, 'กม.')]),
    ...(rest ? [row(rest.still ? 'พักหายใจ' : `เศษอีก ${formatKm(rest.meters)} กม.`, formatTime(rest.ms))] : []),
    ...(lines.length ? [{ tall: 26, rule: 'dash' } as Part] : []),
    row(run.period ? 'เวลารวม' : 'เวลา', time),
    row('เพซ', speed, '/กม.'),
    ...(run.steps ? [row('ก้าว', run.steps.toLocaleString('th-TH'), 'ก้าว')] : []),
    ...foot,
  ];
  const tall = sum(parts);
  const teeth = wide / 24;
  const paper = `M0 ${TOOTH}${`l12 ${-TOOTH}l12 ${TOOTH}`.repeat(teeth)}V${tall - TOOTH}${`l-12 ${TOOTH}l-12 ${-TOOTH}`.repeat(teeth)}Z`;
  const rules = { dash: '', double: '' };
  let y = TOOTH;
  for (const { tall: high, rule } of parts) {
    const line = (at: number) => `M${EDGE} ${y + high / 2 + at}H${wide - EDGE}`;
    if (rule) rules[rule] += rule === 'dash' ? line(0) : line(-5) + line(5);
    y += high;
  }
  const size = { width: wide * v, height: tall * v };
  const scale = Math.min(1, page / tall);
  const under = pictured ? (story ? 124 : 30) * u : (height - size.height * scale) / 2;
  const p = u * (pictured ? 0.8 : 1); // น้องกับคำพูด
  // การย่อหดเข้าหาจุดกลาง จึงเลื่อนชดเชยให้ขอบขวากับขอบล่างอยู่ที่เดิม
  const right = (pictured ? 18 : 48) * u - (size.width * (1 - scale)) / 2;
  const bottom = under - (size.height * (1 - scale)) / 2;
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>
        {photo}
        {!pictured && <PawGround width={width} height={height} />}
      </View>
      <Tilt turn={1.6} scale={scale} style={{ position: 'absolute', right, bottom, ...size }}>
        <View {...motion('drop')} style={StyleSheet.absoluteFill}>
          <Svg width={(wide + SHADE) * v} height={(tall + SHADE) * v} viewBox={`0 0 ${wide + SHADE} ${tall + SHADE}`} style={{ position: 'absolute' }}>
            <Path d={paper} fill={color.soot} fillOpacity={0.28} transform="translate(9 12)" />
            {/* ขอบจาง ๆ ให้เห็นกระดาษบนรูปสีขาว */}
            <Path d={paper} fill={color.fur} stroke={color.soot} strokeOpacity={0.25} strokeWidth={2} />
            <Path d={rules.dash} stroke={color.soot} strokeWidth={3} strokeDasharray="12 9" />
            <Path d={rules.double} stroke={color.soot} strokeWidth={3} />
          </Svg>
          <View style={{ position: 'absolute', left: EDGE * v, right: EDGE * v, top: TOOTH * v }}>
            {parts.map(({ tall: high, body }, i) => (
              <View key={i} style={{ height: high * v, justifyContent: 'center' }}>{body}</View>
            ))}
          </View>
        </View>
      </Tilt>
      <CornerMedal records={records} width={width} height={height} />
      <Buddy face="happy" size={390 * p} style={{ left: -8 * u, bottom: under - 14 * p }} />
      <View {...motion('pop')} style={{ position: 'absolute', left: 26 * u, bottom: under + 354 * p, width: 296 * p, height: 176 * p, alignItems: 'center', paddingTop: 22 * p }}>
        <Svg width={296 * p} height={176 * p} viewBox="0 0 296 176" style={StyleSheet.absoluteFill}>
          <Path d="M40 6H256Q290 6 290 40V104Q290 138 256 138H170L148 168L132 138H40Q6 138 6 104V40Q6 6 40 6Z" fill={color.fur} stroke={color.soot} strokeWidth={9} strokeLinejoin="round" />
        </Svg>
        <Ink size={32 * p} face={font.textBold}>รับขนมเพิ่มไหม</Ink>
        <View style={{ marginTop: -4 * p }}><Ink size={32 * p} face={font.textBold}>{sound}</Ink></View>
      </View>
    </>
  );
}
