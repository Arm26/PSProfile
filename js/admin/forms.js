// ฟอร์มเพิ่ม/แก้ไขข้อมูล และรูปแบบเว็บ
import { $, esc, run, toast, tags } from "../shared/util.js";
import { TRANSLATABLE } from "../shared/i18n.js";
import { THEMES, themeOf } from "../shared/model.js";

const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38";
const isPdf = (f) => f?.type === "application/pdf" || /\.pdf$/i.test(f?.name || "");

// แปลงหน้าแรกของ PDF เป็นรูป (ทำในเบราว์เซอร์ ไม่ได้อัปโหลดตัว PDF)
async function pdfToImage(file) {
  const lib = await import(`${PDFJS}/legacy/build/pdf.min.mjs`);
  lib.GlobalWorkerOptions.workerSrc = `${PDFJS}/legacy/build/pdf.worker.min.mjs`;
  const task = lib.getDocument({ data: await file.arrayBuffer(), cMapUrl: `${PDFJS}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${PDFJS}/standard_fonts/`, isEvalSupported: false });
  try {
    const doc = await task.promise, page = await doc.getPage(1);
    const size = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: 1400 / Math.max(size.width, size.height) });
    const c = document.createElement("canvas");
    c.width = Math.round(view.width); c.height = Math.round(view.height);
    await page.render({ canvasContext: c.getContext("2d"), viewport: view }).promise;
    const blob = await new Promise((done) => c.toBlob(done, "image/jpeg", 0.92));
    return { blob, pages: doc.numPages };
  } catch (e) {
    throw new Error(e?.name === "PasswordException" ? "PDF นี้ตั้งรหัสผ่านไว้ กรุณาใช้ไฟล์ที่ไม่มีรหัส" : "เปิด PDF นี้ไม่ได้");
  } finally {
    await task.destroy();
  }
}

function resize(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type.startsWith("image/")) return reject(new Error("กรุณาเลือกไฟล์รูปภาพหรือ PDF"));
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

