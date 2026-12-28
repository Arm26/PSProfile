// โครงสร้างข้อมูลที่หน้าบ้านและหลังบ้านใช้ร่วมกัน
export const ROLES = "วิศวกรไฟฟ้ากำลัง, งานซ่อมบำรุงเชิงป้องกัน, เขียนโปรแกรม PLC ควบคุมอัตโนมัติ, ระบบ IT และ IoT";
export const ROLES_EN = "Power electrical engineer, Preventive maintenance, PLC automation programming, IT and IoT systems";

// [id, ชื่อไทย, ชื่ออังกฤษ, แสดงในเมนูเป็นค่าเริ่มต้น]
export const PAGES = [
  ["home", "หน้าแรก", "Home", true], ["hr", "สรุปสำหรับ HR", "For recruiters", true], ["resume", "Resume", "Resume", true],
  ["timeline", "ไทม์ไลน์ทักษะ", "Skill timeline", false], ["certs", "เกียรติบัตร", "Certificates", true],
  ["portfolio", "ผลงานและกิจกรรม", "Portfolio", true], ["circuit", "ออกแบบวงจร", "Circuit lab", true],
  ["load", "คำนวณโหลด", "Load calculator", false], ["contact", "ติดต่อ", "Contact", true]
];

export const TYPES = {
  timeline: { name: "ไทม์ไลน์การพัฒนาทักษะ", en: "Skill timeline", fields: [["year", "ปี"], ["title", "ทักษะ / หัวข้อ"], ["desc", "รายละเอียด", "textarea"]] },
  experience: { name: "ประสบการณ์", en: "Experience", fields: [["title", "ตำแหน่ง"], ["org", "หน่วยงาน"], ["period", "ช่วงเวลา"], ["date", "วันที่เริ่ม (ใช้เรียงลำดับ)", "date"], ["dateEnd", "วันที่สิ้นสุด", "date"], ["desc", "หน้าที่และผลงาน", "textarea"]] },
  education: { name: "การศึกษา", en: "Education", fields: [["title", "วุฒิ / สาขา"], ["org", "สถาบัน"], ["period", "ช่วงเวลา"], ["date", "วันที่เริ่ม (ใช้เรียงลำดับ)", "date"], ["dateEnd", "วันที่สิ้นสุด", "date"], ["desc", "รายละเอียด", "textarea"]] },
  skills: { name: "ทักษะ", en: "Skills", fields: [["title", "หมวดทักษะ"], ["tags", "ทักษะ (คั่นด้วยจุลภาค ,)"]] },
  certs: { name: "เกียรติบัตร", en: "Certificates", fields: [["title", "ชื่อหลักสูตร"], ["org", "หน่วยงานที่ออก"], ["date", "วันที่เริ่มอบรม", "date"], ["dateEnd", "วันที่สิ้นสุด (ถ้าอบรมหลายวัน)", "date"], ["schedule", "รูปแบบวันอบรม (เช่น เฉพาะ ส.–อา.)"], ["year", "ปี (ใส่เมื่อไม่ทราบวันที่)"], ["hours", "จำนวนชั่วโมง"], ["category", "หมวดหมู่"], ["tags", "แท็ก (คั่นด้วยจุลภาค , ใส่ได้หลายอัน)"], ["image", "ภาพเกียรติบัตร", "image"], ["link", "ลิงก์ตรวจสอบ (https://)"]] },
  projects: { name: "ผลงาน", en: "Projects", fields: [["title", "ชื่อผลงาน"], ["desc", "สรุปสั้น (แสดงบนการ์ด)", "textarea"], ["problem", "เรื่องราว: ปัญหา", "textarea"], ["action", "เรื่องราว: สิ่งที่ทำ", "textarea"], ["result", "เรื่องราว: ผลลัพธ์", "textarea"], ["tags", "เทคโนโลยี (คั่นด้วยจุลภาค ,)"], ["image", "ภาพผลงาน", "image"], ["link", "ลิงก์ผลงาน (https://)"]] },
  activities: { name: "ภาพกิจกรรม", en: "Activities", fields: [["title", "ชื่อกิจกรรม"], ["year", "ปี"], ["desc", "รายละเอียด", "textarea"], ["image", "ภาพกิจกรรม", "image"]] }
};

export const BLOCKS = {
  heading: { name: "หัวข้อ", fields: [["text", "ข้อความหัวข้อ"]] },
  text: { name: "ข้อความ", fields: [["text", "ข้อความ", "textarea"]] },
  image: { name: "รูปภาพ", fields: [["image", "รูปภาพ", "image"], ["text", "คำบรรยายใต้ภาพ"]] },
  button: { name: "ปุ่มลิงก์", fields: [["text", "ข้อความบนปุ่ม"], ["url", "ลิงก์ (https://)"]] },
  video: { name: "วิดีโอ YouTube", fields: [["url", "ลิงก์ YouTube"], ["text", "คำบรรยาย"]] }
};

