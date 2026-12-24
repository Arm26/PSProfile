// จุดเริ่มของหลังบ้าน: ล็อกอินก่อน แล้วจึงแสดงหน้าเว็บพร้อมเครื่องมือแก้ไข
import { $, run, toast } from "../shared/util.js";
import { startSite } from "../public/app.js";
import { createEditor } from "./editor.js";

const ctx = await startSite(createEditor());
const { store } = ctx;
const bar = $("#bar"), app = $("#app"), dlg = $("#dlg");
const local = store.mode === "local";

function showBar() {
  bar.hidden = false;
  bar.innerHTML = `<b>หลังบ้าน ${local ? "(ทดลอง: บันทึกในเครื่องนี้)" : "(บันทึกขึ้นเว็บทันที)"}</b><button class="btn small" data-act="profile">โปรไฟล์</button><button class="btn small" data-act="menu">จัดการเมนู</button><button class="btn small" data-act="style">รูปแบบเว็บ</button><button class="btn small" data-act="export">สำรองข้อมูล</button><button class="btn small" data-act="import">นำเข้า</button>${local ? `<button class="btn small danger" data-act="reset">ล้างแบบร่าง</button>` : `<button class="btn small" id="logout">ออกจากระบบ</button>`}<a class="btn small" href="index.html">ดูหน้าบ้าน</a>`;
  const out = $("#logout");
  if (out) out.onclick = () => store.logout();
}

async function enter() {
  if (store.empty === undefined || !ctx.data) await run(() => ctx.reload());
  // ฐานข้อมูลยังว่าง: สร้างข้อมูลเริ่มต้น
  if (store.empty && !await run(async () => { await store.replaceAll({ ...window.SAMPLE_DATA }); await ctx.reload(); }, "สร้างข้อมูลเริ่มต้นในฐานข้อมูลแล้ว")) return;
  showBar();
}

function loginScreen() {
  ctx.data = null;
  bar.hidden = true;
  if (dlg.open) dlg.close();
  $("#nav").innerHTML = "";
  app.innerHTML = `<form class="card login"><h1>เข้าสู่ระบบหลังบ้าน</h1><label>อีเมล<input type="email" name="email" autocomplete="username" required></label><label>รหัสผ่าน<input type="password" name="pass" autocomplete="current-password" required></label><div class="actions"><button class="btn primary">เข้าสู่ระบบ</button><a class="btn" href="index.html">กลับหน้าบ้าน</a></div></form>`;
  $("form", app).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    try { await store.login(f.email.value, f.pass.value); }
    catch { toast("อีเมลหรือรหัสผ่านไม่ถูกต้อง"); }
  };
}

if (local) await enter();
else store.onAuth((user) => user ? enter() : loginScreen());
