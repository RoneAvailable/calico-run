import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { motion } from './motion';
import { pet } from './pets';
import { color } from './theme';

const DOG = pet.kind === 'dog';
const HEAD = DOG
  ? 'M50 124Q45 103 25 89Q9 77 10 55Q8 17 50 17Q92 17 90 55Q91 77 75 89Q55 103 50 124Z'
  : 'M50 124Q45 103 25 89Q9 77 10 55L13 13Q14 5 20 10L37 23Q50 19 63 23L80 10Q86 5 87 13L90 55Q91 77 75 89Q55 103 50 124Z';
// แมวเป็นแถบสีสองข้างหน้า หมาเป็นหูพับสองข้าง
const SIDES = DOG
  ? ['M32 18Q4 8 3 44Q3 70 14 68Q24 60 27 38Q28 26 32 18Z', 'M68 18Q96 8 97 44Q97 70 86 68Q76 60 73 38Q72 26 68 18Z']
  : ['M10 55L13 13Q14 5 20 10L37 23L46 21L41 42L45 62Q36 76 13 70Z', 'M90 55L87 13Q86 5 80 10L63 23L54 21L59 42L55 62Q64 76 87 70Z'];

/** หมุดแผนที่หัวเป็นน้องที่เลือก ขอบขาวรอบเส้นดำทำให้เห็นบนพื้นทุกสี */
export function Pin({ size }: { size: number }) {
  return (
    <View {...motion('drop')}>
      <Svg width={size} height={size * 1.25} viewBox="-4 -5 108 135">
        <Path d={HEAD} fill={color.fur} stroke={color.fur} strokeWidth={16} strokeLinejoin="round" />
        {!DOG && SIDES.map((d, i) => <Path key={d} d={d} fill={pet.palette.patch[1 - i]} />)}
        <Path d={HEAD} fill="none" stroke={color.soot} strokeWidth={7} strokeLinejoin="round" />
        {DOG && SIDES.map((d) => <Path key={d} d={d} fill={pet.palette.patch[0]} stroke={color.soot} strokeWidth={6} strokeLinejoin="round" />)}
        <Circle cx={29} cy={51} r={11} fill={color.eye} stroke={color.soot} strokeWidth={4} />
        <Circle cx={71} cy={51} r={11} fill={color.eye} stroke={color.soot} strokeWidth={4} />
        <Circle cx={30} cy={51} r={5} fill={color.soot} />
        <Circle cx={70} cy={51} r={5} fill={color.soot} />
        <Path d="M43 70H57L50 78Z" fill={color.pad} stroke={color.soot} strokeWidth={4} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}
