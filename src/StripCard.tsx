import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { inline, letters, squeeze } from './cardDetails';
import { White } from './ClearLineCard';
import { CornerMedal } from './Medal';
import { motion } from './motion';
import { pet } from './pets';
import { Picture } from './Picture';
import { halo, RouteLine } from './RouteLine';
import type { Template } from './templates';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, hasRoute, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const MAP = 330;
const SHADE = [[0, 0], [0.08, 0.03], [0.18, 0.15], [0.3, 0.39], [0.42, 0.62], [0.6, 0.78], [1, 0.94]]; // เริ่มช้า ๆ ขอบเงาจะได้ไม่เห็นเป็นเส้นบนรูปสว่าง

/** รูปเต็มใบ ตัวเลขใหญ่อยู่ในเงามืดด้านล่าง เส้นทางเป็นลายเล็กทางขวา */
export function StripCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  // สตอรี่มีแถบของแอปทับขอบล่าง
  const bottom = height > width * 1.5 ? 176 : 52;
  const km = formatKm(run.distance);
  const big = [320, 252, 202, 172][km.length - 4]; // กว้างเท่ากันหมด เส้นทางทางขวามีที่เสมอ
  const when = inline(date, clock, temp, kcal);
  const edge = halo(u);
  const words = (title ? 84 : 0) + (place ? 56 : 0) + (when ? 52 : 0);
  const shade = bottom + words + 740;
  const from = 1 - (shade * u) / height;
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      {!pictured && (
        <View {...motion('still')} style={[StyleSheet.absoluteFill, { backgroundColor: color.ginger, alignItems: 'center' }]}>
          {/* ยังไม่มีรูป น้องเป็นนายแบบแทน คางจมอยู่ในเงา */}
          <Picture source={pet.face!} style={{ position: 'absolute', bottom: (shade - 390) * u, width: 820 * u, height: 820 * u }} />
        </View>
      )}
      {/* เงาเต็มใบ ถ้าสูงแค่ครึ่งล่างความสูงจะไม่ลงพิกเซล แล้วเหลือเส้นสว่างที่ขอบไฟล์ */}
      <View {...motion('still')} style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="strip-shade" x1="0" y1="0" x2="0" y2="1">
              {SHADE.map(([at, dark]) => <Stop key={at} offset={from + at * (1 - from)} stopColor={color.soot} stopOpacity={dark} />)}
            </LinearGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#strip-shade)" />
        </Svg>
      </View>
      <CornerMedal records={records} narrow={!pictured} width={width} height={height} />
      <View style={{ position: 'absolute', left: 60 * u, right: 48 * u, bottom: bottom * u }}>
        <View {...motion('fade')} style={{ alignItems: 'flex-start' }}>
          {title !== '' && <White size={Math.min(54, 1500 / letters(title)) * u} face={font.textBold} edge={edge}>{title}</White>}
          {place !== '' && <White size={Math.min(38, 1500 / letters(place)) * u} edge={edge}>{place}</White>}
          {when !== '' && <White size={34 * u} tint={color.pad} edge={edge}>{when}</White>}
        </View>
        <View {...motion('fade')} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 * u }}>
          <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.num, fontSize: big * u, lineHeight: 290 * u, letterSpacing: 0, color: color.fur }}>
            {km}
          </Text>
          <White size={64 * u} face={font.textBold} edge={edge}>กม.</White>
        </View>
        <View {...motion('fade')} style={{ flexDirection: 'row', gap: 56 * u }}>
          {[['เวลา', formatTime(run.activeMs), ''], ['เพซ', formatPace(pace(run.distance, run.activeMs)), '/กม.']].map(([label, value, unit]) => (
            <View key={label}>
              <White size={32 * u} tint={color.pad} edge={edge}>{label}</White>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 * u }}>
                <Text allowFontScaling={false} style={{ fontFamily: font.num, fontSize: 100 * squeeze(value) * u, lineHeight: 100 * u, color: color.fur }}>{value}</Text>
                {unit !== '' && <White size={34 * u} face={font.textBold} edge={edge}>{unit}</White>}
              </View>
            </View>
          ))}
        </View>
        {(pictured || hasRoute(run)) && (
          <View style={{ position: 'absolute', right: 0, bottom: 60 * u }}>
            <RouteLine run={run} width={MAP} height={MAP} u={u} look="white" bold={0.75} />
          </View>
        )}
      </View>
    </>
  );
}
