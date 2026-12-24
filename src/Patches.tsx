import Svg, { Path } from 'react-native-svg';
import { color } from './theme';

// รอยเปรอะบนกรอบ 100 x 100 สลับดำกับส้ม
const BLOBS = [
  'M18 30C30 8 62 6 74 22C96 26 98 54 82 64C78 88 46 96 34 78C8 78 2 46 18 30Z',
  'M26 20C44 4 72 12 74 32C94 40 92 68 72 70C62 92 28 88 26 66C4 58 8 30 26 20Z',
  'M12 44C14 20 42 10 56 24C76 12 98 30 88 50C98 72 74 92 56 80C36 94 10 76 18 60C10 56 10 50 12 44Z',
];

/** รอยเปรอะหนึ่งรอย index เดียวกันได้รูปและสีเดิมเสมอ */
export function Patch({ index, size }: { index: number; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d={BLOBS[index % BLOBS.length]}
        fill={index % 2 ? color.soot : color.ginger}
        transform={`rotate(${(index * 67) % 360} 50 50)`}
      />
    </Svg>
  );
}
