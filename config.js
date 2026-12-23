// วางค่าจาก Firebase Console > Project settings > Your apps > Web app
// ถ้าปล่อย apiKey ว่างไว้ เว็บจะทำงานแบบ "ทดลอง" (เก็บข้อมูลในเบราว์เซอร์เครื่องนี้เท่านั้น)
// ค่าชุดนี้เปิดเผยได้ ความปลอดภัยอยู่ที่ไฟล์ firestore.rules
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  appId: ""
};
