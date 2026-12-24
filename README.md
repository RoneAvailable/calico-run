# รถด่วน รัน (calico-run)

เว็บแอปนับระยะวิ่งด้วย GPS แล้วทำการ์ดใส่รูปกับสถิติ ธีมแมวสามสี เขียนด้วย Expo (React Native)

ระยะ เส้นทาง และรูปเก็บอยู่ในเครื่องของคนวิ่งเท่านั้น ไม่ส่งขึ้นเซิร์ฟเวอร์

```
npm install
npm run web        # เปิดในเครื่อง
npm test           # เทสต์สูตรระยะ
npm run typecheck
```

ข้อมูลสถานที่ใน `src/places.json` มาจาก © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) ใช้ภายใต้สัญญา ODbL สร้างใหม่ด้วย `node scripts/places.mjs`
