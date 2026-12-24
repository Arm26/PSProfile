// หน้าออกแบบวงจร: วางอุปกรณ์ ต่อสาย จำลองการทำงาน และจัดการโปรเจกต์
import { PARTS, TEMPLATES, solve, clean } from "./engine.js";

const KEY = "circuit-projects-v1", W = 900, H = 560;
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const copy = (x) => JSON.parse(JSON.stringify(x));

let projects = [], current = "", sim = false, selected = null, pending = null, zoom = 1;
let active = {}, coils = {}, history = [];

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  projects = saved.projects.map((p) => ({ id: String(p.id), name: String(p.name).slice(0, 60), ...clean(p) }));
  current = saved.current;
} catch {}
const make = (name, source) => ({ id: uid(), name, ...clean(source) });
if (!projects.length) projects = [make("โปรเจกต์แรกของฉัน", TEMPLATES.startstop)];
const project = () => projects.find((p) => p.id === current) || projects[0];
let storageOk = true;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ projects, current: project().id })); storageOk = true; }
  catch { storageOk = false; }
}
const resetSim = () => { active = {}; coils = {}; selected = pending = null; };
function open(p) { projects.push(p); current = p.id; history = []; resetSim(); save(); }

const pinPos = (key) => {
  const [id, pin] = key.split(":"), p = project().parts.find((q) => q.id === id);
  return [p.x + (pin === "a" ? -50 : 50), p.y];
};

function symbol(p, on) {
  const contact = (nc, shut) => `<path d="M-50 0H-12M12 0H50M-12 -14V14M12 -14V14"/>${nc ? `<path d="M-18 14L18 -14"/>` : ""}${shut ? `<path class="hotline" d="M-12 0H12"/>` : ""}`;
  const circle = (label) => `<path d="M-50 0H-20M20 0H50"/><circle r="20"/><text class="in" y="5">${label}</text>`;
  const s = !!active[p.id];
  switch (p.type) {
    case "L": return `<path d="M16 0H50"/><circle r="16"/><text class="in" y="5">L</text>`;
    case "N": return `<path d="M-50 0H-16"/><circle r="16"/><text class="in" y="5">N</text>`;
    case "mcb": case "sw": return `<path d="M-50 0H-18M18 0H50M-18 0L${s ? "18 0" : "14 -18"}"/><circle cx="-18" r="3"/><circle cx="18" r="3"/>${p.type === "mcb" ? `<path d="M-4 ${s ? -6 : -14}l8 8m0-8l-8 8"/>` : ""}`;
    case "pbno": return `<path d="M-50 0H-16M16 0H50M-16 ${s ? 0 : -10}H16M0 ${s ? 0 : -10}V-22M-8 -22H8"/><circle cx="-16" r="3"/><circle cx="16" r="3"/>`;
    case "pbnc": return `<path d="M-50 0H-16M16 0H50M-16 ${s ? 12 : 0}H16M0 ${s ? 12 : 0}V-22M-8 -22H8"/><circle cx="-16" r="3"/><circle cx="16" r="3"/>`;
    case "ol": return contact(true, !s) + (s ? `<text y="-20" class="warn">TRIP</text>` : "");
    case "no": return contact(false, !!coils[p.ref]);
    case "nc": return contact(true, !coils[p.ref]);
    case "coil": return `<path d="M-50 0H-20M20 0H50"/><rect x="-20" y="-16" width="40" height="32"/>`;
    case "lamp": return `<path d="M-50 0H-20M20 0H50"/><circle r="20"/><path d="M-14 -14L14 14M14 -14L-14 14"/>`;
    case "motor": return `<g>${circle("M")}${on ? `<circle class="spin" r="26"/>` : ""}</g>`;
    default: return `<path d="M-50 0H-18M18 0H50M-18 12V-4a18 18 0 0 1 36 0V12Z"/>${on ? `<path d="M-28 -20l-8-6M28 -20l8-6M0 -28v-10"/>` : ""}`;
  }
}

