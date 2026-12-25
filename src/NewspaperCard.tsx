import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { inline, letters, squeeze } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { pet } from './pets';
import { Picture } from './Picture';
import { Pin } from './Pin';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink, Punches, Stat } from './TicketCard';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const EDGE = 48;
const REPORTER = 300;

/** ไม่มีชื่อก็พาดหัวจากระยะที่วิ่งจริง ไม่แต่งเรื่องเพิ่ม */
const breaking = (meters: number) =>
  `ด่วน! วิ่งครบ ${meters < 1000 ? `${Math.floor(meters / 10) * 10} เมตร` : `${Math.floor(meters / 1000)} กม.`}`;

/** ชื่อน้องสั้นพอเสมอ จึงไม่จำกัดบรรทัด วรรณยุกต์ซ้อนของปี๊ปปี๊ปจะได้ไม่โดนตัด */
export function Name({ children, size, tint }: { children: string; size: number; tint: string }) {
  return <Text allowFontScaling={false} style={{ fontFamily: font.textBold, fontSize: size, lineHeight: size * 1.5, color: tint }}>{children}</Text>;
}

function Weather({ temp, u }: { temp: string; u: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 * u, paddingHorizontal: 18 * u, height: 112 * u, backgroundColor: color.fur }}>
      <Svg width={34 * u} height={80 * u} viewBox="0 0 34 80">
        <Path d="M9 46V13C9 2 25 2 25 13V46A15 15 0 1 1 9 46Z" fill={color.fur} stroke={color.soot} strokeWidth={5} />
        <Path d="M17 24V58" stroke={color.ginger} strokeWidth={8} strokeLinecap="round" />
        <Circle cx={17} cy={59} r={9} fill={color.ginger} />
      </Svg>
      <View>
        <Ink size={24 * u} tint={color.ash}>อากาศ</Ink>
        <Text allowFontScaling={false} style={{ fontFamily: font.num, fontSize: 62 * u, lineHeight: 58 * u, color: color.soot }}>{temp}</Text>
      </View>
    </View>
  );
}

/** น้องถือไมค์ยืนรายงานอยู่มุมรูป */
function Reporter({ u }: { u: number }) {
  return (
    <View {...motion('pop')} style={{ position: 'absolute', right: 12 * u, bottom: 12 * u, width: 330 * u, alignItems: 'center' }}>
      <Picture source={pet.face!} style={{ width: REPORTER * u, height: REPORTER * u, marginBottom: -34 * u }} />
      <View style={{ position: 'absolute', left: -14 * u, bottom: 26 * u }}>
        <Svg width={110 * u} height={190 * u} viewBox="0 0 110 190">
          <Path d="M50 74L62 184" stroke={color.soot} strokeWidth={26} strokeLinecap="round" />
          <Circle cx={46} cy={46} r={36} fill={color.eye} stroke={color.soot} strokeWidth={9} />
          <Path d="M24 34L70 58M34 20L76 42M16 50L58 74" stroke={color.soot} strokeWidth={5} strokeLinecap="round" />
          <Rect x={16} y={112} width={82} height={62} rx={30} fill={pet.paws[0]} stroke={color.soot} strokeWidth={9} />
          <Path d="M44 158V172M70 158V172" stroke={color.soot} strokeWidth={7} strokeLinecap="round" />
        </Svg>
      </View>
      <View style={{ paddingHorizontal: 22 * u, paddingTop: 8 * u, borderRadius: 30 * u, backgroundColor: color.soot }}>
        <Name size={32 * u} tint={color.fur}>{`ผู้สื่อข่าว ${pet.name}`}</Name>
      </View>
    </View>
  );
}

