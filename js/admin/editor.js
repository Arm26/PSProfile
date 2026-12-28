// ปุ่มแก้ไขบนหน้าเว็บ ลากวาง และคำสั่งของผู้ดูแล
import { $, run } from "../shared/util.js";
import { TYPES, BLOCKS, SITE_FIELDS, ROLES, ROLES_EN, DATED, homeBlocks, ofType } from "../shared/model.js";
import { openForm, styleForm } from "./forms.js";
import { menuForm } from "./menu.js";
import { exportData, importData } from "./backup.js";

export function createEditor() {
  let sortables = [], ctx;
  const save = async (fn, msg) => { await run(fn, msg); await ctx.reload(); };

  async function savePage(id, blocks, msg = "บันทึกแล้ว") {
    const pages = { ...ctx.data.site.pages, [id]: { blocks } };
    const ok = await run(() => ctx.store.saveSite({ ...ctx.data.site, pages }), msg);
    await ctx.reload();
    return ok;
  }
  const saveOrder = (ids) => save(() => ctx.store.saveItems(ids.map((id, i) => ({ ...ctx.data.items.find((x) => x.id === id), order: i + 1 }))), "บันทึกลำดับแล้ว");

  function editItem(type, item) {
    const value = item || { id: crypto.randomUUID(), type, order: Math.max(0, ...ofType(ctx.data, type).map((i) => i.order)) + 1 };
    openForm(ctx, (item ? "แก้ไข" : "เพิ่ม") + TYPES[type].name, TYPES[type].fields, value, (next) => ctx.store.saveItems([next]));
  }
  function editBlock(kind, block) {
    const id = ctx.current(), blocks = ctx.data.site.pages[id].blocks;
    const value = block || { id: crypto.randomUUID(), type: kind };
    openForm(ctx, (block ? "แก้ไข" : "เพิ่ม") + BLOCKS[kind].name, BLOCKS[kind].fields, value, (next) => {
      const all = block ? blocks.map((b) => b.id === next.id ? next : b) : [...blocks, next];
      return ctx.store.saveSite({ ...ctx.data.site, pages: { ...ctx.data.site.pages, [id]: { blocks: all } } });
    });
  }

  function bindSort() {
    sortables.forEach((s) => s.destroy());
    sortables = [];
    if (!window.Sortable) return;
    const sortable = (el, handle, onEnd) => el && sortables.push(new Sortable(el, { handle, animation: 150, onEnd }));
    document.querySelectorAll("#app [data-sort]").forEach((el) => sortable(el, ".card .handle", () => saveOrder([...el.children].map((c) => c.dataset.id))));
    const pageBox = $("#pageBlocks");
    sortable(pageBox, ".handle", () => {
      const id = ctx.current(), all = ctx.data.site.pages[id].blocks;
      savePage(id, [...pageBox.children].map((c) => all.find((b) => b.id === c.dataset.bid)), "บันทึกลำดับแล้ว");
    });
    const blocks = $("#blocks");
    sortable(blocks, ".block-handle", () => {
      const order = [...blocks.children].map((c) => homeBlocks(ctx.data.site).find((b) => b.id === c.dataset.block));
      save(() => ctx.store.saveSite({ ...ctx.data.site, blocks: order }), "บันทึกลำดับแล้ว");
    });
  }

  return {
    editing: true,
    cardTools: (type) => `<div class="tools">${DATED.includes(type) ? "" : `<button class="btn small handle" aria-label="ลากเพื่อย้าย">⠿ ลาก</button><button class="btn small" data-act="up" aria-label="เลื่อนขึ้น">↑</button><button class="btn small" data-act="down" aria-label="เลื่อนลง">↓</button>`}<button class="btn small" data-act="edit">แก้ไข</button><button class="btn small danger" data-act="del">ลบ</button></div>`,
    blockTools: () => `<div class="tools"><button class="btn small handle">⠿ ลาก</button><button class="btn small" data-act="bup" aria-label="เลื่อนขึ้น">↑</button><button class="btn small" data-act="bdown" aria-label="เลื่อนลง">↓</button><button class="btn small" data-act="bedit">แก้ไข</button><button class="btn small danger" data-act="bdel">ลบ</button></div>`,
    addButton: (type) => `<button class="btn" data-act="add" data-type="${type}">+ เพิ่ม</button>`,
    addBar: () => `<div class="actions addbar"><b>+ เพิ่มบล็อก:</b>${Object.entries(BLOCKS).map(([k, v]) => `<button class="btn small" data-act="badd" data-kind="${k}">${v.name}</button>`).join("")}</div>`,
    homeBlock: (b, html) => `<div class="block editing ${b.on ? "" : "off"}" data-block="${b.id}"><button class="btn small block-handle handle">⠿ ลากย้ายทั้งส่วน</button> <button class="btn small" data-act="toggle" data-block="${b.id}">${b.on ? "ซ่อนส่วนนี้" : "แสดงส่วนนี้"}</button>${html}</div>`,
    afterRender(c) { ctx = c; bindSort(); },
    circuitHost: () => ({
      editing: true,
      publish: (title, json) => save(() => ctx.store.saveItems([{ id: crypto.randomUUID(), type: "circuits", order: Math.max(0, ...ofType(ctx.data, "circuits").map((i) => i.order)) + 1, title, data: json }]), "เผยแพร่แล้ว"),
      unpublish: (id) => save(() => ctx.store.removeItem(id), "ลบแล้ว")
    }),
    async handle(act, el) {
      const { store, data } = ctx;
      const id = el.closest("[data-id]")?.dataset.id, item = data.items.find((i) => i.id === id);
      if (act === "add") editItem(el.dataset.type);
      else if (act === "edit") editItem(item.type, item);
      else if (act === "del") {
        if (!confirm(`ลบ "${item.title}" ?`)) return;
        if (await run(() => store.removeItem(id), "ลบแล้ว")) {
          if (item.image) await store.removeImage(item.image).catch(() => {});
          await ctx.reload();
        }
      } else if (act === "up" || act === "down") {
        const ids = ofType(data, item.type).map((i) => i.id), a = ids.indexOf(id), b = a + (act === "up" ? -1 : 1);
        if (b >= 0 && b < ids.length) { [ids[a], ids[b]] = [ids[b], ids[a]]; await saveOrder(ids); }
      } else if (act === "toggle") {
        const blocks = homeBlocks(data.site).map((b) => b.id === el.dataset.block ? { ...b, on: !b.on } : b);
        await save(() => store.saveSite({ ...data.site, blocks }));
      } else if (act === "badd") editBlock(el.dataset.kind);
      else if (["bedit", "bdel", "bup", "bdown"].includes(act)) {
        const pid = ctx.current(), blocks = [...data.site.pages[pid].blocks];
        const i = blocks.findIndex((b) => b.id === el.closest("[data-bid]").dataset.bid), b = blocks[i];
        if (act === "bedit") editBlock(b.type, b);
        else if (act === "bdel") {
          if (!confirm("ลบบล็อกนี้?")) return;
          blocks.splice(i, 1);
          if (await savePage(pid, blocks, "ลบแล้ว") && b.image) await store.removeImage(b.image).catch(() => {});
        } else {
          const j = i + (act === "bup" ? -1 : 1);
          if (j < 0 || j >= blocks.length) return;
          [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
          await savePage(pid, blocks, "บันทึกลำดับแล้ว");
        }
      } else if (act === "profile") openForm(ctx, "โปรไฟล์", SITE_FIELDS, { roles: ROLES, roles_en: ROLES_EN, ...data.site }, (next) => store.saveSite(next));
      else if (act === "menu") menuForm(ctx);
      else if (act === "style") styleForm(ctx);
      else if (act === "export") exportData(ctx);
      else if (act === "import") importData(ctx);
      else if (act === "reset" && confirm("ลบแบบร่างในเครื่องนี้ แล้วกลับไปใช้ข้อมูลเริ่มต้น?")) { await store.reset(); location.reload(); }
    }
  };
}