export function mountCircuit(root, host) {
  const published = host.published;
  let drag = null;

  const snapshot = () => { history.push(copy({ parts: project().parts, wires: project().wires })); if (history.length > 40) history.shift(); };
  const result = () => {
    const r = sim ? solve(project(), active, coils) : { on: {}, coils: {}, hot: new Set(), short: false };
    coils = r.coils;
    return r;
  };

  function board() {
    const c = project(), r = result();
    if (r.short) active = Object.fromEntries(Object.entries(active).filter(([id]) => c.parts.find((p) => p.id === id)?.type !== "mcb"));
    const wires = c.wires.map((w, i) => {
      // หักลงใกล้ต้นสาย เพื่อไม่ให้สายลากทับอุปกรณ์ตัวถัดไป
      const [x1, y1] = pinPos(w.from), [x2, y2] = pinPos(w.to), mx = x1 + (w.from.endsWith(":a") ? -20 : 20);
      const d = `M${x1} ${y1}H${mx}V${y2}H${x2}`;
      return `<g class="wire ${r.hot.has(w.from) || r.hot.has(w.to) ? "hot" : ""} ${selected === "w" + i ? "sel" : ""}" data-wire="${i}"><path class="hit" d="${d}"/><path d="${d}"/></g>`;
    }).join("");
    const parts = c.parts.map((p) => {
      const def = PARTS[p.type], source = p.type === "L" || p.type === "N";
      const label = def.ref ? p.ref || "?" : source ? "" : p.name;
      const pins = def.pins.map((n) => `<circle class="pin ${pending === p.id + ":" + n ? "sel" : ""}" data-pin="${p.id}:${n}" cx="${n === "a" ? -50 : 50}" cy="0" r="9"/><circle class="pinhit" data-pin="${p.id}:${n}" cx="${n === "a" ? -50 : 50}" cy="0" r="18"/>`).join("");
      return `<g class="part ${r.on[p.id] ? "on t-" + p.type : ""} ${selected === p.id ? "sel" : ""}" data-part="${p.id}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="${esc(def.name + " " + label)}"><rect class="box" x="-40" y="-28" width="80" height="56"/>${symbol(p, r.on[p.id])}<text y="42">${esc(label)}</text>${sim ? "" : pins}</g>`;
    }).join("");
    $svg().innerHTML = `<defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" class="dot"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#dots)"/>${wires}${parts}`;
    const running = c.parts.filter((p) => r.on[p.id]).map((p) => p.name);
    const msg = !storageOk ? "บันทึกในเบราว์เซอร์ไม่ได้ กดส่งออกไฟล์เก็บไว้"
      : r.short ? "⚠ ลัดวงจร! L ต่อถึง N โดยไม่ผ่านโหลด ตรวจการต่อสาย"
      : r.unstable ? "⚠ วงจรสั่นไม่หยุด ตรวจหน้าสัมผัสของคอยล์"
      : sim ? (running.length ? "ทำงานอยู่: " + running.join(", ") : "ยังไม่มีโหลดทำงาน กดสวิตช์หรือปุ่มบนกระดาน")
      : pending ? "ลากหรือแตะจุดต่ออีกจุดเพื่อเดินสาย" : "ลากตัวอุปกรณ์เพื่อย้าย ลากจากจุดกลมเพื่อต่อสาย";
    const status = root.querySelector(".cstatus");
    status.textContent = msg;
    status.classList.toggle("bad", r.short || !!r.unstable || !storageOk);
    inspector();
  }
  const $svg = () => root.querySelector("svg.board");

  function inspector() {
    const box = root.querySelector(".inspect"), c = project();
    const p = c.parts.find((q) => q.id === selected), isWire = selected?.startsWith("w") && c.wires[Number(selected.slice(1))] && !p;
    if (sim || (!p && !isWire)) { box.innerHTML = ""; box.dataset.for = ""; return; }
    if (box.dataset.for === selected) return;
    box.dataset.for = selected;
    const coilNames = [...new Set(c.parts.filter((q) => q.type === "coil").map((q) => q.name))];
    box.innerHTML = p
      ? `<b>${PARTS[p.type].name}</b>${PARTS[p.type].ref ? `<label class="row">ของคอยล์<select data-f="ref">${[...new Set([p.ref, ...coilNames])].map((n) => `<option ${n === p.ref ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : p.type === "L" || p.type === "N" ? "" : `<label class="row">ชื่อ<input data-f="name" maxlength="8" value="${esc(p.name)}"></label>`}<button class="btn small danger" data-c="remove">ลบอุปกรณ์</button>`
      : `<b>สายไฟ</b><button class="btn small danger" data-c="remove">ลบสาย</button>`;
  }

  const GROUPS = [["แหล่งจ่าย", ["L", "N"]], ["ป้องกันและสั่งงาน", ["mcb", "sw", "pbno", "pbnc", "ol"]], ["คอนแทกเตอร์", ["coil", "no", "nc"]], ["โหลด", ["lamp", "motor", "buzzer"]]];
  const icon = (type) => `<svg viewBox="-56 -30 112 52" aria-hidden="true">${symbol({ type, id: "" }, false)}</svg>`;

  function toolbar() {
    const filesOpen = root.querySelector(".files")?.open;
    root.innerHTML = `<section class="cad">
      <div class="head"><h1>ออกแบบวงจรไฟฟ้า</h1><button class="btn big ${sim ? "halt" : "go"}" data-c="sim">${sim ? "■ หยุดจำลอง" : "▶ จำลองการทำงาน"}</button></div>
      <ol class="steps no-print"><li class="${sim ? "" : "on"}">กดเลือกอุปกรณ์ เพื่อวางบนกระดาน</li><li class="${sim ? "" : "on"}">ลากจากจุดกลมไปยังอีกจุด เพื่อต่อสาย</li><li class="${sim ? "on" : ""}">กด “จำลองการทำงาน” แล้วกดสวิตช์บนกระดาน</li></ol>
      <div class="actions no-print"><span>เริ่มจากตัวอย่าง:</span>${Object.entries(TEMPLATES).map(([k, t]) => `<button class="chip" data-tpl="${k}">${t.name}</button>`).join("")}</div>
      <div class="actions no-print">
        <label class="row inline">โปรเจกต์<select data-f="project">${projects.map((p) => `<option value="${p.id}" ${p.id === project().id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
        ${host.editing ? `<button class="btn small primary" data-c="publish">เผยแพร่เป็นผลงาน</button>` : ""}
        <details class="files" ${filesOpen ? "open" : ""}><summary>จัดการไฟล์</summary><div class="actions"><button class="btn small" data-c="rename">เปลี่ยนชื่อ</button><button class="btn small" data-c="dup">ทำสำเนา</button><button class="btn small danger" data-c="delete">ลบโปรเจกต์</button><button class="btn small" data-c="export">ส่งออกไฟล์</button><label class="btn small filebtn">นำเข้าไฟล์<input type="file" data-f="import" accept=".json"></label><button class="btn small" data-c="png">บันทึกรูป PNG</button></div></details>
      </div>
      <div class="palette no-print" ${sim ? "hidden" : ""}>${GROUPS.map(([name, keys]) => `<fieldset><legend>${name}</legend>${keys.map((k) => `<button class="tile" data-add="${k}">${icon(k)}<span>${PARTS[k].name}</span></button>`).join("")}</fieldset>`).join("")}</div>
      <div class="actions"><button class="btn small" data-c="undo" ${sim ? "disabled" : ""}>↶ ย้อนกลับ</button><button class="btn small" data-c="out" aria-label="ย่อ">−</button><button class="btn small" data-c="in" aria-label="ขยาย">+</button><span class="cstatus" role="status"></span></div>
      <div class="inspect"></div>
      <div class="boardwrap"><svg class="board ${sim ? "sim" : ""}" viewBox="0 0 ${W} ${H}" style="width:${zoom * 100}%"></svg></div>
      <p class="muted">จำลองแบบลอจิกเพื่อการเรียนรู้ ไม่คำนวณแรงดันหรือกระแส และไม่ใช้แทนการออกแบบหน้างานจริง โปรเจกต์บันทึกอัตโนมัติในเบราว์เซอร์เครื่องนี้</p>
      ${published.length ? `<h2>วงจรที่เผยแพร่</h2><div class="grid">${published.map((it) => `<article class="card" data-pub="${esc(it.id)}"><h3>${esc(it.title)}</h3><div class="actions"><button class="btn small" data-c="openpub">เปิดสำเนาเพื่อทดลอง</button>${host.editing ? `<button class="btn small danger" data-c="unpub">ลบ</button>` : ""}</div></article>`).join("")}</div>` : ""}
    </section>`;
    board();
  }

  function connect(from, to) {
    const c = project();
    if (from !== to && !c.wires.some((w) => (w.from === from && w.to === to) || (w.from === to && w.to === from))) { snapshot(); c.wires.push({ from, to }); save(); }
    pending = null;
  }
  // จุดต่อที่ใกล้ตำแหน่งปล่อยนิ้ว/เมาส์ที่สุด
  const nearestPin = ([x, y]) => project().parts.flatMap((p) => PARTS[p.type].pins.map((n) => p.id + ":" + n))
    .map((key) => { const [px, py] = pinPos(key); return [key, Math.hypot(px - x, py - y)]; })
    .filter(([, d]) => d < 28).sort((a, b) => a[1] - b[1])[0]?.[0];

  function addPart(type) {
    const c = project(), def = PARTS[type];
    if (c.parts.length >= 80) return host.toast("อุปกรณ์เต็มแล้ว (80 ชิ้น)");
    snapshot();
    let n = 1;
    while (c.parts.some((p) => p.type === type && p.name === def.prefix + n)) n++;
    const i = c.parts.length;
    const part = { id: uid(), type, x: 100 + (i % 6) * 140, y: 80 + (Math.floor(i / 6) % 5) * 100, name: type === "L" || type === "N" ? type : def.prefix + n, ref: def.ref ? c.parts.find((p) => p.type === "coil")?.name || "K1" : "" };
    while (c.parts.some((p) => Math.abs(p.x - part.x) < 100 && Math.abs(p.y - part.y) < 60) && part.y < H - 80) part.y += 40;
    c.parts.push(part);
    selected = part.id;
    save(); board();
  }

  function remove() {
    const c = project();
    snapshot();
    if (c.parts.some((p) => p.id === selected)) {
      c.parts = c.parts.filter((p) => p.id !== selected);
      c.wires = c.wires.filter((w) => !w.from.startsWith(selected + ":") && !w.to.startsWith(selected + ":"));
    } else c.wires.splice(Number(selected.slice(1)), 1);
    selected = pending = null;
    save(); board();
  }

  function download(name, href) { const a = document.createElement("a"); a.href = href; a.download = name; a.click(); }
  function png() {
    const svg = $svg().cloneNode(true);
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.removeAttribute("style");
    svg.querySelectorAll(".pin,.pinhit,.box,.hit").forEach((e) => e.remove());
    svg.insertAdjacentHTML("afterbegin", `<style>path,circle,rect{fill:none;stroke:#10213a;stroke-width:2.5}text{font:700 13px sans-serif;text-anchor:middle;fill:#10213a}.dot{fill:#c5d3e6;stroke:none}svg>rect{stroke:none;fill:url(#dots)}</style>`);
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement("canvas"); cv.width = W * 2; cv.height = H * 2;
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      download(project().name + ".png", cv.toDataURL("image/png"));
    };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }

  root.onclick = async (e) => {
    const add = e.target.closest("[data-add]");
    if (add) return addPart(add.dataset.add);
    const tpl = e.target.closest("[data-tpl]")?.dataset.tpl;
    if (tpl) { open(make(`${TEMPLATES[tpl].name} ${projects.length + 1}`, TEMPLATES[tpl])); sim = false; return toolbar(); }
    const btn = e.target.closest("[data-c]");
    if (!btn) return;
    const c = btn.dataset.c, p = project(), pub = published.find((i) => i.id === btn.closest("[data-pub]")?.dataset.pub);
    if (c === "sim") { sim = !sim; resetSim(); toolbar(); }
    else if (c === "undo" && history.length) { Object.assign(p, history.pop()); selected = pending = null; save(); board(); }
    else if (c === "in" || c === "out") { zoom = Math.min(2.5, Math.max(1, zoom + (c === "in" ? .25 : -.25))); $svg().style.width = zoom * 100 + "%"; }
    else if (c === "remove") remove();
    else if (c === "rename") { const n = prompt("ชื่อโปรเจกต์", p.name)?.trim(); if (n) { p.name = n.slice(0, 60); save(); toolbar(); } }
    else if (c === "dup") { open(make((p.name + " (สำเนา)").slice(0, 60), p)); toolbar(); }
    else if (c === "delete" && confirm(`ลบโปรเจกต์ "${p.name}" ?`)) {
      projects = projects.filter((q) => q.id !== p.id);
      if (!projects.length) projects = [make("โปรเจกต์ใหม่", TEMPLATES.blank)];
      current = projects[0].id; history = []; resetSim(); save(); toolbar();
    }
    else if (c === "export") {
      const url = URL.createObjectURL(new Blob([JSON.stringify({ name: p.name, parts: p.parts, wires: p.wires })], { type: "application/json" }));
      download(p.name + ".json", url);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    else if (c === "png") png();
    else if (c === "publish") { const title = prompt("ชื่อผลงานที่จะแสดง", p.name)?.trim(); if (title) await host.publish(title.slice(0, 60), JSON.stringify({ parts: p.parts, wires: p.wires })); }
    else if (c === "openpub" && pub) {
      try { open(make(pub.title, JSON.parse(pub.data))); sim = false; toolbar(); root.scrollIntoView(); }
      catch { host.toast("เปิดวงจรนี้ไม่ได้"); }
    }
    else if (c === "unpub" && pub && confirm(`ลบผลงาน "${pub.title}" ?`)) await host.unpublish(pub.id);
  };

  root.onchange = async (e) => {
    const f = e.target.dataset.f, v = e.target.value;
    if (f === "project") { current = v; history = []; resetSim(); save(); toolbar(); }
    else if (f === "import") {
      try {
        const raw = JSON.parse(await e.target.files[0].text());
        if (!Array.isArray(raw.parts)) throw 0;
        open(make(String(raw.name || "โปรเจกต์นำเข้า").slice(0, 60), raw)); sim = false; toolbar();
      } catch { host.toast("ไฟล์นี้ไม่ใช่โปรเจกต์วงจร"); }
    }
    else if (f === "name" || f === "ref") {
      const c = project(), p = c.parts.find((q) => q.id === selected);
      if (!p) return;
      snapshot();
      const old = p.name;
      p[f] = v.trim().slice(0, 8) || p[f];
      // เปลี่ยนชื่อคอยล์ ให้หน้าสัมผัสที่อ้างถึงเปลี่ยนตาม
      if (p.type === "coil" && f === "name" && !c.parts.some((q) => q !== p && q.type === "coil" && q.name === old)) c.parts.forEach((q) => { if (q.ref === old) q.ref = p.name; });
      save(); board();
    }
  };

  const point = (e) => {
    const m = $svg().getScreenCTM().inverse();
    return [m.a * e.clientX + m.c * e.clientY + m.e, m.b * e.clientX + m.d * e.clientY + m.f];
  };
  const hold = (id, value) => { if (value) active[id] = true; else delete active[id]; board(); };

  root.onpointerdown = (e) => {
    if (!e.target.closest("svg.board")) return;
    const pin = e.target.closest("[data-pin]")?.dataset.pin, id = e.target.closest("[data-part]")?.dataset.part;
    const part = project().parts.find((p) => p.id === id);
    if (sim) {
      if (!part) return;
      if (PARTS[part.type].hold) { e.preventDefault(); drag = { held: id }; hold(id, true); }
      else if (PARTS[part.type].toggle) hold(id, !active[id]);
      return;
    }
    e.preventDefault();
    if (pin) {
      if (pending && pending !== pin) connect(pending, pin);
      else {
        drag = { from: pin, again: pending === pin, x: e.clientX, y: e.clientY, moved: false };
        pending = pin;
        // ห้ามวาดกระดานใหม่ตอนเริ่มสัมผัส ไม่เช่นนั้นมือถือจะยกเลิกการลากแล้วเลื่อนจอแทน
        e.target.closest("[data-part]").querySelector(".pin[data-pin='" + pin + "']").classList.add("sel");
        return;
      }
    } else if (part) {
      selected = id;
      const [x, y] = point(e);
      drag = { part, dx: part.x - x, dy: part.y - y, moved: false };
      $svg().querySelectorAll(".part.sel").forEach((el) => el.classList.remove("sel"));
      e.target.closest("[data-part]").classList.add("sel");
      inspector();
      return;
    } else {
      const wire = e.target.closest("[data-wire]")?.dataset.wire;
      selected = wire === undefined ? null : "w" + wire;
      pending = null;
      root.querySelector(".inspect").dataset.for = "";
    }
    board();
  };
  const move = (e) => {
    if (drag?.from) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.moved = true;
      let line = $svg().querySelector(".rubber");
      if (!line) { line = document.createElementNS("http://www.w3.org/2000/svg", "path"); line.setAttribute("class", "rubber"); $svg().append(line); }
      const [x1, y1] = pinPos(drag.from), [x2, y2] = point(e);
      line.setAttribute("d", `M${x1} ${y1}L${x2} ${y2}`);
      return;
    }
    if (!drag?.part) return;
    const [x, y] = point(e), snap = (v, max) => Math.min(max - 40, Math.max(60, Math.round(v / 20) * 20));
    const nx = snap(x + drag.dx, W - 20), ny = snap(y + drag.dy, H);
    if (nx === drag.part.x && ny === drag.part.y) return;
    if (!drag.moved) { snapshot(); drag.moved = true; }
    drag.part.x = nx; drag.part.y = ny;
    board();
  };
  const up = (e) => {
    if (drag?.from) {
      if (drag.moved) {
        const to = e.type === "pointerup" && nearestPin(point(e));
        if (to && to !== drag.from) connect(drag.from, to); else pending = null;
        board();
      } else if (drag.again) { pending = null; board(); }
    }
    else if (drag?.held) hold(drag.held, false);
    else if (drag?.moved) save();
    drag = null;
  };
  const key = (e) => {
    const id = e.target.closest?.("[data-part]")?.dataset.part, part = project().parts.find((p) => p.id === id);
    if (sim && part && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      if (PARTS[part.type].hold) { hold(id, true); setTimeout(() => hold(id, false), 300); }
      else if (PARTS[part.type].toggle) hold(id, !active[id]);
    } else if (!sim && part && e.key === "Enter") { selected = id; board(); }
    else if (!sim && selected && e.key === "Delete" && !e.target.matches("input,select")) remove();
  };
  // กันหน้าจอเลื่อนขณะลากอุปกรณ์บนมือถือ
  const touch = (e) => { if (e.target.closest("[data-part]")) e.preventDefault(); };

  addEventListener("pointermove", move);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  addEventListener("keydown", key);
  root.addEventListener("touchstart", touch, { passive: false });
  toolbar();
  return () => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    removeEventListener("keydown", key);
    root.removeEventListener("touchstart", touch);
  };
}
