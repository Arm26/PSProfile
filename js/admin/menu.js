// จัดการเมนูและหน้าที่สร้างเอง
import { $, esc, run } from "../shared/util.js";
import { menu, menuLabel, builtIn } from "../shared/model.js";

export function menuForm(ctx) {
  const dlg = $("#dlg");
  let items = menu(ctx.data.site).map((m) => ({ ...m }));
  dlg.className = "";
  dlg.innerHTML = `<form><h2>จัดการเมนู</h2><p class="muted">ลาก ⠿ เพื่อเรียง ติ๊กออกเพื่อซ่อน ช่องที่สองคือชื่อภาษาอังกฤษ</p><div id="menuList"></div><button type="button" class="btn" id="addPage" style="margin-bottom:16px">+ สร้างหน้าใหม่</button><div class="actions"><button class="btn primary" type="submit">บันทึก</button><button type="button" class="btn" data-close>ยกเลิก</button></div></form>`;
  const box = $("#menuList", dlg);
  const read = () => items = [...box.children].map((r) => ({ id: r.dataset.mid, label: $("[data-th]", r).value.trim(), label_en: $("[data-en]", r).value.trim(), on: $("input[type=checkbox]", r).checked }));
  const draw = () => box.innerHTML = items.map((m) => `<div class="order" data-mid="${esc(m.id)}"><span class="handle" aria-hidden="true">⠿</span><input type="checkbox" aria-label="แสดงในเมนู" ${m.on ? "checked" : ""} ${m.id === "home" ? "disabled" : ""}><input type="text" data-th aria-label="ชื่อเมนู" value="${esc(m.label)}" maxlength="40" required><input type="text" data-en aria-label="ชื่อเมนูภาษาอังกฤษ" value="${esc(menuLabel(m, "en"))}" maxlength="40"><button type="button" class="btn small" data-move="-1" aria-label="เลื่อนขึ้น">↑</button><button type="button" class="btn small" data-move="1" aria-label="เลื่อนลง">↓</button>${builtIn(m.id) ? "" : `<button type="button" class="btn small danger" data-remove aria-label="ลบหน้า">ลบ</button>`}</div>`).join("");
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
  $("#addPage", dlg).onclick = () => { read(); items.push({ id: "pg-" + crypto.randomUUID().slice(0, 8), label: "หน้าใหม่", label_en: "New page", on: true }); draw(); box.lastElementChild.querySelector("[data-th]").select(); };
  dlg.onclose = () => { sorter?.destroy(); dlg.onclose = null; };
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    read();
    const old = ctx.data.site.pages || {};
    const pages = Object.fromEntries(items.filter((m) => !builtIn(m.id)).map((m) => [m.id, old[m.id] || { blocks: [] }]));
    const gone = Object.keys(old).filter((id) => !pages[id]);
    if (gone.length && !confirm(`ลบ ${gone.length} หน้า พร้อมเนื้อหาในหน้านั้น?`)) return;
    if (!await run(() => ctx.store.saveSite({ ...ctx.data.site, menu: items, menuVersion: 2, pages }), "บันทึกเมนูแล้ว")) return;
    for (const b of gone.flatMap((id) => old[id].blocks)) if (b.image) await ctx.store.removeImage(b.image).catch(() => {});
    dlg.close();
    await ctx.reload();
  };
  dlg.showModal();
}
