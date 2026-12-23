import { createStore } from "./store.js";

const $ = (s, el = document) => el.querySelector(s);
const app = $("#app"), dlg = $("#dlg"), nav = $("#nav");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nl = (v) => esc(v).replace(/\n/g, "<br>");
const safeUrl = (u) => /^https?:\/\//i.test(u || "") ? esc(u) : "";
const tags = (s) => String(s || "").split(",").map((t) => t.trim()).filter(Boolean);

let store, data, editing = false, user = null, filter = "ทั้งหมด", sortables = [];

const PAGES = [["home", "หน้าแรก"], ["resume", "Resume"], ["timeline", "ไทม์ไลน์ทักษะ"], ["certs", "เกียรติบัตร"], ["portfolio", "ผลงานและกิจกรรม"], ["contact", "ติดต่อ"]];
const TYPES = {
  timeline: { name: "ไทม์ไลน์การพัฒนาทักษะ", fields: [["year", "ปี"], ["title", "ทักษะ / หัวข้อ"], ["desc", "รายละเอียด", "textarea"]] },
  experience: { name: "ประสบการณ์", fields: [["title", "ตำแหน่ง"], ["org", "หน่วยงาน"], ["period", "ช่วงเวลา"], ["desc", "หน้าที่และผลงาน", "textarea"]] },
  education: { name: "การศึกษา", fields: [["title", "วุฒิ / สาขา"], ["org", "สถาบัน"], ["period", "ช่วงเวลา"], ["desc", "รายละเอียด", "textarea"]] },
  skills: { name: "ทักษะ", fields: [["title", "หมวดทักษะ"], ["tags", "ทักษะ (คั่นด้วยจุลภาค ,)"]] },
  certs: { name: "เกียรติบัตร", fields: [["title", "ชื่อหลักสูตร"], ["org", "หน่วยงานที่ออก"], ["year", "ปี"], ["hours", "จำนวนชั่วโมง"], ["category", "หมวดหมู่"], ["image", "ภาพเกียรติบัตร", "image"], ["link", "ลิงก์ตรวจสอบ (https://)"]] },
  projects: { name: "ผลงาน", fields: [["title", "ชื่อผลงาน"], ["desc", "โจทย์ สิ่งที่ทำ ผลลัพธ์", "textarea"], ["tags", "เทคโนโลยี (คั่นด้วยจุลภาค ,)"], ["image", "ภาพผลงาน", "image"], ["link", "ลิงก์ผลงาน (https://)"]] },
  activities: { name: "ภาพกิจกรรม", fields: [["title", "ชื่อกิจกรรม"], ["year", "ปี"], ["desc", "รายละเอียด", "textarea"], ["image", "ภาพกิจกรรม", "image"]] }
};
const SITE_FIELDS = [["name", "ชื่อ-นามสกุล"], ["title", "ตำแหน่งที่สมัคร"], ["status", "สถานะ"], ["intro", "คำแนะนำตัวสั้น", "textarea"], ["summary", "สรุปตัวเอง (หน้า Resume)", "textarea"], ["email", "อีเมล"], ["phone", "โทรศัพท์"], ["location", "จังหวัด"], ["github", "ลิงก์ GitHub (https://)"], ["linkedin", "ลิงก์ LinkedIn (https://)"], ["photo", "รูปโปรไฟล์", "image"]];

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
    const hero = `<div class="hero ${s.flip ? "flip" : ""}"><div class="text"><div class="year">${esc(s.status)}</div><h1>${esc(s.name)}</h1><h2>${esc(s.title)}</h2><p class="muted">${nl(s.intro)}</p><div class="actions"><a class="btn primary" href="#resume">ดู Resume</a><a class="btn" href="#contact">ติดต่อ</a></div></div><div class="pic">${img(s.photo, "รูปโปรไฟล์ " + s.name, "photo")}</div></div>`;
    const blocks = s.blocks.filter((b) => b.on || editing).map((b) => {
      const html = section(b.id, { limit: 3, more: b.id === "projects" || b.id === "activities" ? "portfolio" : b.id });
      return editing ? `<div class="block editing ${b.on ? "" : "off"}" data-block="${b.id}"><button class="btn small block-handle handle">⠿ ลากย้ายทั้งส่วน</button> <button class="btn small" data-act="toggle" data-block="${b.id}">${b.on ? "ซ่อนส่วนนี้" : "แสดงส่วนนี้"}</button>${html}</div>` : html;
    }).join("");
    return hero + `<div id="blocks">${blocks}</div>`;
  },
  resume() {
    const s = data.site;
    return `<section><div class="head"><div><h1>${esc(s.name)}</h1><h2>${esc(s.title)}</h2></div><button class="btn primary no-print" data-act="print">บันทึกเป็น PDF / พิมพ์</button></div><div class="chips">${contactLinks().map((c) => `<span class="chip">${c}</span>`).join("")}</div><p>${nl(s.summary)}</p></section>${section("experience")}${section("education")}${section("skills")}<section><h2>การอบรมและเกียรติบัตร</h2><ul>${list("certs").map((c) => `<li>${esc(c.title)} — ${esc(c.org)} (${esc(c.year)})</li>`).join("")}</ul></section>`;
  },
  timeline: () => section("timeline"),
  certs: () => section("certs", { filtered: true }),
  portfolio: () => section("projects") + section("activities") || `<p class="wrap">ยังไม่มีผลงาน</p>`,
  contact: () => `<section><h1>ติดต่อ</h1><div class="card">${contactLinks().map((c) => `<p>${c}</p>`).join("")}</div></section>`
};

