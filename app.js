import { createStore } from "./store.js";
import { labHtml, startLab, typing } from "./lab.js?v=3";
import { mountCircuit } from "./circuit.js?v=4";
import { mountLoad } from "./loadcalc.js?v=5";

const ROLES = "วิศวกรไฟฟ้ากำลัง, งานซ่อมบำรุงเชิงป้องกัน, เขียนโปรแกรม PLC ควบคุมอัตโนมัติ, ระบบ IT และ IoT";

const $ = (s, el = document) => el.querySelector(s);
const app = $("#app"), dlg = $("#dlg"), nav = $("#nav");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nl = (v) => esc(v).replace(/\n/g, "<br>");
const safeUrl = (u) => /^https?:\/\//i.test(u || "") ? esc(u) : "";
const tags = (s) => String(s || "").split(",").map((t) => t.trim()).filter(Boolean);

let store, data, editing = false, user = null, filter = "ทั้งหมด", sortables = [];

const PAGES = [["home", "หน้าแรก"], ["resume", "Resume"], ["timeline", "ไทม์ไลน์ทักษะ"], ["certs", "เกียรติบัตร"], ["portfolio", "ผลงานและกิจกรรม"], ["circuit", "ออกแบบวงจร"], ["load", "คำนวณโหลด"], ["contact", "ติดต่อ"]];
const TYPES = {
  timeline: { name: "ไทม์ไลน์การพัฒนาทักษะ", fields: [["year", "ปี"], ["title", "ทักษะ / หัวข้อ"], ["desc", "รายละเอียด", "textarea"]] },
  experience: { name: "ประสบการณ์", fields: [["title", "ตำแหน่ง"], ["org", "หน่วยงาน"], ["period", "ช่วงเวลา"], ["desc", "หน้าที่และผลงาน", "textarea"]] },
  education: { name: "การศึกษา", fields: [["title", "วุฒิ / สาขา"], ["org", "สถาบัน"], ["period", "ช่วงเวลา"], ["desc", "รายละเอียด", "textarea"]] },
  skills: { name: "ทักษะ", fields: [["title", "หมวดทักษะ"], ["tags", "ทักษะ (คั่นด้วยจุลภาค ,)"]] },
  certs: { name: "เกียรติบัตร", fields: [["title", "ชื่อหลักสูตร"], ["org", "หน่วยงานที่ออก"], ["year", "ปี"], ["hours", "จำนวนชั่วโมง"], ["category", "หมวดหมู่"], ["image", "ภาพเกียรติบัตร", "image"], ["link", "ลิงก์ตรวจสอบ (https://)"]] },
  projects: { name: "ผลงาน", fields: [["title", "ชื่อผลงาน"], ["desc", "โจทย์ สิ่งที่ทำ ผลลัพธ์", "textarea"], ["tags", "เทคโนโลยี (คั่นด้วยจุลภาค ,)"], ["image", "ภาพผลงาน", "image"], ["link", "ลิงก์ผลงาน (https://)"]] },
  activities: { name: "ภาพกิจกรรม", fields: [["title", "ชื่อกิจกรรม"], ["year", "ปี"], ["desc", "รายละเอียด", "textarea"], ["image", "ภาพกิจกรรม", "image"]] }
};
const BLOCKS = {
  heading: { name: "หัวข้อ", fields: [["text", "ข้อความหัวข้อ"]] },
  text: { name: "ข้อความ", fields: [["text", "ข้อความ", "textarea"]] },
  image: { name: "รูปภาพ", fields: [["image", "รูปภาพ", "image"], ["text", "คำบรรยายใต้ภาพ"]] },
  button: { name: "ปุ่มลิงก์", fields: [["text", "ข้อความบนปุ่ม"], ["url", "ลิงก์ (https://)"]] },
  video: { name: "วิดีโอ YouTube", fields: [["url", "ลิงก์ YouTube"], ["text", "คำบรรยาย"]] }
};
const isPageId = (id) => /^pg-[\w-]{1,60}$/.test(id);
const builtIn = (id) => PAGES.some((p) => p[0] === id);
// เมนู = ที่บันทึกไว้ + หน้ามาตรฐานที่ยังไม่มีในรายการ
function menu() {
  const saved = (data.site.menu || []).filter((m) => builtIn(m.id) || data.site.pages?.[m.id]);
  const missing = PAGES.filter(([id]) => !saved.some((m) => m.id === id)).map(([id, label]) => ({ id, label, on: true }));
  return [...saved, ...missing];
}
// ส่วนของหน้าแรก: เติมแผงควบคุมให้ข้อมูลเดิมที่ยังไม่มี
const homeBlocks = () => data.site.blocks.some((b) => b.id === "lab") ? data.site.blocks : [{ id: "lab", on: true }, ...data.site.blocks];
const pageImages = (site) => Object.values(site.pages || {}).flatMap((p) => p.blocks.map((b) => b.image)).filter(Boolean);
const SITE_FIELDS = [["name", "ชื่อ-นามสกุล"], ["title", "ตำแหน่งที่สมัคร"], ["roles", "ความถนัด (ข้อความวิ่ง คั่นด้วยจุลภาค ,)"], ["status", "สถานะ"], ["intro", "คำแนะนำตัวสั้น", "textarea"], ["summary", "สรุปตัวเอง (หน้า Resume)", "textarea"], ["email", "อีเมล"], ["phone", "โทรศัพท์"], ["location", "จังหวัด"], ["github", "ลิงก์ GitHub (https://)"], ["linkedin", "ลิงก์ LinkedIn (https://)"], ["photo", "รูปโปรไฟล์", "image"]];

