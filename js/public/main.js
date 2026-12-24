// จุดเริ่มของหน้าบ้าน
import { startSite } from "./app.js";

const ctx = await startSite();
try { await ctx.reload(); }
catch (e) {
  console.error(e);
  document.querySelector("#app").innerHTML = `<p class="wrap">โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่ภายหลัง</p>`;
}
