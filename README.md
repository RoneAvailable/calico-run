# รถด่วน รัน (calico-run)

เว็บแอปนับระยะวิ่งด้วย GPS แล้วทำการ์ดใส่รูปกับสถิติ ธีมแมวสามสี เขียนด้วย Expo (React Native)

ระยะ เส้นทาง และรูปเก็บอยู่ในเครื่องของคนวิ่งเท่านั้น ไม่มีเซิร์ฟเวอร์ ข้อยกเว้นเดียวคือปุ่มถามอากาศ เมื่อแตะจะส่งพิกัดคร่าว ๆ (ราว 11 กม.) กับวันที่ไปถาม [Open-Meteo](https://open-meteo.com/)

## เพิ่มน้องเป็นธีม

ทุกธีมอยู่ใน `src/pets.ts` ไฟล์เดียว: ชื่อ หน้า สี อุ้งเท้า เสียงร้อง ตัวที่ยังไม่มีภาพจะขึ้นว่ายังไม่พร้อม

1. แมว: เพิ่มลายใน `scripts/draw-cat-faces.mjs` แล้วรัน `node scripts/draw-cat-faces.mjs` ตัวอื่นวาด SVG กรอบ 1024 ลง `assets/pets` เอง แล้วรันคำสั่งเดียวกันเพื่อคัดลอกไปหน้าเปิด
2. แปลงเป็น PNG พื้นใสกว้าง 640 ชื่อเดียวกันไว้ข้าง SVG
3. เพิ่มรายการใน `PETS` แล้วรัน `npm test` เทสต์จะเช็คว่าตัวหนังสืออ่านออกบนสีที่เลือก

```
npm install
npm run web        # เปิดในเครื่อง
npm test           # เทสต์สูตรระยะ
npm run typecheck
```

ข้อมูลสถานที่ใน `src/places.json` มาจาก © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) ใช้ภายใต้สัญญา ODbL สร้างใหม่ด้วย `node scripts/places.mjs` · ข้อมูลอากาศจาก [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
