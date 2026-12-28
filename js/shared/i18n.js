// สองภาษา: ข้อมูลภาษาอังกฤษเก็บในช่องชื่อเดิมต่อท้าย _en ถ้าไม่มีจะแสดงภาษาไทย
let lang = "th";
try { lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("lang") || "th"; } catch {}
lang = lang === "en" ? "en" : "th";
document.documentElement.lang = lang;

export const getLang = () => lang;
export function toggleLang() {
  lang = lang === "th" ? "en" : "th";
  document.documentElement.lang = lang;
  try { localStorage.setItem("lang", lang); } catch {}
}
export const L = (th, en) => lang === "en" ? en : th;
export function T(obj, key) {
  if (lang === "en") {
    if (obj?.[key + "_en"]) return obj[key + "_en"];
    // ปี พ.ศ. แสดงเป็น ค.ศ. ในภาษาอังกฤษ
    if (key === "year" && /^25\d\d$/.test(obj?.[key])) return String(obj[key] - 543);
  }
  return obj?.[key] ?? "";
}
export const TRANSLATABLE = ["name", "title", "roles", "status", "intro", "summary", "location", "org", "period", "desc", "category", "schedule", "tags", "problem", "action", "result", "text"];
