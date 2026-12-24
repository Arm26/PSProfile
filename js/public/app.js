// แกนของเว็บ: โหลดข้อมูล วาดหน้า ธีม ภาษา โหมดมืด
import { $, esc, toast, run } from "../shared/util.js";
import { L, T, getLang, toggleLang } from "../shared/i18n.js";
import { menu, menuLabel, themeOf, ofType, THEMES, ROLES } from "../shared/model.js";
import { createStore } from "../shared/store.js";
import { createViews } from "./views.js";
import { circuitBackground, reveal, spotlight, calm } from "./fx.js";
import { startLab, typing } from "./lab.js";
import { mountCircuit } from "../tools/circuit.js";
import { mountLoad } from "../tools/loadcalc.js";
import { tags } from "../shared/util.js";

// ค่าเริ่มต้นของหน้าบ้าน: ไม่มีปุ่มแก้ไขใด ๆ
const viewerUi = {
  editing: false,
  cardTools: () => "", addButton: () => "", blockTools: () => "", addBar: () => "",
  homeBlock: (block, html) => html,
  afterRender() {}, handle() {}, circuitHost: () => ({ editing: false, publish() {}, unpublish() {} })
};

export async function startSite(ui = viewerUi) {
  const ctx = { ui, data: null, store: null, filter: "" };
  const app = $("#app"), nav = $("#nav"), dlg = $("#dlg"), themeBtn = $("#themeBtn"), langBtn = $("#langBtn");
  const views = createViews(ctx);
  let lastPage = "", stopFx = () => {};

  function applyLook(site) {
    const forced = new URLSearchParams(location.search).get("theme");
    const theme = Object.hasOwn(THEMES, forced) ? forced : themeOf(site);
    document.body.className = "theme-" + theme + (ui === viewerUi ? "" : " admin");
    const root = document.documentElement, dark = root.dataset.mode === "dark";
    if (/^#[0-9a-f]{6}$/i.test(site.color)) {
      root.style.setProperty("--accent", dark ? `color-mix(in srgb, ${site.color} 40%, white)` : site.color);
      root.style.setProperty("--on-accent", dark ? "#08152b" : "#fff");
    }
  }

  function afterDraw(page, newPage) {
    stopFx();
    const stops = [], fx = ctx.data.site.fx !== false && !calm.matches;
    const canvas = $("#circuit"), lab = $(".lab"), term = $("#term"), cad = $("#cad"), calc = $("#loadcalc"), qr = $("#qr");
    if (canvas && fx && !document.body.classList.contains("theme-minimal")) stops.push(circuitBackground(canvas));
    if (lab) stops.push(startLab(lab, fx));
    if (term) stops.push(typing(term, tags(views.roles()), fx));
    if (cad) stops.push(mountCircuit(cad, { toast, published: ofType(ctx.data, "circuits"), ...ctx.ui.circuitHost() }));
    if (calc) mountLoad(calc, toast);
    if (qr && window.qrcode) {
      const code = window.qrcode(0, "M");
      code.addData(new URL("index.html#hr", location.href).href.replace("/index.html#", "/#"));
      code.make();
      qr.innerHTML = code.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    }
    stopFx = () => stops.forEach((f) => f());
    if (newPage && !ctx.ui.editing && !cad && !calc && page !== "hr" && fx) reveal(app);
  }

  function render() {
    if (!ctx.data) return;
    const page = views.current(), newPage = page !== lastPage, s = ctx.data.site;
    lastPage = page;
    applyLook(s);
    $("#brand").textContent = T(s, "name");
    document.title = `${T(s, "name")} | ${T(s, "title")}`;
    $("#footText").textContent = `© ${T(s, "name")}`;
    nav.innerHTML = menu(s).filter((m) => m.on || m.id === "home").map((m) => `<a href="#${esc(m.id)}" class="${m.id === page ? "on" : ""}">${esc(menuLabel(m, getLang()))}</a>`).join("");
    app.innerHTML = views.html(page);
    app.querySelectorAll("[data-src]").forEach(async (el) => { try { el.src = await ctx.store.image(el.dataset.src); } catch {} });
    ctx.ui.afterRender(ctx);
    afterDraw(page, newPage);
  }
  ctx.render = render;
  ctx.current = () => views.current();
  ctx.reload = async () => { ctx.data = await ctx.store.load(); render(); };

  function setMode(mode) {
    document.documentElement.dataset.mode = mode;
    themeBtn.textContent = mode === "dark" ? "☀" : "☾";
    themeBtn.setAttribute("aria-label", mode === "dark" ? "โหมดสว่าง" : "โหมดมืด");
    render();
  }
  let saved = null;
  try { saved = localStorage.getItem("mode"); } catch {}
  setMode(saved || "dark");
  themeBtn.onclick = () => {
    const mode = document.documentElement.dataset.mode === "dark" ? "light" : "dark";
    try { localStorage.setItem("mode", mode); } catch {}
    setMode(mode);
  };
  const langLabel = () => { langBtn.textContent = L("EN", "ไทย"); };
  langLabel();
  langBtn.onclick = () => { toggleLang(); langLabel(); ctx.filter = ""; render(); };

  const menuBtn = $("#menuBtn");
  menuBtn.onclick = () => menuBtn.setAttribute("aria-expanded", nav.classList.toggle("open"));
  addEventListener("hashchange", () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); render(); scrollTo(0, 0); });
  addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    $("#progress").style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  }, { passive: true });
  spotlight();

  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "print") window.print();
    else if (act === "filter") { ctx.filter = el.dataset.cat; render(); }
    else if (act === "zoom") {
      dlg.className = "wide";
      dlg.innerHTML = `<img alt=""><div class="actions"><button class="btn" autofocus>${L("ปิด", "Close")}</button></div>`;
      $("button", dlg).onclick = () => dlg.close();
      await run(async () => { $("img", dlg).src = await ctx.store.image(el.dataset.img); dlg.showModal(); });
    } else await ctx.ui.handle(act, el, ctx);
  });

  try {
    ctx.store = await createStore();
    return ctx;
  } catch (e) {
    console.error(e);
    app.innerHTML = `<p class="wrap">โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่ หรือตรวจค่าใน config.js และ firestore.rules</p>`;
    throw e;
  }
}