export const SITE_FIELDS = [["name", "ชื่อ-นามสกุล"], ["title", "ตำแหน่งที่สมัคร"], ["roles", "ความถนัด (ข้อความวิ่ง คั่นด้วยจุลภาค ,)"], ["status", "สถานะ"], ["intro", "คำแนะนำตัวสั้น", "textarea"], ["summary", "สรุปตัวเอง", "textarea"], ["email", "อีเมล"], ["phone", "โทรศัพท์"], ["location", "จังหวัด"], ["github", "ลิงก์ GitHub (https://)"], ["linkedin", "ลิงก์ LinkedIn (https://)"], ["photo", "รูปโปรไฟล์", "image"]];

export const THEMES = { control: "ห้องควบคุม (ไฮเทค)", blueprint: "พิมพ์เขียววิศวกรรม", minimal: "มินิมอลองค์กร" };

export const isPageId = (id) => /^pg-[\w-]{1,60}$/.test(id);
export const builtIn = (id) => PAGES.some((p) => p[0] === id);

// เมนู = ที่บันทึกไว้ + หน้ามาตรฐานที่ยังไม่มีในรายการ
export function menu(site) {
  const saved = (site.menu || []).filter((m) => builtIn(m.id) || site.pages?.[m.id]);
  const missing = PAGES.filter(([id]) => !saved.some((m) => m.id === id)).map(([id, label, , on]) => ({ id, label, on }));
  // ข้อมูลรุ่นเก่า (ก่อน menuVersion 2) ให้ซ่อนไทม์ไลน์กับคำนวณโหลดไว้ก่อน บันทึกเมนูครั้งแรกแล้วใช้ค่าที่เลือกเอง
  const all = [...saved, ...missing];
  return site.menuVersion === 2 ? all : all.map((m) => m.id === "timeline" || m.id === "load" ? { ...m, on: false } : m);
}
export function menuLabel(m, lang) {
  if (lang !== "en") return m.label;
  return m.label_en || PAGES.find((p) => p[0] === m.id)?.[2] || m.label;
}
// ส่วนของหน้าแรก: เติมแผงควบคุมให้ข้อมูลเดิมที่ยังไม่มี
export const homeBlocks = (site) => site.blocks.some((b) => b.id === "lab") ? site.blocks : [{ id: "lab", on: true }, ...site.blocks];
export const pageImages = (site) => Object.values(site.pages || {}).flatMap((p) => p.blocks.map((b) => b.image)).filter(Boolean);
export const themeOf = (site) => Object.hasOwn(THEMES, site.theme) ? site.theme : site.style === "clean" ? "minimal" : "control";
export const ofType = (data, type) => data.items.filter((i) => i.type === type).sort((a, b) => a.order - b.order);

// รายการที่เรียงตามวันที่ (ล่าสุดขึ้นก่อน) แทนการลากเรียงเอง
export const DATED = ["certs", "experience", "education"];
const MONTHS = ["ม\\.ค|มกราคม|jan", "ก\\.พ|กุมภาพันธ์|feb", "มี\\.ค|มีนาคม|mar", "เม\\.ย|เมษายน|apr", "พ\\.ค|พฤษภาคม|may", "มิ\\.ย|มิถุนายน|jun", "ก\\.ค|กรกฎาคม|jul", "ส\\.ค|สิงหาคม|aug", "ก\\.ย|กันยายน|sep", "ต\\.ค|ตุลาคม|oct", "พ\\.ย|พฤศจิกายน|nov", "ธ\\.ค|ธันวาคม|dec"];

export function when(item) {
  const exact = Date.parse(item.dateEnd || item.date || "");
  if (exact) return exact;
  // ข้อมูลเดิมที่ยังไม่ใส่วันที่ อ่านจากข้อความ ช่วงเวลา หรือ ปี
  const text = String(item.period || item.year || "").toLowerCase();
  if (/ปัจจุบัน|present|now/.test(text)) return Number.MAX_SAFE_INTEGER;
  const year = Number(text.match(/(19|20|25)\d\d/g)?.pop());
  if (!year) return 0;
  let month = 0, at = -1;
  MONTHS.forEach((pattern, i) => { for (const m of text.matchAll(new RegExp(pattern, "g"))) if (m.index > at) { at = m.index; month = i; } });
  return Date.UTC(year > 2400 ? year - 543 : year, month, 1);
}
export const sorted = (data, type) => DATED.includes(type) ? ofType(data, type).sort((a, b) => when(b) - when(a) || b.order - a.order) : ofType(data, type);