const list = (type) => data.items.filter((i) => i.type === type).sort((a, b) => a.order - b.order);
const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3500); };
const errText = (e) => e?.code === "permission-denied" ? "บัญชีนี้ไม่มีสิทธิ์แก้ไข ตรวจ UID ใน firestore.rules" : (e?.message || "เกิดข้อผิดพลาด");
async function run(fn, ok) { try { await fn(); if (ok) toast(ok); return true; } catch (e) { console.error(e); toast("ไม่สำเร็จ: " + errText(e)); return false; } }
async function reload() { data = await store.load(); render(); }

/* ---------- การ์ด ---------- */
const img = (id, alt, cls, zoom) => id
  ? (zoom ? `<button class="shot" data-act="zoom" data-img="${esc(id)}" aria-label="ดูภาพ ${esc(alt)}"><img class="shot" data-src="${esc(id)}" alt="${esc(alt)}"></button>` : `<img class="${cls}" data-src="${esc(id)}" alt="${esc(alt)}">`)
  : `<div class="${cls}">ยังไม่มีรูป</div>`;

function card(it) {
  const link = safeUrl(it.link) ? `<p><a href="${safeUrl(it.link)}" target="_blank" rel="noopener">เปิดลิงก์ ↗</a></p>` : "";
  const chips = it.tags ? `<div class="chips">${tags(it.tags).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>` : "";
  let body;
  if (it.type === "timeline") body = `<div class="year">${esc(it.year)}</div><h3>${esc(it.title)}</h3><div class="muted">${nl(it.desc)}</div>`;
  else if (it.type === "experience" || it.type === "education") body = `<h3>${esc(it.title)}</h3><div>${esc(it.org)}</div><div class="year">${esc(it.period)}</div><div class="muted">${nl(it.desc)}</div>`;
  else if (it.type === "skills") body = `<h3>${esc(it.title)}</h3>${chips}`;
  else if (it.type === "certs") body = `${img(it.image, it.title, "shot", true)}<h3>${esc(it.title)}</h3><div class="muted">${esc([it.org, it.year, it.hours && it.hours + " ชั่วโมง"].filter(Boolean).join(" · "))}</div><div class="chips"><span class="chip">${esc(it.category || "อื่น ๆ")}</span></div>${link}`;
  else body = `${img(it.image, it.title, "shot", true)}<h3>${esc(it.title)}</h3>${it.year ? `<div class="year">${esc(it.year)}</div>` : ""}<p class="muted">${nl(it.desc)}</p>${chips}${link}`;
  const tools = editing ? `<div class="tools"><button class="btn small handle" aria-label="ลากเพื่อย้าย">⠿ ลาก</button><button class="btn small" data-act="up" aria-label="เลื่อนขึ้น">↑</button><button class="btn small" data-act="down" aria-label="เลื่อนลง">↓</button><button class="btn small" data-act="edit">แก้ไข</button><button class="btn small danger" data-act="del">ลบ</button></div>` : "";
  return `<article class="card" data-id="${esc(it.id)}">${body}${tools}</article>`;
}

function section(type, { limit, more, filtered } = {}) {
  let items = list(type), chips = "";
  if (filtered) {
    const cats = ["ทั้งหมด", ...new Set(items.map((i) => i.category || "อื่น ๆ"))];
    if (!cats.includes(filter)) filter = "ทั้งหมด";
    if (!editing) {
      chips = `<div class="chips no-print" style="margin-bottom:16px">${cats.map((c) => `<button class="chip ${c === filter ? "on" : ""}" data-act="filter" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
      if (filter !== "ทั้งหมด") items = items.filter((i) => (i.category || "อื่น ๆ") === filter);
    }
  }
  if (limit && !editing) items = items.slice(-limit);
  if (!items.length && !editing && ["activities", "projects"].includes(type)) return "";
  const layout = type === "timeline" ? "list timeline" : ["experience", "education", "skills"].includes(type) ? "list" : "grid";
  return `<section><div class="head"><h2>${TYPES[type].name}</h2>${editing ? `<button class="btn" data-act="add" data-type="${type}">+ เพิ่ม</button>` : more ? `<a href="#${more}">ดูทั้งหมด →</a>` : ""}</div>${chips}<div class="${layout}" data-sort="${type}">${items.map(card).join("")}</div></section>`;
}

