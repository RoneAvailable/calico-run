import type { ReactNode } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { color as ink } from './theme';

const HORN = 'M4 8.5H7L12.5 4V20L7 15.5H4Q2.5 15.5 2.5 14V10Q2.5 8.5 4 8.5Z';

const ICONS = {
  back: <Path d="M15 4.5L7.5 12L15 19.5" />,
  next: <Path d="M9 4.5L16.5 12L9 19.5" />,
  down: <Path d="M4.5 9L12 16.5L19.5 9" />,
  search: (
    <>
      <Circle cx={10.25} cy={10.25} r={7.25} />
      <Path d="M15.5 15.5L21 21" />
    </>
  ),
  star: <Path d="M12 2.5L15 8.4L21.5 9.4L16.75 14L17.9 20.5L12 17.4L6.1 20.5L7.25 14L2.5 9.4L9 8.4Z" />,
  soundOn: <Path d={`${HORN}M16 8.5Q19 12 16 15.5M19 5.5Q24 12 19 18.5`} />,
  soundOff: <Path d={`${HORN}M16.5 9.5L21.5 14.5M21.5 9.5L16.5 14.5`} />,
  minus: <Path d="M4.5 12H19.5" />,
  plus: <Path d="M4.5 12H19.5M12 4.5V19.5" />,
  turn: <Path d="M20.5 9A9 9 0 0 0 5 6.5L3 9M3 3.5V9H8.5M3.5 15A9 9 0 0 0 19 17.5L21 15M21 20.5V15H15.5" />,
  line: <Path d="M4 20C3 13 10.5 15.5 12 11S14 4.5 20 4" />,
  top: <Path d="M4.5 3.5H19.5M12 21V8M6 13.5L12 7.5L18 13.5" />,
  face: (
    <>
      <Path d="M12 2.5C17.5 2.5 21.5 6.5 21.5 12V13.5Q21.5 15 20 16.5L16.5 20Q15 21.5 13.5 21.5H12C6.5 21.5 2.5 17.5 2.5 12S6.5 2.5 12 2.5ZM14 21V17.5Q14 14 17.5 14H21M8.5 14Q10 15.5 11.5 14" />
      <Path d="M8 10H8.01M15 10H15.01" strokeWidth={2.75} />
    </>
  ),
  trash: <Path d="M3 6H21M8 6V4.5Q8 2.5 10 2.5H14Q16 2.5 16 4.5V6M5 6L6 18Q6.25 21.5 9.5 21.5H14.5Q17.75 21.5 18 18L19 6M9.5 10V17M14.5 10V17" />,
} satisfies { [name: string]: ReactNode };

/** ไอคอนวาดเอง เส้นหนาเท่าแถบเมนู เป็นภาพประกอบเฉย ๆ ชื่อให้อ่านออกเสียงอยู่ที่ปุ่ม */
export function Icon({ name, size = 24, color = ink.soot }: { name: keyof typeof ICONS; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G fill={name === 'star' ? color : 'none'} stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name]}
      </G>
    </Svg>
  );
}