function render() {
  const page = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "home";
  const s = data.site;
  if (/^#[0-9a-f]{6}$/i.test(s.color)) {
    const dark = document.documentElement.dataset.mode === "dark";
    document.documentElement.style.setProperty("--accent", dark ? `color-mix(in srgb, ${s.color} 40%, white)` : s.color);
    document.documentElement.style.setProperty("--on-accent", dark ? "#08152b" : "#fff");
  }
  $("#brand").textContent = s.name;
  document.title = `${s.name} | ${s.title}`;
  $("#footText").textContent = `© ${s.name}`;
  nav.innerHTML = PAGES.map(([id, label]) => `<a href="#${id}" class="${id === page ? "on" : ""}">${label}</a>`).join("");
  app.innerHTML = VIEWS[page]();
  renderBar();
  app.querySelectorAll("[data-src]").forEach(async (el) => { try { el.src = await store.image(el.dataset.src); } catch {} });
  bindSort();
}

function renderBar() {
  const bar = $("#bar");
  bar.hidden = !editing;
  $("#loginBtn").textContent = editing ? "ออกจากโหมดแก้ไข" : "เข้าโหมดแก้ไข";
  const local = store.mode === "local";
  bar.innerHTML = editing ? `<b>โหมดแก้ไข ${local ? "(ทดลอง: บันทึกในเครื่องนี้)" : "(บันทึกขึ้นฐานข้อมูลทันที)"}</b><button class="btn small" data-act="profile">โปรไฟล์</button><button class="btn small" data-act="style">รูปแบบเว็บ</button><button class="btn small" data-act="export">สำรองข้อมูล</button><button class="btn small" data-act="import">นำเข้า</button>${local ? `<button class="btn small danger" data-act="reset">ล้างแบบร่าง</button>` : ""}` : "";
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
  const blocks = $("#blocks");
  if (blocks) sortables.push(new Sortable(blocks, {
    handle: ".block-handle", animation: 150,
    onEnd: async () => {
      const ids = [...blocks.children].map((c) => c.dataset.block);
      const site = { ...data.site, blocks: ids.map((id) => data.site.blocks.find((b) => b.id === id)) };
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
  dlg.innerHTML = `<form><h2>รูปแบบเว็บ</h2><label>สีหลัก<input type="color" name="color" value="${esc(s.color)}"></label><div class="chips" style="margin-bottom:12px">${[["น้ำเงิน", "#1556b0"], ["น้ำเงินกรมท่า", "#1b2f6b"], ["ฟ้าเข้ม", "#0b6a99"]].map(([n, c]) => `<button type="button" class="chip" data-color="${c}">${n}</button>`).join("")}</div><label class="row"><input type="checkbox" name="flip" ${s.flip ? "checked" : ""}>ย้ายรูปโปรไฟล์ไปด้านซ้าย</label><p class="muted">ลำดับส่วนต่าง ๆ ของหน้าแรก ลากได้ที่หน้าแรกโดยตรง</p><div class="actions"><button class="btn primary">บันทึก</button><button type="button" class="btn" data-close>ยกเลิก</button></div></form>`;
  dlg.querySelectorAll("[data-color]").forEach((b) => b.onclick = () => $("[name=color]", dlg).value = b.dataset.color);
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    if (await run(() => store.saveSite({ ...data.site, color: f.color.value, flip: f.flip.checked }), "บันทึกแล้ว")) { dlg.close(); await reload(); }
  };
  dlg.showModal();
}

/* ---------- สำรอง / นำเข้า ---------- */
async function exportData() {
  await run(async () => {
    const images = {};
    for (const id of [data.site.photo, ...data.items.map((i) => i.image)].filter(Boolean)) images[id] = await store.image(id);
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
    if (!next.site || !Array.isArray(next.site.blocks) || !next.site.blocks.every((b) => TYPES[b.id]) || !Array.isArray(next.items) || !next.items.every((i) => okId(i.id) && TYPES[i.type]) || !Object.keys(next.images || {}).every(okId)) throw new Error("ไฟล์ไม่ใช่ข้อมูลของเว็บนี้");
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
    const blocks = data.site.blocks.map((b) => b.id === el.dataset.block ? { ...b, on: !b.on } : b);
    await run(() => store.saveSite({ ...data.site, blocks })); await reload();
  }
  else if (act === "profile") openForm("โปรไฟล์", SITE_FIELDS, data.site, (next) => store.saveSite(next));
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

const themeBtn = $("#themeBtn");
function setMode(mode) {
  document.documentElement.dataset.mode = mode;
  themeBtn.textContent = mode === "dark" ? "โหมดสว่าง" : "โหมดมืด";
  if (data) render();
}
let saved = null;
try { saved = localStorage.getItem("mode"); } catch {}
setMode(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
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