/** หน้าหนึ่งของหนังสือพิมพ์ ชื่อเป็นพาดหัว อุณหภูมิเป็นกรอบอากาศข้างหัวหนังสือ */
export function NewspaperCard({ run, title, place, date, clock, temp, kcal, photo, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const km = formatKm(run.distance);
  const name = `${pet.name}รายวัน`;
  const headline = title || breaking(run.distance);
  const n = letters(headline);
  const long = n > 20;
  const size = long ? Math.min(74, 2400 / n) : Math.min(124, 1560 / n);
  const story = height > width * 1.5;
  return (
    // กระดาษสีครีมแบบเดียวกับตั๋ว พื้นการ์ดเป็นสีขาวอยู่แล้ว
    <View style={{ flex: 1, backgroundColor: `${color.eye}3D` }}>
      <View {...motion('drop')} style={{ height: 200 * u, flexDirection: 'row', alignItems: 'center', justifyContent: temp ? 'space-between' : 'center', paddingTop: 16 * u, paddingHorizontal: EDGE * u, backgroundColor: color.ginger, borderBottomWidth: 10 * u, borderColor: color.soot }}>
        <Name size={Math.min(114, 1160 / letters(name)) * u} tint={color.soot}>{name}</Name>
        {temp !== '' && <Weather temp={temp} u={u} />}
      </View>
      {date + clock + kcal !== '' && (
        <View {...motion('fade')} style={{ marginHorizontal: EDGE * u, height: 58 * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3 * u, borderColor: color.soot }}>
          <Ink size={(kcal ? 29 : 34) * u}>{inline(date && `ฉบับ ${date}`, clock && `ออกวิ่ง ${clock}`, kcal)}</Ink>
        </View>
      )}
      <View {...motion('fade')} style={{ paddingHorizontal: EDGE * u, paddingTop: 12 * u }}>
        {/* paddingTop เผื่อวรรณยุกต์ซ้อนสองชั้น (ปี๊) ที่สูงเกินบรรทัดแล้วโดนตัด */}
        <Text
          allowFontScaling={false}
          numberOfLines={long ? 2 : 1}
          style={[
            { fontFamily: font.textBold, fontSize: size * u, lineHeight: size * 1.42 * u, paddingTop: size * 0.2 * u, marginTop: size * -0.2 * u, textAlign: 'center', color: color.soot },
            { textWrap: 'balance' } as object,
          ]}
        >
          {headline}
        </Text>
      </View>
      <View style={{ flex: 1, marginHorizontal: EDGE * u }}>
        <View {...motion('photo')} style={{ flex: 1 }}>{photo}</View>
        <Medal records={records} u={u} style={{ left: 16 * u, top: 16 * u }} />
        <Reporter u={u} />
      </View>
      {place !== '' && (
        <View {...motion('fade')} style={{ marginHorizontal: EDGE * u, height: 62 * u, marginTop: 4 * u, flexDirection: 'row', alignItems: 'center', gap: 12 * u }}>
          <Pin size={40 * u} />
          <Ink size={(letters(place) > 24 ? 34 : 42) * u}>{place}</Ink>
        </View>
      )}
      <View {...motion('fade')} style={{ marginHorizontal: EDGE * u, marginTop: (place ? 0 : 24) * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 3 * u, borderColor: color.soot, height: 268 * u }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.numItalic, fontSize: 270 * squeeze(km) * u, lineHeight: 240 * u, paddingRight: 14 * u, color: color.soot }}>
            {km}
          </Text>
          <Ink size={58 * u} face={font.textBold}>กม.</Ink>
        </View>
        <View style={{ paddingLeft: 28 * u, borderLeftWidth: 3 * u, borderColor: color.soot }}>
          <Stat label="เวลา" value={formatTime(run.activeMs)} u={u} />
          <Stat label="เพซ" value={formatPace(pace(run.distance, run.activeMs))} unit="/กม." u={u} />
        </View>
      </View>
      <View style={{ marginHorizontal: EDGE * u, height: (story ? 150 : 56) * u }}>
        {/* สตอรี่มีแถบของแอปทับตรงนี้ เหลือแค่เส้นแทนเนื้อข่าว ไม่มีข้อความจริง */}
        {story && (
          <Svg width={984 * u} height={80 * u} viewBox="0 0 984 80">
            <Path d="M0 2H984" stroke={color.soot} strokeWidth={3} />
            <Path d="M0 28H300M0 48H300M0 68H220M342 28H642M342 48H642M342 68H590M684 28H984M684 48H984M684 68H860" stroke={color.soot} strokeOpacity={0.22} strokeWidth={8} />
          </Svg>
        )}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Punches distance={run.distance} u={u} />
      </View>
    </View>
  );
}
