// คำนวณโหลดและเลือกอุปกรณ์ (ตัวนำทองแดง เดินในอากาศ)
// อ้างอิง IEC 60364-5-52 (พิกัดสาย, แรงดันตก), 60364-4-43 (Ib ≤ In ≤ Iz), 60364-5-54 (สายดิน)
export const SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];
export const RATINGS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];

// พิกัดกระแส (A) ที่อากาศ 30°C ตาม Table B.52.2 ถึง B.52.5 : [ฉนวน][วิธี][จำนวนตัวนำที่มีกระแส]
export const AMPACITY = {
  pvc: {
    B1: { 2: [17.5, 24, 32, 41, 57, 76, 101, 125, 151, 192, 232, 269], 3: [15.5, 21, 28, 36, 50, 68, 89, 110, 134, 171, 207, 239] },
    C: { 2: [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299], 3: [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259] }
  },
  xlpe: {
    B1: { 2: [23, 31, 42, 54, 75, 100, 133, 164, 198, 253, 306, 354], 3: [20, 28, 37, 48, 66, 88, 117, 144, 175, 222, 269, 312] },
    C: { 2: [24, 33, 45, 58, 80, 107, 138, 171, 209, 269, 328, 382], 3: [22, 30, 40, 52, 71, 96, 119, 147, 179, 229, 278, 322] }
  }
};
// ตัวคูณอุณหภูมิอากาศ (Table B.52.14)
export const AMBIENT = { pvc: { 25: 1.06, 30: 1, 35: .94, 40: .87, 45: .79, 50: .71 }, xlpe: { 25: 1.04, 30: 1, 35: .96, 40: .91, 45: .87, 50: .82 } };
// ตัวคูณการจับกลุ่มในท่อหรือมัดรวม (Table B.52.17) 1-9 วงจร
export const GROUP = [1, .8, .7, .65, .6, .57, .54, .52, .5];

export const TYPES = {
  lighting: { name: "แสงสว่าง", pf: .9, eff: 1, demand: 1, min: 1.5, vd: 3, curve: "B หรือ C" },
  socket: { name: "เต้ารับ", pf: .85, eff: 1, demand: .8, min: 2.5, vd: 5, curve: "C" },
  motor: { name: "มอเตอร์", pf: .85, eff: .88, demand: 1, min: 2.5, vd: 5, curve: "C หรือ D (หรือ Motor breaker)" },
  general: { name: "โหลดทั่วไป / ความร้อน", pf: 1, eff: 1, demand: 1, min: 2.5, vd: 5, curve: "C" }
};

