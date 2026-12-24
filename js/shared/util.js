export const $ = (s, el = document) => el.querySelector(s);
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const nl = (v) => esc(v).replace(/\n/g, "<br>");
export const safeUrl = (u) => /^https?:\/\//i.test(u || "") ? esc(u) : "";
export const tags = (s) => String(s || "").split(",").map((t) => t.trim()).filter(Boolean);
export function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3500);
}
export const errText = (e) => e?.code === "permission-denied" ? "บัญชีนี้ไม่มีสิทธิ์แก้ไข ตรวจ UID ใน firestore.rules" : (e?.message || "เกิดข้อผิดพลาด");
export async function run(fn, ok) {
  try { await fn(); if (ok) toast(ok); return true; }
  catch (e) { console.error(e); toast("ไม่สำเร็จ: " + errText(e)); return false; }
}
