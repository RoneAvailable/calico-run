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

const text = (fontFamily: string, fontSize: number, ink = color.soot) => ({
  fontFamily,
  fontSize,
  lineHeight: Math.round(fontSize * 1.6), // สระบนล่างของสองบรรทัดจะได้ไม่ชนกัน
  color: ink,
});

/** ข้อความไทยทั้งแอปมีสี่ขนาด 14 16 20 28 ไม่ตั้งขนาดเองในหน้าไหน */
export const thai = {
  fine: text(font.text, 14, color.ash), // คำแนะนำกับตัวเล็ก
  body: text(font.text, 16),
  label: text(font.textMed, 16), // ชิป ลิงก์ และชื่อช่อง
  heading: text(font.textBold, 20), // ชื่อหมวดและปุ่ม
  title: text(font.textBold, 28), // ชื่อหน้า
};

const digits = (fontSize: number) => ({ fontFamily: font.numItalic, fontSize, lineHeight: Math.round(fontSize * 1.15), color: color.soot });

/** ตัวเลขมีสามขนาด 22 36 68 ส่วนระยะตอนวิ่งคิดจากขนาดจอใน RunScreen */
export const barlow = { small: digits(22), medium: digits(36), large: digits(68) };

/** ในกลุ่มเดียวกัน · จากชื่อถึงของข้างล่าง · ระหว่างกลุ่ม · ขอบจอ */
export const space = { inside: 8, control: 16, between: 32, edge: 20 };

export const radius = { button: 28, chip: 18, box: 12 }; // box คือช่องพิมพ์และกรอบรูป

/** ช่องพิมพ์ ตัวหนังสือเล็กกว่า 16 แล้ว Safari ซูมทั้งหน้าตอนแตะ */
export const input = {
  height: 48,
  paddingHorizontal: space.control,
  borderWidth: 1.5,
  borderColor: color.ash,
  borderRadius: radius.box,
  fontFamily: font.text,
  fontSize: 16,
  color: color.soot,
};
