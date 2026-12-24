// ลูกเล่นภาพเคลื่อนไหว
import { $ } from "../shared/util.js";

export const calm = matchMedia("(prefers-reduced-motion: reduce)");

// ลายวงจร: จุดเชื่อมกันด้วยเส้น และมีสัญญาณไฟวิ่งตามเส้น
export function circuitBackground(canvas) {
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

// เลื่อนถึงแล้วค่อยแสดง และนับตัวเลขขึ้น
export function reveal(root) {
  if (!window.IntersectionObserver) return;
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
  root.querySelectorAll(".card,.reveal,.head").forEach((el) => { el.classList.add("anim"); io.observe(el); });
}

// แสงตามเมาส์บนการ์ด
export function spotlight() {
  addEventListener("pointermove", (e) => {
    const card = e.target.closest?.(".card,.stat");
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--mx", e.clientX - box.left + "px");
    card.style.setProperty("--my", e.clientY - box.top + "px");
  }, { passive: true });
}