/* ---------- หน้า ---------- */
function contactLinks() {
  const s = data.site;
  return [s.email && `อีเมล: <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`, s.phone && `โทร: ${esc(s.phone)}`, s.location && esc(s.location), safeUrl(s.github) && `<a href="${safeUrl(s.github)}" target="_blank" rel="noopener">GitHub</a>`, safeUrl(s.linkedin) && `<a href="${safeUrl(s.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`].filter(Boolean);
}

const VIEWS = {
  home() {
    const s = data.site;
    const hero = `<div class="herobox"><canvas id="circuit" aria-hidden="true"></canvas><div class="hero ${s.flip ? "flip" : ""}"><div class="text"><div class="year">${esc(s.status)}</div><h1>${esc(s.name)}</h1><h2>${esc(s.title)}</h2>${tags(s.roles ?? ROLES).length ? `<div class="term" aria-label="${esc(s.roles ?? ROLES)}"><span aria-hidden="true">&gt; </span><span id="term" aria-hidden="true"></span><i aria-hidden="true"></i></div>` : ""}<p class="muted">${nl(s.intro)}</p><div class="actions"><a class="btn primary" href="#resume">ดู Resume</a><a class="btn" href="#contact">ติดต่อ</a></div></div><div class="pic">${img(s.photo, "รูปโปรไฟล์ " + s.name, "photo")}</div></div></div>` + stats();
    const blocks = homeBlocks().filter((b) => b.on || editing).map((b) => {
      const html = b.id === "lab" ? labHtml() : section(b.id, { limit: 3, more: b.id === "projects" || b.id === "activities" ? "portfolio" : b.id });
      return editing ? `<div class="block editing ${b.on ? "" : "off"}" data-block="${b.id}"><button class="btn small block-handle handle">⠿ ลากย้ายทั้งส่วน</button> <button class="btn small" data-act="toggle" data-block="${b.id}">${b.on ? "ซ่อนส่วนนี้" : "แสดงส่วนนี้"}</button>${html}</div>` : html;
    }).join("");
    return hero + `<div id="blocks">${blocks}</div>`;
  },
  resume() {
    const s = data.site;
    return `<section><div class="head"><div><h1>${esc(s.name)}</h1><h2>${esc(s.title)}</h2></div><button class="btn primary no-print" data-act="print">บันทึกเป็น PDF / พิมพ์</button></div><div class="chips">${contactLinks().map((c) => `<span class="chip">${c}</span>`).join("")}</div><p>${nl(s.summary)}</p></section>${section("experience")}${section("education")}${section("skills")}<section><h2>การอบรมและเกียรติบัตร</h2><ul>${list("certs").map((c) => `<li>${esc(c.title)} — ${esc(c.org)} (${esc(c.year)})</li>`).join("")}</ul></section>`;
  },
  circuit: () => `<div id="cad"></div>`,
  load: () => `<div id="loadcalc"></div>`,
  timeline: () => section("timeline"),
  certs: () => section("certs", { filtered: true }),
  portfolio: () => section("projects") + section("activities") || `<p class="wrap">ยังไม่มีผลงาน</p>`,
  contact: () => `<section><h1>ติดต่อ</h1><div class="card">${contactLinks().map((c) => `<p>${c}</p>`).join("")}</div></section>`
};

function blockHtml(b) {
  let body = "";
  if (b.type === "heading") body = `<h2>${esc(b.text)}</h2>`;
  else if (b.type === "text") body = `<p>${nl(b.text)}</p>`;
  else if (b.type === "image") body = `<figure>${b.image ? img(b.image, b.text || "รูปภาพ", "shot", true) : img("", "", "shot")}${b.text ? `<figcaption class="muted">${esc(b.text)}</figcaption>` : ""}</figure>`;
  else if (b.type === "button") body = safeUrl(b.url) ? `<p><a class="btn primary" href="${safeUrl(b.url)}" target="_blank" rel="noopener">${esc(b.text || "เปิดลิงก์")}</a></p>` : editing ? `<p class="muted">ปุ่มนี้ยังไม่มีลิงก์ https://</p>` : "";
  else if (b.type === "video") {
    const id = String(b.url || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/)?.[1];
    body = id ? `<iframe class="video" src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(b.text || "วิดีโอ")}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>${b.text ? `<p class="muted">${esc(b.text)}</p>` : ""}` : editing ? `<p class="muted">ลิงก์ YouTube ไม่ถูกต้อง</p>` : "";
  }
  const tools = editing ? `<div class="tools"><button class="btn small handle">⠿ ลาก</button><button class="btn small" data-act="bup" aria-label="เลื่อนขึ้น">↑</button><button class="btn small" data-act="bdown" aria-label="เลื่อนลง">↓</button><button class="btn small" data-act="bedit">แก้ไข</button><button class="btn small danger" data-act="bdel">ลบ</button></div>` : "";
  return `<div class="pblock ${editing ? "card" : "reveal"}" data-bid="${esc(b.id)}">${body}${tools}</div>`;
}
function customView(id) {
  const pg = data.site.pages[id];
  const label = menu().find((m) => m.id === id)?.label || "หน้าใหม่";
  const add = editing ? `<div class="actions addbar"><b>+ เพิ่มบล็อก:</b>${Object.entries(BLOCKS).map(([k, v]) => `<button class="btn small" data-act="badd" data-kind="${k}">${v.name}</button>`).join("")}</div>` : "";
  return `<section><h1>${esc(label)}</h1>${add}<div class="list" id="pageBlocks">${pg.blocks.map(blockHtml).join("") || (editing ? "" : `<p class="muted">ยังไม่มีเนื้อหา</p>`)}</div></section>`;
}
const currentPage = () => {
  const h = location.hash.slice(1);
  return VIEWS[h] || (isPageId(h) && data.site.pages?.[h]) ? h : "home";
};
async function savePage(id, blocks, msg = "บันทึกแล้ว") {
  const pages = { ...data.site.pages, [id]: { blocks } };
  const ok = await run(() => store.saveSite({ ...data.site, pages }), msg);
  await reload();
  return ok;
}
function editBlock(kind, block) {
  const id = currentPage(), blocks = data.site.pages[id].blocks;
  const value = block || { id: crypto.randomUUID(), type: kind };
  openForm((block ? "แก้ไข" : "เพิ่ม") + BLOCKS[kind].name, BLOCKS[kind].fields, value, (next) => {
    const all = block ? blocks.map((b) => b.id === next.id ? next : b) : [...blocks, next];
    return store.saveSite({ ...data.site, pages: { ...data.site.pages, [id]: { blocks: all } } });
  });
}

