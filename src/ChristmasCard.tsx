import { StyleSheet, Text, View } from 'react-native';
import { FairyLights, GlobeFrame, GlobeScene, SeasonFace, SnowFlakes, SeasonStats } from './SeasonArt';
import { motion } from './motion';
import type { Template } from './templates';
import { color, font } from './theme';

export const ChristmasCard: Template['Card'] = (props) => {
  const { width, height, pictured, photo } = props;
  const u = width / 1080;
  const story = height > width * 1.5;
  const v = (story ? 1 : 0.77) * u;
  const top = (story ? 196 : 164) * u;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#2F6B4F' }]}>
      <View style={{ position: 'absolute', top, left: (width - 1080 * v) / 2, width: 1080 * v, height: 1000 * v }}>
        <View {...motion('photo')} style={{ position: 'absolute', left: 150 * v, top: 30 * v, width: 780 * v, height: 780 * v }}>
          {pictured ? photo : <GlobeScene />}
        </View>
        <View pointerEvents="none" {...motion('still')} style={StyleSheet.absoluteFill}><GlobeFrame /></View>
        {/* หิมะอยู่หน้าแผ่นเขียว ไม่งั้นเม็ดที่คร่อมขอบแผ่นขาดครึ่ง */}
        <View pointerEvents="none" {...motion('still')} style={{ position: 'absolute', left: (1080 * v - width) / 2, top: (story ? 0 : -338 * u) - top, width, height: 1920 * u }}><SnowFlakes /></View>
        <Text {...motion('fade')} allowFontScaling={false} style={{ position: 'absolute', width: '100%', textAlign: 'center', top: 850 * v, lineHeight: 100 * v, fontFamily: font.textBold, fontSize: 56 * v, color: color.soot }}>
          เมอร์รี่คริสต์มาส
        </Text>
        <View {...motion('pop')} style={{ position: 'absolute', left: -12 * v, top: 655 * v }}>
          <SeasonFace size={330 * v} season="christmas" />
        </View>
      </View>
      <View {...motion('drop')} style={{ position: 'absolute', width, height: 170 * u }}><FairyLights /></View>
      <SeasonStats {...props} top={top + 1000 * v} bottom={(story ? 158 : 28) * u} big={story ? 230 : 156} />
    </View>
  );
};
