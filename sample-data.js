// ข้อมูลตัวอย่างทั้งหมด แก้ไขได้จากหน้าเว็บในโหมดแก้ไข
window.SAMPLE_DATA = {
  site: {
    name: "Pattaweekan [นามสกุล]",
    title: "วิศวกรไฟฟ้าและอิเล็กทรอนิกส์",
    status: "พร้อมร่วมงาน (ข้อมูลตัวอย่าง)",
    intro: "สนใจงานระบบควบคุมอัตโนมัติ การออกแบบวงจร และงานระบบไฟฟ้าในอาคารและโรงงาน",
    summary: "บัณฑิตสาขาวิศวกรรมไฟฟ้า (ตัวอย่าง) มีพื้นฐานการออกแบบวงจรอิเล็กทรอนิกส์ PLC และการเขียนแบบไฟฟ้า ชอบแก้ปัญหาหน้างานอย่างเป็นระบบ",
    email: "your.name@example.com",
    phone: "0X-XXXX-XXXX",
    location: "กรุงเทพมหานคร",
    github: "",
    linkedin: "",
    photo: "",
    color: "#1556b0",
    flip: false,
    blocks: [
      { id: "timeline", on: true },
      { id: "certs", on: true },
      { id: "projects", on: true },
      { id: "activities", on: true }
    ]
  },
  items: [
    { id: "t1", type: "timeline", order: 1, year: "2566", title: "พื้นฐานวงจรและเครื่องมือวัด", desc: "ออสซิลโลสโคป มัลติมิเตอร์ บัดกรี" },
    { id: "t2", type: "timeline", order: 2, year: "2567", title: "ไมโครคอนโทรลเลอร์", desc: "Arduino และ ESP32 อ่านค่าเซนเซอร์" },
    { id: "t3", type: "timeline", order: 3, year: "2568", title: "ระบบควบคุมอัตโนมัติ", desc: "PLC Ladder Diagram และ HMI" },
    { id: "t4", type: "timeline", order: 4, year: "2569", title: "ออกแบบ PCB และ IoT", desc: "KiCad และส่งข้อมูลขึ้นแดชบอร์ด" },
    { id: "x1", type: "experience", order: 1, title: "นักศึกษาฝึกงานวิศวกรรม", org: "บริษัทตัวอย่าง จำกัด", period: "มิ.ย. – ก.ย. 2568", desc: "ช่วยตรวจสอบตู้ควบคุมไฟฟ้า\nจัดทำแบบ Single Line Diagram\nบันทึกรายงานบำรุงรักษา" },
    { id: "e1", type: "education", order: 1, title: "วศ.บ. วิศวกรรมไฟฟ้า", org: "มหาวิทยาลัยตัวอย่าง", period: "2565 – 2569", desc: "โครงงาน: ระบบตรวจวัดพลังงานไฟฟ้าแบบ IoT" },
    { id: "s1", type: "skills", order: 1, title: "ระบบควบคุม", tags: "PLC, HMI, Motor Control, Sensor" },
    { id: "s2", type: "skills", order: 2, title: "อิเล็กทรอนิกส์และฝังตัว", tags: "Arduino, ESP32, C/C++, PCB Design" },
    { id: "s3", type: "skills", order: 3, title: "โปรแกรมออกแบบ", tags: "AutoCAD Electrical, KiCad, MATLAB" },
    { id: "s4", type: "skills", order: 4, title: "ภาษา", tags: "ไทย, อังกฤษ (สื่อสารได้)" },
    { id: "c1", type: "certs", order: 1, title: "การโปรแกรม PLC เบื้องต้น", org: "ศูนย์ฝึกอบรมตัวอย่าง", year: "2568", hours: "30", category: "ระบบควบคุม", image: "", link: "" },
    { id: "c2", type: "certs", order: 2, title: "ความปลอดภัยในการทำงานกับไฟฟ้า", org: "หน่วยงานตัวอย่าง", year: "2568", hours: "6", category: "ความปลอดภัย", image: "", link: "" },
    { id: "c3", type: "certs", order: 3, title: "การออกแบบ PCB", org: "สถาบันตัวอย่าง", year: "2569", hours: "12", category: "อิเล็กทรอนิกส์", image: "", link: "" },
    { id: "p1", type: "projects", order: 1, title: "ระบบตรวจวัดพลังงานไฟฟ้า IoT", desc: "โจทย์: ไม่ทราบการใช้ไฟรายอุปกรณ์\nสิ่งที่ทำ: ESP32 + เซนเซอร์กระแส + แดชบอร์ด\nผลลัพธ์: [ใส่ตัวเลขจริง]", tags: "ESP32, IoT", image: "", link: "" },
    { id: "p2", type: "projects", order: 2, title: "ชุดจำลองสายพานคัดแยกชิ้นงาน", desc: "โจทย์: ฝึกควบคุมสายการผลิต\nสิ่งที่ทำ: เขียน Ladder และหน้าจอ HMI\nผลลัพธ์: [ใส่ผลจริง]", tags: "PLC, HMI", image: "", link: "" },
    { id: "a1", type: "activities", order: 1, title: "ค่ายอาสาซ่อมระบบไฟฟ้าโรงเรียน", year: "2567", desc: "กิจกรรมตัวอย่าง", image: "" }
  ],
  images: {}
};