/* ---------- จัดการเมนู ---------- */
function menuForm() {
  let items = menu().map((m) => ({ ...m }));
  dlg.className = "";
  dlg.innerHTML = `<form><h2>จัดการเมนู</h2><p class="muted">ลาก ⠿ เพื่อเรียง แก้ชื่อได้ในช่อง ติ๊กออกเพื่อซ่อน</p><div id="menuList"></div><button type="button" class="btn" id="addPage" style="margin-bottom:16px">+ สร้างหน้าใหม่</button><div class="actions"><button class="btn primary" type="submit">บันทึก</button><button type="button" class="btn" data-close>ยกเลิก</button></div></form>`;
  const box = $("#menuList", dlg);
  const read = () => items = [...box.children].map((r) => ({ id: r.dataset.mid, label: $("input[type=text]", r).value.trim(), on: $("input[type=checkbox]", r).checked }));
  const draw = () => box.innerHTML = items.map((m) => `<div class="order" data-mid="${esc(m.id)}"><span class="handle" aria-hidden="true">⠿</span><input type="checkbox" aria-label="แสดงในเมนู" ${m.on ? "checked" : ""} ${m.id === "home" ? "disabled" : ""}><input type="text" aria-label="ชื่อเมนู" value="${esc(m.label)}" maxlength="40" required><button type="button" class="btn small" data-move="-1" aria-label="เลื่อนขึ้น">↑</button><button type="button" class="btn small" data-move="1" aria-label="เลื่อนลง">↓</button>${builtIn(m.id) ? "" : `<button type="button" class="btn small danger" data-remove aria-label="ลบหน้า">ลบ</button>`}</div>`).join("");
  draw();
  const sorter = window.Sortable ? new Sortable(box, { handle: ".handle", animation: 150 }) : null;
  box.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const i = [...box.children].indexOf(btn.closest(".order"));
    read();
    if (btn.dataset.move) {
      const j = i + Number(btn.dataset.move);
      if (j >= 0 && j < items.length) [items[i], items[j]] = [items[j], items[i]];
    } else items.splice(i, 1);
    draw();
  };
  $("#addPage", dlg).onclick = () => { read(); items.push({ id: "pg-" + crypto.randomUUID().slice(0, 8), label: "หน้าใหม่", on: true }); draw(); box.lastElementChild.querySelector("input[type=text]").select(); };
  dlg.onclose = () => { sorter?.destroy(); dlg.onclose = null; };
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    read();
    const old = data.site.pages || {};
    const pages = Object.fromEntries(items.filter((m) => !builtIn(m.id)).map((m) => [m.id, old[m.id] || { blocks: [] }]));
    const gone = Object.keys(old).filter((id) => !pages[id]);
    if (gone.length && !confirm(`ลบ ${gone.length} หน้า พร้อมเนื้อหาในหน้านั้น?`)) return;
    if (!await run(() => store.saveSite({ ...data.site, menu: items, pages }), "บันทึกเมนูแล้ว")) return;
    for (const b of gone.flatMap((id) => old[id].blocks)) if (b.image) await store.removeImage(b.image).catch(() => {});
    dlg.close();
    await reload();
  };
  dlg.showModal();
}

/* ---------- ลูกเล่น ---------- */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let lastPage = "", stopFx = () => {};
const fxOn = () => data.site.fx !== false && !calm.matches;

