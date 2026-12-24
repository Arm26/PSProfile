// แผงควบคุมจำลอง: วงจร Start/Stop มอเตอร์ (Ladder) + กราฟไฟ 3 เฟส
const state = { run: false, trip: false, log: [] };

const contact = (x, y, label, nc, id) => `<g id="${id}"><path d="M${x} ${y - 14}v28M${x + 22} ${y - 14}v28"/>${nc ? `<path d="M${x - 2} ${y + 14}L${x + 24} ${y - 14}"/>` : ""}<text x="${x + 11}" y="${y - 22}">${label}</text></g>`;

export function labHtml() {
  return `<section class="lab no-print"><div class="head"><h2>แผงควบคุมจำลอง</h2><span class="muted">ลองกดเล่นได้ · ค่าทั้งหมดเป็นค่าจำลอง</span></div>
  <div class="labgrid">
    <div class="card">
      <div class="lamps"><span data-lamp="run">RUN</span><span data-lamp="stop">STOP</span><span data-lamp="trip">FAULT</span></div>
      <div class="scroll"><svg class="ladder" viewBox="0 0 420 150" role="img" aria-label="Ladder diagram วงจรสตาร์ทมอเตอร์แบบค้างสถานะ">
        <path class="rail" d="M10 10v130M410 10v130"/>
        <path id="w1" d="M10 60H50"/>${contact(50, 60, "STOP", true, "cStop")}<path id="w2" d="M72 60H130"/>${contact(130, 60, "START", false, "cStart")}<path id="w3" d="M152 60H230"/>
        <path id="hold1" d="M100 60V115H130"/>${contact(130, 115, "KM1", false, "cHold")}<path id="hold2" d="M152 115H185V60"/>
        ${contact(230, 60, "OL", true, "cOl")}<path id="w4" d="M252 60H330"/><g id="coil"><circle cx="348" cy="60" r="18"/><text x="348" y="65">KM1</text></g><path id="w5" d="M366 60H410"/>
      </svg></div>
      <div class="actions"><button class="btn go" data-lab="start">START</button><button class="btn halt" data-lab="stop">STOP</button><button class="btn" data-lab="trip">จำลอง Overload</button><button class="btn" data-lab="reset">RESET</button></div>
    </div>
    <div class="card">
      <div class="motorrow"><svg class="motor" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><g class="rotor"><path d="M50 50V14M50 50L81 68M50 50L19 68"/></g><circle cx="50" cy="50" r="8"/></svg>
        <dl class="meters"><div><dt>แรงดัน</dt><dd>400 V</dd></div><div><dt>ความถี่</dt><dd>50 Hz</dd></div><div><dt>กระแส</dt><dd id="amp">0.0 A</dd></div></dl></div>
      <canvas id="scope" role="img" aria-label="กราฟแรงดันไฟฟ้า 3 เฟส"></canvas>
      <div class="muted legend"><span style="color:#ef4444">● L1</span> <span style="color:#eab308">● L2</span> <span style="color:#3b82f6">● L3</span></div>
    </div>
  </div>
  <div class="card log" aria-live="polite"><b>บันทึกงานซ่อมบำรุง (จำลอง)</b><ul id="lablog"></ul></div></section>`;
}

function paint(root) {
  const on = (id, v) => root.querySelector("#" + id).classList.toggle("live", v);
  const { run, trip } = state;
  on("w1", true); on("cStop", true); on("w2", true);
  on("cStart", false); on("cHold", run); on("hold1", true); on("hold2", run); on("w3", run);
  on("cOl", run && !trip); on("w4", run); on("coil", run); on("w5", run);
  root.classList.toggle("running", run);
  root.querySelector('[data-lamp="run"]').classList.toggle("on", run);
  root.querySelector('[data-lamp="stop"]').classList.toggle("on", !run && !trip);
  root.querySelector('[data-lamp="trip"]').classList.toggle("on", trip);
  root.querySelector("#amp").textContent = run ? "8.2 A" : "0.0 A";
  root.querySelector("#lablog").innerHTML = (state.log.length ? state.log : ["ระบบพร้อมทำงาน กด START"]).map((t) => `<li>${t}</li>`).join("");
}

function press(cmd) {
  let msg;
  if (cmd === "start") {
    if (state.trip) msg = "สตาร์ทไม่ได้: Overload ยังไม่ได้ RESET";
    else if (!state.run) { state.run = true; msg = "กด START: KM1 ทำงานและค้างวงจร"; }
  } else if (cmd === "stop" && state.run) { state.run = false; msg = "กด STOP: มอเตอร์หยุด"; }
  else if (cmd === "trip" && !state.trip) { state.trip = true; state.run = false; msg = "Overload ทริป: ตรวจโหลดและกระแสก่อน RESET"; }
  else if (cmd === "reset" && state.trip) { state.trip = false; msg = "RESET แล้ว: พร้อมสตาร์ทใหม่"; }
  if (msg) state.log = [`${new Date().toLocaleTimeString("th-TH")} — ${msg}`, ...state.log].slice(0, 4);
}

// คืนฟังก์ชันสำหรับหยุดภาพเคลื่อนไหวเมื่อเปลี่ยนหน้า
export function startLab(root, animate) {
  const canvas = root.querySelector("#scope"), g = canvas.getContext("2d");
  let frame, t = 0;
  const draw = () => {
    const w = canvas.width = canvas.offsetWidth, h = canvas.height = canvas.offsetHeight;
    g.strokeStyle = "rgba(127,150,190,.25)"; g.lineWidth = 1;
    for (let x = 0; x <= w; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    ["#ef4444", "#eab308", "#3b82f6"].forEach((color, phase) => {
      g.strokeStyle = color; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const y = h / 2 - Math.sin(x / 28 - t - phase * 2 * Math.PI / 3) * h * .38;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    });
    if (animate) { t += .05; frame = requestAnimationFrame(draw); }
  };
  root.onclick = (e) => {
    const b = e.target.closest("[data-lab]");
    if (b) { press(b.dataset.lab); paint(root); }
  };
  paint(root);
  draw();
  return () => cancelAnimationFrame(frame);
}

// ข้อความพิมพ์ทีละตัวแบบเทอร์มินัล
export function typing(el, words, animate) {
  if (!animate) { el.textContent = words.join(" · "); return () => {}; }
  let w = 0, n = 0, del = false, timer;
  const step = () => {
    const chars = [...new Intl.Segmenter("th").segment(words[w])].map((s) => s.segment);
    n += del ? -1 : 1;
    el.textContent = chars.slice(0, n).join("");
    let wait = del ? 30 : 70;
    if (!del && n >= chars.length) { del = true; wait = 1600; }
    else if (del && n <= 0) { del = false; w = (w + 1) % words.length; wait = 300; }
    timer = setTimeout(step, wait);
  };
  step();
  return () => clearTimeout(timer);
}
