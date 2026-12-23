# เว็บ Portfolio สมัครงาน

## ลองใช้ก่อนตั้งค่า
อัปขึ้นเว็บแล้วกด "เข้าโหมดแก้ไข" ด้านล่างสุดได้ทันที ข้อมูลจะอยู่ในเบราว์เซอร์เครื่องนั้นเท่านั้น
(เปิด index.html ด้วยการดับเบิลคลิกจะไม่ทำงาน ต้องเปิดผ่านเว็บเซิร์ฟเวอร์ เช่น `python -m http.server` แล้วเข้า http://localhost:8000)

## ส่วนที่ 1: ตั้งค่า Firebase (แบบ B)
1. เข้า https://console.firebase.google.com แล้วสร้าง Project (ใช้แพ็กเกจ Spark ฟรี ไม่ต้องเปิด Analytics)
2. Firestore Database > Create database > เลือก Production mode > เลือกภูมิภาคใกล้ไทย เช่น asia-southeast1
3. Authentication > Get started > เปิด Email/Password
4. Authentication > Users > Add user (อีเมลและรหัสผ่านของคุณ) แล้วคัดลอก **User UID**
5. Firestore Database > Rules > วางเนื้อหาจาก `firestore.rules` > แทน `PUT_YOUR_UID_HERE` ด้วย UID > Publish
6. Project settings > Your apps > กดไอคอน Web `</>` > คัดลอกค่า apiKey, authDomain, projectId, appId ไปใส่ใน `config.js`
7. Authentication > Settings > Authorized domains > เพิ่ม `ชื่อผู้ใช้.github.io`

## ส่วนที่ 2: Deploy ด้วย GitHub Pages
1. สร้าง repository แบบ Public ชื่อ `ชื่อผู้ใช้.github.io`
2. Add file > Upload files > ลากไฟล์ทั้งหมด (แตก zip ก่อน) > Commit changes
3. Settings > Pages > Deploy from a branch > `main` / `(root)` > Save
4. รอสักครู่ แล้วเปิด `https://ชื่อผู้ใช้.github.io`
5. กด "เข้าโหมดแก้ไข" > ล็อกอิน ครั้งแรกระบบจะสร้างข้อมูลตัวอย่างในฐานข้อมูลให้

## การเพิ่ม แก้ไข ลบข้อมูล
| ต้องการ | วิธี |
|---|---|
| เพิ่ม | ปุ่ม "+ เพิ่ม" ที่หัวข้อนั้น |
| แก้ไข / ลบ | ปุ่มใต้การ์ด |
| จัดลำดับ | ลากปุ่ม ⠿ หรือกด ↑ ↓ |
| ชื่อ รูป ช่องทางติดต่อ | แถบด้านบน > โปรไฟล์ |
| สี ตำแหน่งรูป | แถบด้านบน > รูปแบบเว็บ |
| ย้าย / ซ่อนส่วนของหน้าแรก | ลากหรือกดซ่อนที่หน้าแรก |

ประสบการณ์ การศึกษา และทักษะ แก้ที่หน้า Resume

## ทางเลือก: แบบ A (ไม่ใช้ฐานข้อมูล)
1. ปล่อย `config.js` ว่างไว้
2. เปิดเว็บ > เข้าโหมดแก้ไข > เพิ่ม แก้ ลบ ตามต้องการ
3. กด "สำรองข้อมูล" จะได้ไฟล์ `data.json`
4. ใน GitHub กด Add file > Upload files > วาง `data.json` > Commit
5. รอเว็บอัปเดต แล้วกด "ล้างแบบร่าง" เพื่อดูข้อมูลจากไฟล์จริง

ก่อนแก้รอบใหม่บนเครื่องอื่น ให้เปิดเว็บล่าสุดก่อน ไม่ต้องใช้ไฟล์เก่า

## ข้อควรระวัง
- ทุกคนเปิดอ่านข้อมูลในเว็บได้ ห้ามใส่เลขบัตรประชาชน ที่อยู่บ้าน วันเกิด และควรเบลอเลขประจำตัวบนเกียรติบัตร
- รูปถูกย่ออัตโนมัติและเก็บใน Firestore (ไม่ต้องใช้ Cloud Storage ซึ่งต้องใช้แพ็กเกจ Blaze)
- แพ็กเกจฟรีมีโควตาต่อวันและพื้นที่จำกัด ดูได้ที่ Firebase Console > Usage
- ก่อนแก้ครั้งใหญ่ กด "สำรองข้อมูล" เก็บไว้ (อย่าอัปไฟล์สำรองขึ้น GitHub ถ้าใช้แบบ B)