// ลายวงจร: จุดเชื่อมกันด้วยเส้น และมีสัญญาณไฟวิ่งตามเส้น
function circuit(canvas) {
  const g = canvas.getContext("2d");
  let w, h, paths = [], frame;
  const size = () => {
    w = canvas.width = canvas.offsetWidth; h = canvas.height = canvas.offsetHeight;
    paths = Array.from({ length: Math.max(6, Math.round(w / 90)) }, (_, i) => {
      const x = Math.random() * w, y = (i * 67) % h, dx = 60 + Math.random() * 120, dy = (Math.random() < .5 ? -1 : 1) * (20 + Math.random() * 50);
      return { pts: [[x, y], [x + dx, y], [x + dx + Math.abs(dy), y + dy], [x + dx * 2, y + dy]], t: Math.random(), v: .002 + Math.random() * .003 };
    });
  };
  const draw = () => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = getComputedStyle(canvas).color;
    for (const p of paths) {
      g.globalAlpha = .18; g.lineWidth = 1.5; g.beginPath();
      p.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.stroke();
      for (const [x, y] of [p.pts[0], p.pts[3]]) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.stroke(); }
      const seg = Math.min(2, Math.floor(p.t * 3)), k = p.t * 3 - seg, [a, b] = [p.pts[seg], p.pts[seg + 1]];
      g.globalAlpha = .85; g.shadowBlur = 10; g.shadowColor = g.fillStyle;
      g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 2.5, 0, 7); g.fill();
      g.shadowBlur = 0;
      p.t = (p.t + p.v) % 1;
    }
    frame = requestAnimationFrame(draw);
  };
  size(); draw();
  addEventListener("resize", size);
  return () => { cancelAnimationFrame(frame); removeEventListener("resize", size); };
}

function effects(newPage) {
  stopFx(); stopFx = () => {};
  const canvas = $("#circuit");
  const stops = [];
  const cad = $("#cad");
  if (cad) stops.push(mountCircuit(cad, {
    editing, toast, published: list("circuits"),
    publish: async (title, json) => {
      const item = { id: crypto.randomUUID(), type: "circuits", order: Math.max(0, ...list("circuits").map((i) => i.order)) + 1, title, data: json };
      if (await run(() => store.saveItems([item]), "เผยแพร่แล้ว")) await reload();
    },
    unpublish: async (id) => { if (await run(() => store.removeItem(id), "ลบแล้ว")) await reload(); }
  }));
  if (canvas && fxOn()) stops.push(circuit(canvas));
  const lab = $(".lab"), term = $("#term");
  if (lab) stops.push(startLab(lab, fxOn()));
  if (term) stops.push(typing(term, tags(data.site.roles ?? ROLES), fxOn()));
  const calc = $("#loadcalc");
  if (calc) mountLoad(calc, toast);
  stopFx = () => stops.forEach((f) => f());
  if (!newPage || editing || cad || calc || !fxOn() || !window.IntersectionObserver) return;
  const io = new IntersectionObserver((list) => list.forEach((en) => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    en.target.classList.add("in");
    const n = Number(en.target.dataset.count);
    if (n) {
      const num = $("b", en.target), start = performance.now();
      const tick = (now) => { const k = Math.max(0, Math.min(1, (now - start) / 900)); num.textContent = Math.round(n * k); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  }), { threshold: .12 });
  app.querySelectorAll(".card,.reveal,.head").forEach((el) => { el.classList.add("anim"); io.observe(el); });
}

function stats() {
  const skills = list("skills").flatMap((s) => tags(s.tags)).length;
  return `<div class="stats">${[[list("certs").length, "เกียรติบัตร"], [list("projects").length, "ผลงาน"], [skills, "ทักษะ"]].map(([n, l]) => `<div class="stat reveal" data-count="${n}"><b>${n}</b><span>${l}</span></div>`).join("")}</div>`;
}

function render() {
  const page = currentPage();
  const newPage = page !== lastPage;
  lastPage = page;
  const s = data.site;
  if (/^#[0-9a-f]{6}$/i.test(s.color)) {
    const dark = document.documentElement.dataset.mode === "dark";
    document.documentElement.style.setProperty("--accent", dark ? `color-mix(in srgb, ${s.color} 40%, white)` : s.color);
    document.documentElement.style.setProperty("--on-accent", dark ? "#08152b" : "#fff");
  }
  document.body.classList.toggle("hitech", s.style !== "clean");
  $("#brand").textContent = s.name;
  document.title = `${s.name} | ${s.title}`;
  $("#footText").textContent = `© ${s.name}`;
  nav.innerHTML = menu().filter((m) => m.on || m.id === "home").map((m) => `<a href="#${esc(m.id)}" class="${m.id === page ? "on" : ""}">${esc(m.label)}</a>`).join("");
  app.innerHTML = VIEWS[page] ? VIEWS[page]() : customView(page);
  renderBar();
  app.querySelectorAll("[data-src]").forEach(async (el) => { try { el.src = await store.image(el.dataset.src); } catch {} });
  bindSort();
  effects(newPage);
}

function renderBar() {
  const bar = $("#bar");
  bar.hidden = !editing;
  $("#loginBtn").textContent = editing ? "ออกจากโหมดแก้ไข" : "เข้าโหมดแก้ไข";
  const local = store.mode === "local";
  bar.innerHTML = editing ? `<b>โหมดแก้ไข ${local ? "(ทดลอง: บันทึกในเครื่องนี้)" : "(บันทึกขึ้นฐานข้อมูลทันที)"}</b><button class="btn small" data-act="profile">โปรไฟล์</button><button class="btn small" data-act="menu">จัดการเมนู</button><button class="btn small" data-act="style">รูปแบบเว็บ</button><button class="btn small" data-act="export">สำรองข้อมูล</button><button class="btn small" data-act="import">นำเข้า</button>${local ? `<button class="btn small danger" data-act="reset">ล้างแบบร่าง</button>` : ""}` : "";
}

/* ---------- ลากวาง ---------- */
function bindSort() {
  sortables.forEach((s) => s.destroy());
  sortables = [];
  if (!editing || !window.Sortable) return;
  app.querySelectorAll("[data-sort]").forEach((el) => sortables.push(new Sortable(el, {
    handle: ".card .handle", animation: 150,
    onEnd: () => saveOrder([...el.children].map((c) => c.dataset.id))
  })));
  const pageBox = $("#pageBlocks");
  if (pageBox) sortables.push(new Sortable(pageBox, {
    handle: ".handle", animation: 150,
    onEnd: () => {
      const id = currentPage(), all = data.site.pages[id].blocks;
      savePage(id, [...pageBox.children].map((c) => all.find((b) => b.id === c.dataset.bid)), "บันทึกลำดับแล้ว");
    }
  }));
  const blocks = $("#blocks");
  if (blocks) sortables.push(new Sortable(blocks, {
    handle: ".block-handle", animation: 150,
    onEnd: async () => {
      const ids = [...blocks.children].map((c) => c.dataset.block);
      const site = { ...data.site, blocks: ids.map((id) => homeBlocks().find((b) => b.id === id)) };
      await run(() => store.saveSite(site), "บันทึกลำดับแล้ว");
      await reload();
    }
  }));
}
async function saveOrder(ids) {
  const changed = ids.map((id, i) => ({ ...data.items.find((x) => x.id === id), order: i + 1 }));
  await run(() => store.saveItems(changed), "บันทึกลำดับแล้ว");
  await reload();
}

/* ---------- ฟอร์ม ---------- */
function resize(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type.startsWith("image/")) return reject(new Error("กรุณาเลือกไฟล์รูปภาพ (ถ้าเป็น PDF ให้บันทึกเป็นรูปก่อน)"));
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      let max = 1400, q = 0.85, out;
      const c = document.createElement("canvas");
      do {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", q);
        max *= 0.85; q = Math.max(0.6, q - 0.05);
      } while (out.length > 400000 && max > 300);
      resolve(out);
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("เปิดรูปนี้ไม่ได้ ลองใช้ JPG หรือ PNG")); };
    im.src = url;
  });
}

