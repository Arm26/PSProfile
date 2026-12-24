// สำรองและนำเข้าข้อมูล
import { run, toast } from "../shared/util.js";
import { TYPES, BLOCKS, isPageId, builtIn, pageImages } from "../shared/model.js";

export function exportData(ctx) {
  return run(async () => {
    const { data, store } = ctx, images = {};
    for (const id of [data.site.photo, ...data.items.map((i) => i.image), ...pageImages(data.site)].filter(Boolean)) images[id] = await store.image(id);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...data, images }, null, 1)], { type: "application/json" }));
    a.download = "data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "ดาวน์โหลด data.json แล้ว");
}

function check(next) {
  const okId = (x) => typeof x === "string" && /^[\w-]{1,80}$/.test(x);
  const ok = next.site && Array.isArray(next.site.blocks) && next.site.blocks.every((b) => TYPES[b.id] || b.id === "lab")
    && Array.isArray(next.items) && next.items.every((i) => okId(i.id) && (TYPES[i.type] || i.type === "circuits"))
    && Object.keys(next.images || {}).every(okId)
    && Object.entries(next.site.pages || {}).every(([id, p]) => isPageId(id) && Array.isArray(p.blocks) && p.blocks.every((b) => okId(b.id) && BLOCKS[b.type]))
    && (next.site.menu || []).every((m) => builtIn(m.id) || isPageId(m.id));
  if (!ok) throw new Error("ไฟล์ไม่ใช่ข้อมูลของเว็บนี้");
}

export function importData(ctx) {
  const input = document.createElement("input");
  input.type = "file"; input.accept = ".json,application/json";
  input.onchange = () => run(async () => {
    const next = JSON.parse(await input.files[0].text());
    check(next);
    if (!confirm("แทนที่ข้อมูลทั้งหมดด้วยไฟล์นี้?")) return;
    await ctx.store.replaceAll(next);
    await ctx.reload();
    toast("นำเข้าแล้ว");
  });
  input.click();
}
