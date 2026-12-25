import { StyleSheet, Text, View } from 'react-native';
import { CityLine, Confetti, FireworkBig, FireworkSmall, SeasonFace, SeasonStats } from './SeasonArt';
import { motion } from './motion';
import { celebrationYear } from './season';
import type { Template } from './templates';
import { font } from './theme';

export const NewYearCard: Template['Card'] = (props) => {
  const { width, height, run, pictured, photo } = props;
  const u = width / 1080;
  const story = height > width * 1.5;
  const year = String(celebrationYear(run.startedAt));
  const top = (story ? 255 : 36) * u;
  const compact = pictured && !story;
  const city = (pictured ? 166 : 260) * u;
  const hero = (compact ? 334 : 408) * u;
  const roof = pictured ? (story ? 1290 : 978) * u : height;
  const size = (pictured ? 188 : story ? 438 : 354) * u;
  return (
    <View style={StyleSheet.absoluteFill}>
      <View {...motion(pictured ? 'still' : 'photo')} style={[StyleSheet.absoluteFill, { backgroundColor: '#273151' }]} />
      <View {...motion('still')} style={{ position: 'absolute', width, height: 700 * u, top: (story ? -380 : -538) * u }}><Confetti /></View>
      <View {...motion('pop')} style={{ position: 'absolute', left: -36 * u, top: top - 40 * u, width: 270 * u, height: 270 * u }}><FireworkSmall /></View>
      <View {...motion('pop')} style={{ position: 'absolute', right: -22 * u, top: top - 64 * u, width: 274 * u, height: 274 * u }}><FireworkBig /></View>
      <View {...motion('rise')} style={{ position: 'absolute', top, width, alignItems: 'center' }}>
        <Text allowFontScaling={false} style={{ fontFamily: font.textBold, fontSize: 82 * u, lineHeight: 125 * u, color: '#FFFFFF' }}>{/^sum:\d{4}$/.test(run.id) ? 'ทั้งปีวิ่งไป' : 'วิ่งข้ามปี'}</Text>
        <Text allowFontScaling={false} style={{ fontFamily: font.numItalic, fontSize: hero, lineHeight: hero, marginTop: -40 * u, color: '#FFFFFF' }}>
          {year.slice(0, -1)}<Text style={{ color: '#F6D36B' }}>{year.slice(-1)}</Text>
        </Text>
      </View>
      <SeasonStats {...props} top={top + hero + 88 * u} bottom={height - roof + (pictured ? city + 12 * u : size + (story ? 144 : 18) * u)} big={pictured ? (story ? 138 : 110) : story ? 186 : 144} />
      {pictured && <View {...motion('photo')} style={{ position: 'absolute', top: roof - 12 * u, width, bottom: 0 }}>{photo}</View>}
      <View pointerEvents="none" {...motion('still')} style={{ position: 'absolute', top: roof - city, width, height: city }}><CityLine /></View>
      <View pointerEvents="none" {...motion('pop')} style={{ position: 'absolute', left: pictured ? 14 * u : (width - size) / 2, top: roof - size - (pictured ? -52 : story ? 104 : 0) * u }}>
        <SeasonFace size={size} season="newyear" />
      </View>
    </View>
  );
};