function openForm(title, fields, values, onSave) {
  const pending = {}; // ฟิลด์รูปที่เปลี่ยน: dataURL หรือ "" เมื่อลบรูป
  dlg.className = "";
  dlg.innerHTML = `<form><h2>${esc(title)}</h2>${fields.map(([k, label, kind]) => {
    if (kind === "image") return `<div>${esc(label)}</div><div class="drop" data-key="${k}" tabindex="0" role="button"><img alt="" hidden><span>ลากรูปมาวาง หรือแตะเพื่อเลือก</span><input type="file" accept="image/*" hidden></div><button type="button" class="btn small danger" data-clear="${k}" style="margin-bottom:12px">ลบรูป</button>`;
    if (kind === "textarea") return `<label>${esc(label)}<textarea name="${k}">${esc(values[k])}</textarea></label>`;
    return `<label>${esc(label)}<input name="${k}" value="${esc(values[k])}" ${k === "title" || k === "name" ? "required" : ""}></label>`;
  }).join("")}<div class="actions"><button class="btn primary" type="submit">บันทึก</button><button class="btn" type="button" data-close>ยกเลิก</button></div></form>`;
  dlg.querySelectorAll(".drop").forEach((zone) => {
    const key = zone.dataset.key, input = $("input", zone), pic = $("img", zone);
    const show = (src) => { pic.hidden = !src; if (src) pic.src = src; else pic.removeAttribute("src"); };
    if (values[key]) store.image(values[key]).then(show).catch(() => {});
    const take = (f) => run(async () => { pending[key] = await resize(f); show(pending[key]); });
    zone.onclick = (e) => { if (e.target !== input) input.click(); };
    zone.onkeydown = (e) => { if (e.key === "Enter") input.click(); };
    input.onchange = () => input.files[0] && take(input.files[0]);
    zone.ondragover = (e) => { e.preventDefault(); zone.classList.add("over"); };
    zone.ondragleave = () => zone.classList.remove("over");
    zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove("over"); take(e.dataTransfer.files[0]); };
    $(`[data-clear="${key}"]`, dlg).onclick = () => { pending[key] = ""; show(""); };
  });
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("[type=submit]", dlg);
    btn.disabled = true;
    const next = { ...values };
    new FormData(e.target).forEach((v, k) => next[k] = v.trim());
    const added = [], old = [];
    const ok = await run(async () => {
      for (const [k, v] of Object.entries(pending)) {
        if (values[k]) old.push(values[k]);
        next[k] = v ? await store.addImage(v) : "";
        if (next[k]) added.push(next[k]);
      }
      await onSave(next);
    }, "บันทึกแล้ว");
    if (ok) {
      for (const id of old) await store.removeImage(id).catch(() => {});
      dlg.close(); await reload();
    } else {
      for (const id of added) await store.removeImage(id).catch(() => {});
      btn.disabled = false;
    }
  };
  dlg.showModal();
}

