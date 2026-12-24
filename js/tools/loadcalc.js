// หน้าคำนวณโหลด: ตารางโหลด ผลเลือกเบรกเกอร์และสาย สรุปตู้เมน
import { TYPES, schedule, normalize, settings } from "./calc.js";

const KEY = "load-projects-v1";
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fix = (n, d = 1) => Number(n).toFixed(d);
const sample = () => ({
  name: "บ้านพักตัวอย่าง", settings: settings({}),
  circuits: [
    { name: "แสงสว่างชั้นล่าง", type: "lighting", watts: 18, qty: 20, length: 25 },
    { name: "เต้ารับห้องนั่งเล่น", type: "socket", watts: 180, qty: 10, length: 20 },
    { name: "เครื่องปรับอากาศ", type: "general", watts: 1800, qty: 1, pf: .9, length: 18 },
    { name: "เครื่องทำน้ำอุ่น", type: "general", watts: 4500, qty: 1, length: 15 },
    { name: "ปั๊มน้ำ 3 เฟส", type: "motor", watts: 2200, qty: 1, phases: 3, length: 40 }
  ].map(normalize)
});

let projects = [], index = 0;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  projects = saved.projects.map((p) => ({ name: String(p.name).slice(0, 60), settings: settings(p.settings), circuits: p.circuits.slice(0, 60).map(normalize) }));
  index = saved.index;
} catch {}
if (!projects.length) projects = [sample()];
const project = () => projects[index] || projects[(index = 0)];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ projects, index })); return true; } catch { return false; } };

const option = (value, label, now) => `<option value="${value}" ${String(value) === String(now) ? "selected" : ""}>${label}</option>`;
const input = (key, label, value, step = "any") => `<label>${label}<input type="number" data-k="${key}" value="${value}" step="${step}" min="0"></label>`;

// อุปกรณ์ที่ใช้บ่อย ค่ากำลังไฟเป็นค่าประมาณ ให้ตรวจกับป้ายเครื่องจริง
const PRESETS = [
  ["หลอด LED", { type: "lighting", watts: 18, qty: 10 }],
  ["เต้ารับ", { type: "socket", watts: 180, qty: 10 }],
  ["แอร์ 12000 BTU", { type: "general", watts: 1100, qty: 1, pf: .9 }],
  ["แอร์ 18000 BTU", { type: "general", watts: 1700, qty: 1, pf: .9 }],
  ["เครื่องทำน้ำอุ่น", { type: "general", watts: 4500, qty: 1 }],
  ["เตาไฟฟ้า", { type: "general", watts: 2000, qty: 1 }],
  ["ปั๊มน้ำ", { type: "motor", watts: 750, qty: 1 }],
  ["มอเตอร์ 3 เฟส", { type: "motor", watts: 2200, qty: 1, phases: 3 }]
];

