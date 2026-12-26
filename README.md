# Blogging Platform API

โปรเจกต์ฝึก CRUD ด้วย JavaScript บน Node.js 24 ใช้ node:http และ node:sqlite ที่มีในตัว

## เริ่มต้นบน Windows

แตก ZIP แล้วเปิดโฟลเดอร์ที่มี package.json ใน VS Code เปิด Terminal และรันทีละบรรทัด

```powershell
node -v
ืnpm - v
npm test
npm install
npm run build
npm run dev
```

ใช้ Node.js 24 ขึ้นไป ไม่ต้องติดตั้งแพ็กเกจเพิ่ม หาก PowerShell บล็อก npm.ps1 ให้ใช้ npm.cmd แทน npm
เปิด http://127.0.0.1:3000/posts ในเบราว์เซอร์ ครั้งแรกจะเห็น [] กด Ctrl+C เพื่อหยุด
ใช้ npm start เพื่อรันแบบไม่รีสตาร์ตเมื่อแก้โค้ด ถ้าพอร์ตถูกใช้งาน ให้ตั้ง $env:PORT = "3001" ก่อนรัน แล้วแก้ @base ใน requests.http ให้ตรงกัน

## ทดลองส่งคำขอ

เปิด requests.http ด้วยส่วนขยาย REST Client ใน VS Code กด Send Request ที่ Create ก่อน
นำ id จากผลลัพธ์มาใส่ใน @id แล้วทดลองอ่าน แก้ไข และลบตามลำดับ
หรือใช้ Postman เลือก Body → raw → JSON สำหรับ POST และ PUT แล้วคัดลอก JSON จาก requests.http

| วิธี   | เส้นทาง          | ผลลัพธ์เมื่อสำเร็จ                          |
| ------ | ---------------- | ------------------------------------------- |
| POST   | /posts           | 201 พร้อมบทความและ Location                 |
| GET    | /posts           | 200 พร้อมอาร์เรย์                           |
| GET    | /posts?term=tech | 200 ค้นหาบางส่วนในชื่อ เนื้อหา หรือหมวดหมู่ |
| GET    | /posts/1         | 200 พร้อมบทความ                             |
| PUT    | /posts/1         | 200 พร้อมบทความที่แก้ไข                     |
| DELETE | /posts/1         | 204 ไม่มีเนื้อหาตอบกลับ                     |

POST และ PUT ต้องส่ง title, content, category เป็นข้อความที่ไม่ว่าง และ tags เป็นอาร์เรย์ข้อความ เช่น ["API"] หรือ []
ระบบสร้าง id, createdAt และ updatedAt เอง ใช้เวลา UTC รูปแบบ ISO 8601 และเก็บ tags เป็น JSON ในคอลัมน์ TEXT
ค้นหาด้วย SQL LIKE โดยถือว่า % และ \_ ที่ผู้ใช้พิมพ์เป็นตัวอักษรธรรมดา ไม่ค้นใน tags

หาก JSON ผิด ข้อมูลไม่ครบ หรือขนาดเกิน 1 MiB จะได้รับ 400 เช่น
`{"errors":["title must be a non-empty string"]}`
หากไม่พบ id จะได้รับ 404 และหากใช้ method ผิด เช่น PATCH จะได้รับ 405

## โครงสร้าง

- src/server.js เปิดฐานข้อมูลและเริ่มเซิร์ฟเวอร์บนเครื่องนี้
- src/app.js จับคู่เส้นทางกับ HTTP method และส่งผลลัพธ์
- src/validation.js อ่านและตรวจสอบ JSON
- src/posts.js จัดการข้อมูลผ่าน SQL แบบผูกพารามิเตอร์
- src/schema.sql กำหนดตาราง posts
- data/blog.db สร้างอัตโนมัติเมื่อรันครั้งแรก ไฟล์นี้ไม่ถูกติดตามโดย Git
- tests/posts.test.js ทดสอบโดยใช้ฐานข้อมูลแยกจากข้อมูลจริง

ตัวอย่างนี้ไม่มีระบบล็อกอิน การกำหนดสิทธิ์ หรือการแบ่งหน้า ใช้ฝึกบนเครื่องส่วนตัวเท่านั้น