function editItem(type, item) {
  const value = item || { id: crypto.randomUUID(), type, order: Math.max(0, ...list(type).map((i) => i.order)) + 1 };
  openForm((item ? "แก้ไข" : "เพิ่ม") + TYPES[type].name, TYPES[type].fields, value, (next) => store.saveItems([next]));
}

function styleForm() {
  const s = data.site;
  dlg.className = "";
  dlg.innerHTML = `<form><h2>รูปแบบเว็บ</h2><label>สีหลัก<input type="color" name="color" value="${esc(s.color)}"></label><div class="chips" style="margin-bottom:12px">${[["น้ำเงิน", "#1556b0"], ["น้ำเงินกรมท่า", "#1b2f6b"], ["ฟ้าเข้ม", "#0b6a99"]].map(([n, c]) => `<button type="button" class="chip" data-color="${c}">${n}</button>`).join("")}</div><label>สไตล์เว็บ<select name="style"><option value="hitech">ไฮเทค</option><option value="clean" ${s.style === "clean" ? "selected" : ""}>เรียบ</option></select></label><label class="row"><input type="checkbox" name="flip" ${s.flip ? "checked" : ""}>ย้ายรูปโปรไฟล์ไปด้านซ้าย</label><label class="row"><input type="checkbox" name="fx" ${s.fx === false ? "" : "checked"}>เปิดลูกเล่นภาพเคลื่อนไหว</label><p class="muted">ลำดับส่วนต่าง ๆ ของหน้าแรก ลากได้ที่หน้าแรกโดยตรง</p><div class="actions"><button class="btn primary">บันทึก</button><button type="button" class="btn" data-close>ยกเลิก</button></div></form>`;
  dlg.querySelectorAll("[data-color]").forEach((b) => b.onclick = () => $("[name=color]", dlg).value = b.dataset.color);
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    if (await run(() => store.saveSite({ ...data.site, color: f.color.value, flip: f.flip.checked, fx: f.fx.checked, style: f.elements.style.value }), "บันทึกแล้ว")) { dlg.close(); await reload(); }
  };
  dlg.showModal();
}

/* ---------- สำรอง / นำเข้า ---------- */
async function exportData() {
  await run(async () => {
    const images = {};
    for (const id of [data.site.photo, ...data.items.map((i) => i.image), ...pageImages(data.site)].filter(Boolean)) images[id] = await store.image(id);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...data, images }, null, 1)], { type: "application/json" }));
    a.download = "data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "ดาวน์โหลด data.json แล้ว");
}
function importData() {
  const input = document.createElement("input");
  input.type = "file"; input.accept = ".json,application/json";
  input.onchange = () => run(async () => {
    const next = JSON.parse(await input.files[0].text());
    const okId = (x) => typeof x === "string" && /^[\w-]{1,80}$/.test(x);
    if (!next.site || !Array.isArray(next.site.blocks) || !next.site.blocks.every((b) => TYPES[b.id] || b.id === "lab") || !Array.isArray(next.items) || !next.items.every((i) => okId(i.id) && (TYPES[i.type] || i.type === "circuits")) || !Object.keys(next.images || {}).every(okId)) throw new Error("ไฟล์ไม่ใช่ข้อมูลของเว็บนี้");
    const pagesOk = Object.entries(next.site.pages || {}).every(([id, p]) => isPageId(id) && Array.isArray(p.blocks) && p.blocks.every((b) => okId(b.id) && BLOCKS[b.type]));
    const menuOk = (next.site.menu || []).every((m) => builtIn(m.id) || isPageId(m.id));
    if (!pagesOk || !menuOk) throw new Error("ข้อมูลเมนูหรือหน้าในไฟล์ไม่ถูกต้อง");
    if (!confirm("แทนที่ข้อมูลทั้งหมดด้วยไฟล์นี้?")) return;
    await store.replaceAll(next);
    await reload();
    toast("นำเข้าแล้ว");
  });
  input.click();
}