export function openForm(ctx, title, fields, values, onSave) {
  const dlg = $("#dlg"), pending = {}; // ฟิลด์รูปที่เปลี่ยน: dataURL หรือ "" เมื่อลบรูป
  const control = (name, label, kind) => kind === "textarea"
    ? `<label>${esc(label)}<textarea name="${name}">${esc(values[name])}</textarea></label>`
    : `<label>${esc(label)}<input ${kind === "date" ? `type="date"` : ""} name="${name}" value="${esc(values[name])}" ${name === "title" || name === "name" ? "required" : ""}></label>`;
  const main = fields.map(([k, label, kind]) => kind === "image"
    ? `<div>${esc(label)}</div><div class="drop" data-key="${k}" tabindex="0" role="button"><img alt="" hidden><span>ลากรูปหรือ PDF มาวาง หรือแตะเพื่อเลือก</span><input type="file" accept="image/*,application/pdf,.pdf" hidden></div><button type="button" class="btn small danger" data-clear="${k}" style="margin-bottom:12px">ลบรูป</button>`
    : control(k, label, kind)).join("");
  const english = fields.filter(([k, , kind]) => kind !== "image" && kind !== "date" && TRANSLATABLE.includes(k)).map(([k, label, kind]) => control(k + "_en", label + " (อังกฤษ)", kind)).join("");
  dlg.className = "";
  dlg.innerHTML = `<form><h2>${esc(title)}</h2>${main}${english ? `<details class="more"><summary>ภาษาอังกฤษ (ไม่บังคับ)</summary>${english}</details>` : ""}<div class="actions"><button class="btn primary" type="submit">บันทึก</button><button class="btn" type="button" data-close>ยกเลิก</button></div></form>`;
  // ช่องอังกฤษไม่บังคับกรอก
  dlg.querySelectorAll("details [required]").forEach((el) => el.required = false);
  dlg.querySelectorAll(".drop").forEach((zone) => {
    const key = zone.dataset.key, input = $("input", zone), pic = $("img", zone);
    const show = (src) => { pic.hidden = !src; if (src) pic.src = src; else pic.removeAttribute("src"); };
    if (values[key]) ctx.store.image(values[key]).then(show).catch(() => {});
    const take = async (f) => {
      const submit = $("[type=submit]", dlg);
      submit.disabled = true; // กันกดบันทึกก่อนแปลงรูปเสร็จ
      if (isPdf(f)) toast("กำลังแปลง PDF…");
      await run(async () => {
        let source = f, note = "";
        if (isPdf(f)) {
          const { blob, pages } = await pdfToImage(f);
          source = blob;
          note = pages > 1 ? `แปลงแล้ว ใช้เฉพาะหน้าแรกจาก ${pages} หน้า` : "แปลง PDF เป็นรูปแล้ว";
        }
        pending[key] = await resize(source);
        show(pending[key]);
        if (note) toast(note);
      });
      submit.disabled = false;
    };
    zone.onclick = (e) => { if (e.target !== input) input.click(); };
    zone.onkeydown = (e) => { if (e.key === "Enter") input.click(); };
    input.onchange = () => input.files[0] && take(input.files[0]);
    zone.ondragover = (e) => { e.preventDefault(); zone.classList.add("over"); };
    zone.ondragleave = () => zone.classList.remove("over");
    zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove("over"); take(e.dataTransfer.files[0]); };
    $(`[data-clear="${key}"]`, dlg).onclick = () => { pending[key] = ""; show(""); };
  });
  // แท็กและหมวดหมู่ที่เคยใช้ กดเพื่อเติมได้เลย
  for (const key of ["category", "tags"]) {
    const field = $(`[name="${key}"]`, dlg);
    const used = [...new Set(ctx.data.items.filter((i) => i.type === values.type).flatMap((i) => key === "tags" ? tags(i.tags) : [i.category]).filter(Boolean))];
    if (!field || !used.length) continue;
    const box = document.createElement("div");
    box.className = "chips suggest";
    box.innerHTML = used.map((t) => `<button type="button" class="chip">${esc(t)}</button>`).join("");
    box.onclick = (e) => {
      const chip = e.target.closest("button");
      if (!chip) return;
      field.value = key === "tags" ? [...new Set([...tags(field.value), chip.textContent])].join(", ") : chip.textContent;
    };
    field.closest("label").after(box);
  }
  // วันสิ้นสุดต้องไม่ก่อนวันเริ่ม
  const start = $("[name=date]", dlg), end = $("[name=dateEnd]", dlg);
  if (start && end) {
    const link = () => end.min = start.value;
    start.addEventListener("input", link);
    link();
  }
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
        next[k] = v ? await ctx.store.addImage(v) : "";
        if (next[k]) added.push(next[k]);
      }
      await onSave(next);
    }, "บันทึกแล้ว");
    if (ok) {
      for (const id of old) await ctx.store.removeImage(id).catch(() => {});
      dlg.close(); await ctx.reload();
    } else {
      for (const id of added) await ctx.store.removeImage(id).catch(() => {});
      btn.disabled = false;
    }
  };
  dlg.showModal();
}

export function styleForm(ctx) {
  const dlg = $("#dlg"), s = ctx.data.site;
  dlg.className = "";
  dlg.innerHTML = `<form><h2>รูปแบบเว็บ</h2><label>ธีม<select name="theme">${Object.entries(THEMES).map(([k, n]) => `<option value="${k}" ${themeOf(s) === k ? "selected" : ""}>${n}</option>`).join("")}</select></label><p class="muted">ส่งลิงก์ธีมเฉพาะให้บริษัทได้ เช่น ?theme=minimal&lang=en</p><label>สีหลัก<input type="color" name="color" value="${esc(s.color)}"></label><div class="chips" style="margin-bottom:12px">${[["น้ำเงิน", "#1556b0"], ["น้ำเงินกรมท่า", "#1b2f6b"], ["ฟ้าเข้ม", "#0b6a99"]].map(([n, c]) => `<button type="button" class="chip" data-color="${c}">${n}</button>`).join("")}</div><label class="row"><input type="checkbox" name="flip" ${s.flip ? "checked" : ""}>ย้ายรูปโปรไฟล์ไปด้านซ้าย</label><label class="row"><input type="checkbox" name="fx" ${s.fx === false ? "" : "checked"}>เปิดลูกเล่นภาพเคลื่อนไหว</label><div class="actions"><button class="btn primary">บันทึก</button><button type="button" class="btn" data-close>ยกเลิก</button></div></form>`;
  dlg.querySelectorAll("[data-color]").forEach((b) => b.onclick = () => $("[name=color]", dlg).value = b.dataset.color);
  $("[data-close]", dlg).onclick = () => dlg.close();
  $("form", dlg).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    if (await run(() => ctx.store.saveSite({ ...ctx.data.site, theme: f.theme.value, color: f.color.value, flip: f.flip.checked, fx: f.fx.checked }), "บันทึกแล้ว")) { dlg.close(); await ctx.reload(); }
  };
  dlg.showModal();
}
