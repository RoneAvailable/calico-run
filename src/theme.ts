import { pet } from './pets';

// ตั้งชื่อตามแมวสามสี: ดำ ส้ม ขาว ชมพูอุ้งเท้า เหลืองตาแมว · สี่สีเปลี่ยนตามน้องที่เลือกใน pets.ts
export const color = {
  soot: '#2B2422',
  ginger: pet.palette.main,
  fur: '#FFFFFF',
  pad: pet.palette.pad,
  padSoft: pet.palette.padSoft,
  eye: pet.palette.eye,
  ash: '#75665F',
  line: '#EBDFDA',
};

// ตัวเลขใช้ Barlow Condensed ข้อความไทยใช้ Anuphan (Barlow ไม่มีตัวอักษรไทย)
export const font = {
  num: 'BarlowCondensed_700Bold',
  numItalic: 'BarlowCondensed_800ExtraBold_Italic',
  text: 'Anuphan_400Regular',
  textMed: 'Anuphan_500Medium',
  textBold: 'Anuphan_700Bold',
};