/* ---------- เหตุการณ์ ---------- */
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act, id = el.closest("[data-id]")?.dataset.id, item = data.items.find((i) => i.id === id);
  if (act === "print") window.print();
  else if (act === "filter") { filter = el.dataset.cat; render(); }
  else if (act === "zoom") {
    dlg.className = "wide";
    dlg.innerHTML = `<img alt="ภาพขนาดเต็ม"><div class="actions"><button class="btn" autofocus>ปิด</button></div>`;
    $("button", dlg).onclick = () => dlg.close();
    await run(async () => { $("img", dlg).src = await store.image(el.dataset.img); dlg.showModal(); });
  }
  else if (!editing) return;
  else if (act === "menu") menuForm();
  else if (act === "badd") editBlock(el.dataset.kind);
  else if (["bedit", "bdel", "bup", "bdown"].includes(act)) {
    const pid = currentPage(), blocks = [...data.site.pages[pid].blocks];
    const i = blocks.findIndex((b) => b.id === el.closest("[data-bid]").dataset.bid), b = blocks[i];
    if (act === "bedit") editBlock(b.type, b);
    else if (act === "bdel") {
      if (!confirm("ลบบล็อกนี้?")) return;
      blocks.splice(i, 1);
      if (await savePage(pid, blocks, "ลบแล้ว") && b.image) await store.removeImage(b.image).catch(() => {});
    } else {
      const j = i + (act === "bup" ? -1 : 1);
      if (j < 0 || j >= blocks.length) return;
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      await savePage(pid, blocks, "บันทึกลำดับแล้ว");
    }
  }
  else if (act === "add") editItem(el.dataset.type);
  else if (act === "edit") editItem(item.type, item);
  else if (act === "del") {
    if (!confirm(`ลบ "${item.title}" ?`)) return;
    if (await run(() => store.removeItem(id), "ลบแล้ว")) {
      if (item.image) await store.removeImage(item.image).catch(() => {});
      await reload();
    }
  }
  else if (act === "up" || act === "down") {
    const ids = list(item.type).map((i) => i.id), a = ids.indexOf(id), b = a + (act === "up" ? -1 : 1);
    if (b >= 0 && b < ids.length) { [ids[a], ids[b]] = [ids[b], ids[a]]; await saveOrder(ids); }
  }
  else if (act === "toggle") {
    const blocks = homeBlocks().map((b) => b.id === el.dataset.block ? { ...b, on: !b.on } : b);
    await run(() => store.saveSite({ ...data.site, blocks })); await reload();
  }
  else if (act === "profile") openForm("โปรไฟล์", SITE_FIELDS, { roles: ROLES, ...data.site }, (next) => store.saveSite(next));
  else if (act === "style") styleForm();
  else if (act === "export") exportData();
  else if (act === "import") importData();
  else if (act === "reset" && confirm("ลบแบบร่างในเครื่องนี้ แล้วกลับไปใช้ข้อมูลเริ่มต้น?")) { await store.reset(); location.reload(); }
});

async function startEditing() {
  if (store.empty) {
    const ok = await run(() => store.replaceAll({ ...window.SAMPLE_DATA }), "สร้างข้อมูลเริ่มต้นในฐานข้อมูลแล้ว");
    if (!ok) return;
  }
  editing = true;
  await reload();
}

$("#loginBtn").onclick = async () => {
  if (editing) { editing = false; if (store.mode === "firebase") await store.logout(); return render(); }
  if (store.mode === "local") return startEditing();
  if (user) return startEditing();
  dlg.className = "";
  dlg.innerHTML = `<form><h2>เข้าสู่ระบบเจ้าของเว็บ</h2><label>อีเมล<input type="email" name="email" autocomplete="username" required></label><label>รหัสผ่าน<input type="password" name="pass" autocomplete="current-password" required></label><div class="actions"><button class="btn primary">เข้าสู่ระบบ</button><button type="button" class="btn" data-close>ยกเลิก</button></div></form>`;
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    try { user = (await store.login(e.target.email.value, e.target.pass.value)).user; }
    catch { return toast("อีเมลหรือรหัสผ่านไม่ถูกต้อง"); }
    dlg.close();
    await startEditing();
  };
  dlg.showModal();
};

addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  $("#progress").style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
}, { passive: true });

addEventListener("pointermove", (e) => {
  const card = e.target.closest?.(".card,.stat");
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--mx", e.clientX - box.left + "px");
  card.style.setProperty("--my", e.clientY - box.top + "px");
}, { passive: true });

const themeBtn = $("#themeBtn");
function setMode(mode) {
  document.documentElement.dataset.mode = mode;
  themeBtn.textContent = mode === "dark" ? "โหมดสว่าง" : "โหมดมืด";
  if (data) render();
}
let saved = null;
try { saved = localStorage.getItem("mode"); } catch {}
setMode(saved || "dark");
themeBtn.onclick = () => {
  const mode = document.documentElement.dataset.mode === "dark" ? "light" : "dark";
  try { localStorage.setItem("mode", mode); } catch {}
  setMode(mode);
};
$("#menuBtn").onclick = () => $("#menuBtn").setAttribute("aria-expanded", nav.classList.toggle("open"));
addEventListener("hashchange", () => { nav.classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", "false"); if (data) render(); scrollTo(0, 0); });

try {
  store = await createStore();
  store.onAuth((u) => user = u);
  await reload();
} catch (e) {
  console.error(e);
  app.innerHTML = `<p class="wrap">โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่ หรือตรวจค่าใน config.js และ firestore.rules</p>`;
}