export function mountLoad(root, toast) {
  function shell() {
    const p = project(), s = p.settings;
    const wasOpen = new Set([...root.querySelectorAll("details[open]")].map((d) => d.dataset.key));
    const fold = (key) => `data-key="${key}" ${wasOpen.has(key) ? "open" : ""}`;
    root.innerHTML = `<section class="calc">
      <div class="head"><h1>คำนวณโหลดและเลือกอุปกรณ์</h1><button class="btn primary no-print" data-c="print">พิมพ์รายงาน</button></div>
      <ol class="steps no-print"><li class="on">เลือกระบบไฟ</li><li class="on">กดปุ่มอุปกรณ์เพื่อเพิ่มโหลด แล้วแก้จำนวนและความยาวสาย</li><li class="on">อ่านขนาดเบรกเกอร์และสายในตารางสรุป</li></ol>
      <div class="actions no-print">
        <select data-c="open" aria-label="เลือกโปรเจกต์">${projects.map((q, i) => option(i, esc(q.name), index)).join("")}</select>
        <details class="files" ${fold("files")}><summary>จัดการไฟล์</summary><div class="actions"><button class="btn small" data-c="new">+ โปรเจกต์ใหม่</button><button class="btn small" data-c="rename">เปลี่ยนชื่อ</button><button class="btn small danger" data-c="delete">ลบโปรเจกต์</button><button class="btn small" data-c="csv">ส่งออก CSV</button></div></details>
      </div>
      <h2 class="printonly">${esc(p.name)}</h2>
      <div class="panel">
        <div class="settings"><label>ระบบไฟ<select data-s="system">${option(3, "3 เฟส 400/230 V", s.system)}${option(1, "1 เฟส 230 V", s.system)}</select></label></div>
        <details ${fold("adv")}><summary>ตั้งค่าขั้นสูง (ค่าเริ่มต้นใช้ได้กับงานทั่วไป)</summary><div class="settings">
        <label>ฉนวนสาย<select data-s="insulation">${option("pvc", "PVC 70°C", s.insulation)}${option("xlpe", "XLPE 90°C", s.insulation)}</select></label>
        <label>วิธีเดินสาย<select data-s="method">${option("B1", "B1: ในท่อบนผนัง", s.method)}${option("C", "C: เกาะผนัง", s.method)}</select></label>
        <label>อุณหภูมิแวดล้อม<select data-s="ambient">${[25, 30, 35, 40, 45, 50].map((t) => option(t, t + "°C", s.ambient)).join("")}</select></label>
        <label>วงจรรวมในท่อเดียว<select data-s="group">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => option(n, n + " วงจร", s.group)).join("")}</select></label>
        <label>ตัวคูณเผื่อเบรกเกอร์<select data-s="margin">${option(1, "1.00", s.margin)}${option(1.25, "1.25 (แนวปฏิบัติ)", s.margin)}</select></label>
        <label>Diversity ของเมน<input type="number" data-s="diversity" value="${s.diversity}" min="0.3" max="1" step="0.05"></label>
        <label>ความยาวสายเมน (ม.)<input type="number" data-s="mainLength" value="${s.mainLength}" min="1"></label>
        </div></details>
      </div>
      <h2 class="no-print">เพิ่มโหลด</h2>
      <div class="actions no-print">${PRESETS.map(([n], i) => `<button class="chip" data-preset="${i}">+ ${n}</button>`).join("")}<button class="chip" data-c="add">+ อื่น ๆ</button></div>
      <p class="muted no-print">ค่ากำลังไฟของปุ่มลัดเป็นค่าประมาณ ให้แก้ตามป้ายที่ตัวเครื่อง</p>
      <div class="circuits">${p.circuits.map((c, i) => `<article class="panel circuit" data-i="${i}">
        <div class="fields">
          <label class="wide">ชื่อวงจร<input data-k="name" value="${esc(c.name)}" maxlength="60"></label>
          <label>ประเภท<select data-k="type">${Object.entries(TYPES).map(([k, t]) => option(k, t.name, c.type)).join("")}</select></label>
          ${input("watts", c.type === "motor" ? "กำลังพิกัด/ตัว (W)" : "กำลัง/จุด (W)", c.watts)}
          ${input("qty", "จำนวน", c.qty, 1)}${input("length", "ความยาวสาย (ม.)", c.length)}
        </div>
        <details ${fold("c" + i)}><summary>ค่าเฉพาะของวงจรนี้</summary><div class="fields">
          <label>เฟส<select data-k="phases">${option(1, "1 เฟส", c.phases)}${option(3, "3 เฟส", c.phases)}</select></label>
          ${input("demand", "Demand factor", c.demand, .05)}${input("pf", "Power factor", c.pf, .01)}
          ${c.type === "motor" ? input("eff", "ประสิทธิภาพ", c.eff, .01) : ""}
        </div></details>
        <div class="out"></div>
        <button class="btn small danger no-print" data-c="remove">ลบวงจรนี้</button>
      </article>`).join("")}</div>
      <div id="summary"></div>
    </section>`;
    update();
  }

  const answer = (r, extra = "") => r.error
    ? `<p class="err">Ib ${fix(r.ib)} A · ${esc(r.error)}</p>`
    : `<div class="result"><div><small>กระแสออกแบบ Ib</small><b>${fix(r.ib)} A</b></div><div><small>เบรกเกอร์</small><b>${r.rating} A</b></div><div><small>สายเฟส/นิวทรัล</small><b>${r.size} mm²</b></div><div><small>สายดิน PE</small><b>${r.pe} mm²</b></div><div><small>พิกัดสาย Iz</small><b>${fix(r.iz)} A</b></div><div><small>แรงดันตกรวม</small><b>${fix(r.totalVd ?? r.vd, 2)}%</b></div></div><p class="muted">${r.device}${extra}${r.byDrop ? " · ขยายขนาดสายเพราะแรงดันตก" : ""}</p>`;

  function update() {
    const p = project(), res = schedule(p.circuits, p.settings);
    root.querySelectorAll(".circuit").forEach((el, i) => {
      const row = res.rows[i], c = row.c, r = row.result;
      const notes = ` · ${c.phases === 3 ? "3P" : "1P"} · Curve ${TYPES[c.type].curve} · เฟส ${row.phase}${c.type === "socket" && r.rating <= 32 ? " · ต้องมี RCD 30 mA" : ""}${c.type === "motor" ? ` · ตั้ง Overload ตามกระแสเนมเพลต (ประมาณ ${fix(row.ib / c.demand)} A)` : ""}`;
      el.querySelector(".out").innerHTML = answer(r, notes);
    });
    const max = Math.max(...res.load, 1);
    const table = `<div class="tablewrap"><table><thead><tr><th>วงจร</th><th>เฟส</th><th>Ib (A)</th><th>เบรกเกอร์ (A)</th><th>สาย (mm²)</th><th>PE (mm²)</th></tr></thead><tbody>${res.rows.map(({ c, phase, result: r }) => `<tr><td>${esc(c.name)}</td><td>${phase}</td><td>${fix(r.ib)}</td>${r.error ? `<td colspan="3" class="err">${esc(r.error)}</td>` : `<td>${r.rating}</td><td>${r.size}</td><td>${r.pe}</td>`}</tr>`).join("")}</tbody></table></div>`;
    root.querySelector("#summary").innerHTML = res.main ? `<div class="panel main"><h2>สรุปวงจรย่อย</h2>${table}<h2>สรุปตู้เมน</h2>
      <p>โหลดใช้งาน <b>${fix(res.kw, 2)} kW</b> · <b>${fix(res.kva, 2)} kVA</b></p>
      ${res.load.map((v, i) => `<div class="phase"><span>L${i + 1}</span><meter min="0" max="${max}" value="${v}"></meter><span>${fix(v)} A</span></div>`).join("")}
      ${answer(res.main, ` · สายเมน${res.s.system === 3 ? " 3 เฟส" : " 1 เฟส"} · เลือกให้แรงดันตกไม่เกิน 2%`)}${res.rows.some((r) => r.result.rating >= res.main.rating) ? `<p class="err">⚠ เบรกเกอร์เมนไม่ใหญ่กว่าเบรกเกอร์วงจรย่อยบางวงจร ให้ตรวจการทำงานประสานกัน (selectivity) หรือเพิ่มขนาดเมน</p>` : `<p class="muted">ยังไม่ได้ตรวจการทำงานประสานกันของเบรกเกอร์ (selectivity) ให้ดูตารางของผู้ผลิต</p>`}</div>` : `<p class="muted">ยังไม่มีโหลด กดปุ่มอุปกรณ์ด้านบนเพื่อเพิ่ม</p>`;
  }

  function csv() {
    const p = project(), res = schedule(p.circuits, p.settings);
    // กันสูตรแฝงเมื่อเปิดในโปรแกรมสเปรดชีต
    const cell = (v) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const line = (name, phase, r) => [name, phase, fix(r.ib, 2), r.rating || "", r.size || "", r.pe || "", r.vd === undefined ? "" : fix(r.totalVd ?? r.vd, 2), r.error || ""];
    const rows = [["วงจร", "เฟส", "Ib (A)", "เบรกเกอร์ (A)", "สาย (mm2)", "PE (mm2)", "แรงดันตกรวม (%)", "หมายเหตุ"], ...res.rows.map((r) => line(r.c.name, r.phase, r.result)), ...(res.main ? [line("เมน", "", res.main)] : [])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = p.name + ".csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const store = () => { if (!save()) toast("บันทึกในเบราว์เซอร์ไม่ได้"); };
  root.onclick = (e) => {
    const preset = e.target.closest("[data-preset]");
    if (preset) {
      const list = project().circuits, [name, values] = PRESETS[preset.dataset.preset];
      if (list.length >= 60) return toast("เพิ่มได้สูงสุด 60 วงจร");
      list.push(normalize({ name: `${name} (${list.length + 1})`, length: 20, ...values }));
      save(); shell(); return toast("เพิ่ม " + name + " แล้ว");
    }
    const btn = e.target.closest("button[data-c]");
    if (!btn) return;
    const c = btn.dataset.c, p = project();
    if (c === "print") {
      // เปิดส่วนที่พับไว้ให้ครบในรายงาน
      const closed = [...root.querySelectorAll("details:not([open])")];
      closed.forEach((d) => d.open = true);
      window.print();
      closed.forEach((d) => d.open = false);
      return;
    }
    if (c === "csv") return csv();
    if (c === "add") {
      if (p.circuits.length >= 60) return toast("เพิ่มได้สูงสุด 60 วงจร");
      p.circuits.push(normalize({ name: "วงจร " + (p.circuits.length + 1) }));
    } else if (c === "remove") {
      if (!confirm("ลบวงจรนี้?")) return;
      p.circuits.splice(Number(btn.closest("[data-i]").dataset.i), 1);
    } else if (c === "new") {
      projects.push({ name: "โปรเจกต์ " + (projects.length + 1), settings: settings({}), circuits: [] });
      index = projects.length - 1;
    } else if (c === "rename") {
      const name = prompt("ชื่อโปรเจกต์", p.name)?.trim();
      if (!name) return;
      p.name = name.slice(0, 60);
    } else if (c === "delete") {
      if (!confirm(`ลบโปรเจกต์ "${p.name}" ?`)) return;
      projects.splice(index, 1); index = 0;
      if (!projects.length) projects = [sample()];
    }
    store(); shell();
  };
  root.onchange = (e) => {
    const t = e.target, p = project();
    if (t.dataset.c === "open") { index = Number(t.value); store(); return shell(); }
    if (t.dataset.s) {
      p.settings = settings({ ...p.settings, [t.dataset.s]: t.value });
      if (t.tagName === "INPUT") t.value = p.settings[t.dataset.s];
    } else if (t.dataset.k) {
      const i = Number(t.closest("[data-i]").dataset.i), key = t.dataset.k, old = p.circuits[i];
      // เปลี่ยนประเภทโหลดให้ใช้ค่าเริ่มต้นของประเภทนั้น
      const next = key === "type" ? { ...old, type: t.value, pf: "", eff: "", demand: "" } : { ...old, [key]: t.value };
      p.circuits[i] = normalize(next);
      if (key === "type") { store(); return shell(); }
      if (t.tagName === "INPUT") t.value = p.circuits[i][key];
    } else return;
    store(); update();
  };
  shell();
}