const num = (v, def, min, max) => { const n = Number(v); return v !== "" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const R3 = Math.sqrt(3);

export function current(watts, phases, pf, eff) {
  return watts / ((phases === 3 ? R3 * 400 : 230) * pf * eff);
}

// แรงดันตก (%) : ρ ทองแดงขณะใช้งาน และ X = 0.08 mΩ/m
export function voltDrop(ib, length, size, phases, pf, insulation) {
  const rho = insulation === "xlpe" ? .024 : .0225;
  const z = (rho / size) * pf + .00008 * Math.sqrt(1 - pf * pf);
  return (phases === 3 ? R3 : 2) * ib * length * z / (phases === 3 ? 400 : 230) * 100;
}

// เลือกเบรกเกอร์ แล้วเลือกสายเล็กสุดที่ผ่านทั้งพิกัดกระแสและแรงดันตก
export function select({ ib, design, phases, pf, length, insulation, method, ambient, group, minSize, vdLimit }) {
  const rating = RATINGS.find((r) => r >= design - 1e-9);
  if (!rating) return { ib, error: "กระแสเกิน 250 A อยู่นอกขอบเขตของเครื่องมือนี้" };
  const factor = AMBIENT[insulation][ambient] * GROUP[group - 1];
  const table = AMPACITY[insulation][method][phases === 3 ? 3 : 2];
  let byAmp = null;
  for (let i = 0; i < SIZES.length; i++) {
    const size = SIZES[i], iz = table[i] * factor;
    if (size < minSize || iz < rating) continue;
    byAmp ??= size;
    const vd = voltDrop(ib, length, size, phases, pf, insulation);
    if (vd <= vdLimit) {
      const pe = size <= 16 ? size : size <= 35 ? 16 : SIZES.find((s) => s >= size / 2);
      return { ib, rating, size, iz, vd, pe, byDrop: size > byAmp, device: rating <= 63 ? "MCB (IEC 60898-1)" : "MCCB (IEC 60947-2)" };
    }
  }
  return { ib, rating, error: byAmp ? "แรงดันตกเกินเกณฑ์ ลดระยะ แบ่งวงจร หรือให้วิศวกรออกแบบ" : "ไม่มีสายในตารางที่รับกระแสได้ ต้องใช้สายขนานหรือให้วิศวกรออกแบบ" };
}

export function normalize(c) {
  const type = Object.hasOwn(TYPES, c?.type) ? c.type : "general", t = TYPES[type];
  return {
    name: String(c?.name || t.name).slice(0, 60), type,
    watts: num(c?.watts, 1000, 1, 1e6), qty: Math.round(num(c?.qty, 1, 1, 999)),
    demand: num(c?.demand, t.demand, .1, 1), pf: num(c?.pf, t.pf, .3, 1), eff: num(c?.eff, t.eff, .3, 1),
    phases: Number(c?.phases) === 3 ? 3 : 1, length: num(c?.length, 20, 1, 2000)
  };
}

export function settings(s) {
  return {
    system: Number(s?.system) === 1 ? 1 : 3,
    insulation: s?.insulation === "xlpe" ? "xlpe" : "pvc",
    method: s?.method === "C" ? "C" : "B1",
    ambient: [25, 30, 35, 40, 45, 50].includes(Number(s?.ambient)) ? Number(s.ambient) : 40,
    group: Math.round(num(s?.group, 1, 1, 9)),
    margin: num(s?.margin, 1.25, 1, 2),
    diversity: num(s?.diversity, 1, .3, 1),
    mainLength: num(s?.mainLength, 15, 1, 2000)
  };
}

export function schedule(circuits, rawSettings) {
  const s = settings(rawSettings), list = circuits.map(normalize);
  const rows = list.map((c) => {
    const watts = c.watts * c.qty * c.demand;
    return { c, watts, phases: c.phases, phase: c.phases === 3 ? "L1L2L3" : "L1", ib: current(watts, c.phases, c.pf, c.eff) };
  });
  // กระจายวงจร 1 เฟสลงเฟสที่เบาที่สุด
  const load = [0, 0, 0];
  rows.filter((r) => r.phases === 3).forEach((r) => load.forEach((_, i) => load[i] += r.ib));
  [...rows].filter((r) => r.phases === 1).sort((a, b) => b.ib - a.ib).forEach((r) => {
    const i = s.system === 3 ? load.indexOf(Math.min(...load)) : 0;
    load[i] += r.ib; r.phase = "L" + (i + 1);
  });
  const peak = Math.max(...load) * s.diversity;
  const base = { insulation: s.insulation, method: s.method, ambient: s.ambient };
  const kva = rows.reduce((a, r) => a + r.watts / r.c.pf / r.c.eff / 1000, 0) * s.diversity;
  const kw = rows.reduce((a, r) => a + r.watts / r.c.eff / 1000, 0) * s.diversity;
  const pf = kva ? kw / kva : 1;
  // สายเมนเผื่อแรงดันตกไว้ไม่เกิน 2% ส่วนที่เหลือให้วงจรย่อย
  const main = rows.length ? select({ ...base, ib: peak, design: peak * s.margin, phases: s.system, pf, length: s.mainLength, group: 1, minSize: 6, vdLimit: 2 }) : null;
  rows.forEach((r) => {
    if (s.system === 1 && r.phases === 3) { r.result = { ib: r.ib, error: "ระบบ 1 เฟส ใช้โหลด 3 เฟสไม่ได้" }; return; }
    const t = TYPES[r.c.type];
    r.result = select({ ...base, ib: r.ib, design: r.ib * s.margin, phases: r.phases, pf: r.c.pf, length: r.c.length, group: s.group, minSize: t.min, vdLimit: t.vd - (main?.vd || 0) });
    if (r.result.vd !== undefined) r.result.totalVd = r.result.vd + (main?.vd || 0);
  });
  return { s, rows, load: s.system === 3 ? load.map((v) => v * s.diversity) : [peak], main, kw, kva };
}
