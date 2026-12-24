// เครื่องคำนวณวงจรควบคุมแบบลอจิก (ต่อถึง / ไม่ต่อถึง) ไม่คำนวณแรงดันหรือกระแส
export const PARTS = {
  L: { name: "ไฟเข้า L", pins: ["b"], prefix: "L" },
  N: { name: "นิวทรัล N", pins: ["a"], prefix: "N" },
  mcb: { name: "เบรกเกอร์", pins: ["a", "b"], prefix: "CB", toggle: true },
  sw: { name: "สวิตช์", pins: ["a", "b"], prefix: "S", toggle: true },
  pbno: { name: "ปุ่มกด NO", pins: ["a", "b"], prefix: "PB", hold: true },
  pbnc: { name: "ปุ่มกด NC", pins: ["a", "b"], prefix: "PB", hold: true },
  ol: { name: "โอเวอร์โหลด", pins: ["a", "b"], prefix: "OL", toggle: true },
  no: { name: "หน้าสัมผัส NO", pins: ["a", "b"], prefix: "K", ref: true },
  nc: { name: "หน้าสัมผัส NC", pins: ["a", "b"], prefix: "K", ref: true },
  coil: { name: "คอยล์คอนแทกเตอร์", pins: ["a", "b"], prefix: "K", load: true },
  lamp: { name: "หลอดไฟ", pins: ["a", "b"], prefix: "H", load: true },
  motor: { name: "มอเตอร์", pins: ["a", "b"], prefix: "M", load: true },
  buzzer: { name: "ออด", pins: ["a", "b"], prefix: "BZ", load: true }
};

function closed(part, active, coils) {
  const on = !!active[part.id];
  switch (part.type) {
    case "mcb": case "sw": case "pbno": return on;
    case "pbnc": case "ol": return !on; // on = ถูกกด / ทริป
    case "no": return !!coils[part.ref];
    case "nc": return !coils[part.ref];
    default: return false; // โหลดและแหล่งจ่ายไม่ถือเป็นทางลัด
  }
}

// active: สถานะสวิตช์/ปุ่ม, previous: สถานะคอยล์รอบก่อน (ใช้กับวงจรค้างสถานะ)
export function solve(circuit, active = {}, previous = {}) {
  let coils = { ...previous };
  const seen = new Set();
  for (;;) {
    const parent = new Map();
    const find = (k) => { while (parent.has(k)) k = parent.get(k); return k; };
    const join = (a, b) => { const x = find(a), y = find(b); if (x !== y) parent.set(x, y); };
    circuit.wires.forEach((w) => join(w.from, w.to));
    circuit.parts.forEach((p) => { if (closed(p, active, coils)) join(p.id + ":a", p.id + ":b"); });
    const live = new Set(circuit.parts.filter((p) => p.type === "L").map((p) => find(p.id + ":b")));
    const neutral = new Set(circuit.parts.filter((p) => p.type === "N").map((p) => find(p.id + ":a")));
    const short = [...live].some((n) => neutral.has(n));
    const on = {}, next = {};
    for (const p of circuit.parts) {
      if (!PARTS[p.type].load || short) continue;
      const a = find(p.id + ":a"), b = find(p.id + ":b");
      if ((live.has(a) && neutral.has(b)) || (neutral.has(a) && live.has(b))) {
        on[p.id] = true;
        if (p.type === "coil") next[p.name] = true;
      }
    }
    const key = (c) => Object.keys(c).sort().join();
    const hot = new Set();
    for (const p of circuit.parts) for (const pin of PARTS[p.type].pins) if (!short && live.has(find(p.id + ":" + pin))) hot.add(p.id + ":" + pin);
    if (short || key(next) === key(coils)) return { on, coils: next, hot, short, unstable: false };
    if (seen.has(key(next))) return { on, coils: next, hot, short, unstable: true };
    seen.add(key(next));
    coils = next;
  }
}

// ตรวจและคัดเฉพาะข้อมูลที่ใช้ได้ (ใช้กับไฟล์นำเข้าและข้อมูลที่บันทึกไว้)
export function clean(raw) {
  const okId = (v) => typeof v === "string" && /^[\w-]{1,40}$/.test(v);
  const parts = (Array.isArray(raw?.parts) ? raw.parts : []).slice(0, 80)
    .filter((p) => p && okId(p.id) && Object.hasOwn(PARTS, p.type) && Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({ id: p.id, type: p.type, x: p.x, y: p.y, name: String(p.name || "").slice(0, 8), ref: String(p.ref || "").slice(0, 8) }));
  const pins = new Set(parts.flatMap((p) => PARTS[p.type].pins.map((n) => p.id + ":" + n)));
  const wires = (Array.isArray(raw?.wires) ? raw.wires : []).slice(0, 200)
    .filter((w) => w && pins.has(w.from) && pins.has(w.to))
    .map((w) => ({ from: w.from, to: w.to }));
  return { parts, wires };
}

// ---------- วงจรต้นแบบ ----------
const P = (id, type, x, y, name, ref = "") => ({ id, type, x, y, name, ref });
const W = (...list) => list.map((s) => { const [from, to] = s.split(" "); return { from, to }; });
export const TEMPLATES = {
  blank: { name: "กระดานว่าง", parts: [], wires: [] },
  lamp: {
    name: "สวิตช์เปิดปิดหลอดไฟ",
    parts: [P("l", "L", 80, 140, "L"), P("q", "mcb", 230, 140, "CB1"), P("s", "sw", 400, 140, "S1"), P("h", "lamp", 580, 140, "H1"), P("n", "N", 780, 140, "N")],
    wires: W("l:b q:a", "q:b s:a", "s:b h:a", "h:b n:a")
  },
  startstop: {
    name: "Start/Stop มอเตอร์ (ค้างสถานะ)",
    parts: [P("l", "L", 60, 100, "L"), P("stop", "pbnc", 200, 100, "STOP"), P("start", "pbno", 360, 100, "START"), P("hold", "no", 360, 200, "K1", "K1"), P("ol", "ol", 520, 100, "OL1"), P("k", "coil", 680, 100, "K1"), P("n", "N", 840, 100, "N"), P("km", "no", 360, 340, "K1", "K1"), P("m", "motor", 680, 340, "M1")],
    wires: W("l:b stop:a", "stop:b start:a", "start:b ol:a", "stop:b hold:a", "hold:b start:b", "ol:b k:a", "k:b n:a", "l:b km:a", "km:b m:a", "m:b n:a")
  },
  reverse: {
    name: "กลับทางหมุน (Interlock)",
    parts: [P("l", "L", 60, 120, "L"), P("stop", "pbnc", 180, 120, "STOP"), P("f", "pbno", 330, 80, "FWD"), P("fh", "no", 330, 170, "K1", "K1"), P("fi", "nc", 480, 80, "K2", "K2"), P("k1", "coil", 650, 80, "K1"), P("r", "pbno", 330, 300, "REV"), P("rh", "no", 330, 390, "K2", "K2"), P("ri", "nc", 480, 300, "K1", "K1"), P("k2", "coil", 650, 300, "K2"), P("n", "N", 830, 190, "N")],
    wires: W("l:b stop:a", "stop:b f:a", "f:b fi:a", "stop:b fh:a", "fh:b f:b", "fi:b k1:a", "k1:b n:a", "stop:b r:a", "r:b ri:a", "stop:b rh:a", "rh:b r:b", "ri:b k2:a", "k2:b n:a")
  }
};
