// หน้าตาของแต่ละหน้า (หน้าบ้าน) ส่วนปุ่มแก้ไขมาจาก ctx.ui ที่หลังบ้านส่งเข้ามา
import { esc, nl, safeUrl, tags } from "../shared/util.js";
import { L, T, getLang } from "../shared/i18n.js";
import { TYPES, ROLES, ROLES_EN, DATED, menu, menuLabel, homeBlocks, sorted, isPageId } from "../shared/model.js";
import { labHtml } from "./lab.js";

export function createViews(ctx) {
  const list = (type) => sorted(ctx.data, type);
  // ช่วงวันที่อบรม เช่น 7–8 ธ.ค. 2569 ถ้าไม่มีวันที่ใช้ปีที่กรอกไว้
  function trained(it) {
    const from = Date.parse(it.date || it.dateEnd || ""), to = Date.parse(it.dateEnd || it.date || "");
    if (!from) return String(T(it, "year"));
    const f = new Intl.DateTimeFormat(getLang() === "en" ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    return f.formatRange(from, Math.max(from, to));
  }
  const certLabels = (i) => [...new Set([T(i, "category"), ...tags(T(i, "tags"))].filter(Boolean))];
  const editing = () => ctx.ui.editing;
  const typeName = (t) => L(TYPES[t].name, TYPES[t].en);

  const driveThumb = (link) => { const m = String(link || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/); return m && safeUrl(link) && `<a href="${safeUrl(link)}" target="_blank" rel="noopener"><img class="shot" src="https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000" alt=""></a>`; };
  const img = (id, alt, cls, zoom) => id
    ? (zoom ? `<button class="shot" data-act="zoom" data-img="${esc(id)}" aria-label="${L("ดูภาพ", "View image")} ${esc(alt)}"><img class="shot" data-src="${esc(id)}" alt="${esc(alt)}"></button>` : `<img class="${cls}" data-src="${esc(id)}" alt="${esc(alt)}">`)
    : `<div class="${cls}">${L("ยังไม่มีรูป", "No image")}</div>`;
  const chips = (value) => `<div class="chips">${tags(value).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>`;
  const hasStory = (it) => it.problem || it.action || it.result;

  function card(it) {
    const link = safeUrl(it.link) ? `<p><a href="${safeUrl(it.link)}" target="_blank" rel="noopener">${L("เปิดลิงก์", "Open link")} ↗</a></p>` : "";
    const title = `<h3>${esc(T(it, "title"))}</h3>`, desc = nl(T(it, "desc"));
    let body;
    if (it.type === "timeline") body = `<div class="year">${esc(T(it, "year"))}</div>${title}<div class="muted">${desc}</div>`;
    else if (it.type === "experience" || it.type === "education") body = `${title}<div>${esc(T(it, "org"))}</div><div class="year">${esc(T(it, "period"))}</div><div class="muted">${desc}</div>`;
    else if (it.type === "skills") body = title + chips(T(it, "tags"));
    else if (it.type === "certs") body = `${(!it.image && driveThumb(it.link)) || img(it.image, T(it, "title"), "shot", true)}${title}<div class="muted">${esc([T(it, "org"), it.hours && it.hours + L(" ชั่วโมง", " hours")].filter(Boolean).join(" · "))}</div><div class="year">${esc([trained(it), T(it, "schedule")].filter(Boolean).join(" · "))}</div><div class="chips">${(certLabels(it).length ? certLabels(it) : [L("อื่น ๆ", "Other")]).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>${link}`;
    else body = `${img(it.image, T(it, "title"), "shot", true)}${title}${it.year ? `<div class="year">${esc(T(it, "year"))}</div>` : ""}<p class="muted">${desc}</p>${chips(T(it, "tags"))}${it.type === "projects" && hasStory(it) ? `<p><a href="#project/${esc(it.id)}">${L("อ่านเรื่องราว", "Read case study")} →</a></p>` : ""}${link}`;
    return `<article class="card" data-id="${esc(it.id)}">${body}${ctx.ui.cardTools(it.type)}</article>`;
  }

  function section(type, { limit, more, filtered } = {}) {
    let items = list(type), bar = "";
    if (filtered) {
      const labels = (i) => certLabels(i).length ? certLabels(i) : [L("อื่น ๆ", "Other")], all = L("ทั้งหมด", "All");
      const cats = [all, ...new Set(items.flatMap(labels))];
      if (!cats.includes(ctx.filter)) ctx.filter = all;
      if (!editing()) {
        bar = `<div class="chips no-print" style="margin-bottom:16px">${cats.map((c) => `<button class="chip ${c === ctx.filter ? "on" : ""}" data-act="filter" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
        if (ctx.filter !== all) items = items.filter((i) => labels(i).includes(ctx.filter));
      }
    }
    if (limit && !editing()) items = DATED.includes(type) ? items.slice(0, limit) : items.slice(-limit);
    if (!items.length && !editing() && ["activities", "projects"].includes(type)) return "";
    const layout = type === "timeline" ? "list timeline" : ["experience", "education", "skills"].includes(type) ? "list" : "grid";
    const action = editing() ? ctx.ui.addButton(type) : more ? `<a href="#${more}">${L("ดูทั้งหมด", "See all")} →</a>` : "";
    return `<section><div class="head"><h2>${typeName(type)}</h2>${action}</div>${bar}<div class="${layout}" ${DATED.includes(type) ? "" : `data-sort="${type}"`}>${items.map(card).join("")}</div></section>`;
  }

  function contactLinks() {
    const s = ctx.data.site;
    return [s.email && `${L("อีเมล", "Email")}: <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`, s.phone && `${L("โทร", "Phone")}: ${esc(s.phone)}`, s.location && esc(T(s, "location")), safeUrl(s.github) && `<a href="${safeUrl(s.github)}" target="_blank" rel="noopener">GitHub</a>`, safeUrl(s.linkedin) && `<a href="${safeUrl(s.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`].filter(Boolean);
  }
  const contactChips = () => `<div class="chips">${contactLinks().map((c) => `<span class="chip">${c}</span>`).join("")}</div>`;
  const printButton = () => `<button class="btn primary no-print" data-act="print">${L("บันทึกเป็น PDF / พิมพ์", "Save as PDF / Print")}</button>`;
  const roles = () => getLang() === "en" ? ctx.data.site.roles_en || ROLES_EN : ctx.data.site.roles ?? ROLES;

  function stats() {
    const skills = list("skills").flatMap((s) => tags(s.tags)).length;
    return `<div class="stats">${[[list("certs").length, L("เกียรติบัตร", "Certificates")], [list("projects").length, L("ผลงาน", "Projects")], [skills, L("ทักษะ", "Skills")]].map(([n, l]) => `<div class="stat reveal" data-count="${n}"><b>${n}</b><span>${l}</span></div>`).join("")}</div>`;
  }

  const views = {
    home() {
      const s = ctx.data.site, words = tags(roles());
      const hero = `<div class="herobox"><canvas id="circuit" aria-hidden="true"></canvas><div class="hero ${s.flip ? "flip" : ""}"><div class="text"><div class="year">${esc(T(s, "status"))}</div><h1>${esc(T(s, "name"))}</h1><h2>${esc(T(s, "title"))}</h2>${words.length ? `<div class="term" aria-label="${esc(roles())}"><span aria-hidden="true">&gt; </span><span id="term" aria-hidden="true"></span><i aria-hidden="true"></i></div>` : ""}<p class="muted">${nl(T(s, "intro"))}</p><div class="actions"><a class="btn primary" href="#hr">${L("สรุปประวัติ 1 หน้า", "One-page summary")}</a><a class="btn" href="#contact">${L("ติดต่อ", "Contact")}</a></div></div><div class="pic">${img(s.photo, T(s, "name"), "photo")}</div></div></div>` + stats();
      const timelineOn = menu(s).find((m) => m.id === "timeline")?.on;
      const blocks = homeBlocks(s).filter((b) => editing() || (b.on && (b.id !== "timeline" || timelineOn))).map((b) => {
        const html = b.id === "lab" ? labHtml() : section(b.id, { limit: 3, more: b.id === "projects" || b.id === "activities" ? "portfolio" : b.id });
        return ctx.ui.homeBlock(b, html);
      }).join("");
      return hero + `<div id="blocks">${blocks}</div>`;
    },
    hr() {
      const s = ctx.data.site;
      const rows = (type, n, f) => (DATED.includes(type) ? list(type).slice(0, n) : list(type).slice(-n).reverse()).map(f).join("");
      const job = (i) => `<li><b>${esc(T(i, "title"))}</b> · ${esc(T(i, "org"))} <span class="muted">${esc(T(i, "period"))}</span></li>`;
      return `<section class="hr"><div class="head"><div><h1>${esc(T(s, "name"))}</h1><h2>${esc(T(s, "title"))}</h2></div>${printButton()}</div>
        <div class="hrtop"><div>${contactChips()}<p>${nl(T(s, "summary"))}</p></div><figure class="qr"><div id="qr"></div><figcaption class="muted">${L("สแกนเพื่อดูผลงานออนไลน์", "Scan to view online")}</figcaption></figure></div>
        <div class="hrgrid"><div><h3>${typeName("skills")}</h3>${list("skills").map((i) => `<p><b>${esc(T(i, "title"))}:</b> ${esc(T(i, "tags"))}</p>`).join("")}<h3>${typeName("certs")}</h3><ul>${rows("certs", 4, (i) => `<li>${esc(T(i, "title"))} <span class="muted">${esc(trained(i))}</span></li>`)}</ul></div>
        <div><h3>${typeName("experience")}</h3><ul>${rows("experience", 3, job)}</ul><h3>${typeName("education")}</h3><ul>${rows("education", 2, job)}</ul><h3>${typeName("projects")}</h3><ul>${rows("projects", 3, (i) => `<li><a href="#project/${esc(i.id)}">${esc(T(i, "title"))}</a></li>`)}</ul></div></div></section>`;
    },
    resume() {
      const s = ctx.data.site;
      return `<section><div class="head"><div><h1>${esc(T(s, "name"))}</h1><h2>${esc(T(s, "title"))}</h2></div>${printButton()}</div>${contactChips()}<p>${nl(T(s, "summary"))}</p></section>${section("experience")}${section("education")}${section("skills")}<section><h2>${L("การอบรมและเกียรติบัตร", "Training and certificates")}</h2><ul>${list("certs").map((c) => `<li>${esc(T(c, "title"))} — ${esc(T(c, "org"))} (${esc(trained(c))})</li>`).join("")}</ul></section>`;
    },
    timeline: () => section("timeline"),
    certs: () => section("certs", { filtered: true }),
    portfolio: () => section("projects") + section("activities") || `<p class="wrap">${L("ยังไม่มีผลงาน", "Nothing here yet")}</p>`,
    circuit: () => `<div id="cad"></div>`,
    load: () => `<div id="loadcalc"></div>`,
    contact: () => `<section><h1>${L("ติดต่อ", "Contact")}</h1><div class="card">${contactLinks().map((c) => `<p>${c}</p>`).join("")}</div></section>`
  };

  function caseStudy(it) {
    const steps = [["problem", L("ปัญหา", "Problem")], ["action", L("วิธีแก้", "What I did")], ["result", L("ผลลัพธ์", "Result")]];
    return `<section><p><a href="#portfolio">← ${L("กลับไปหน้าผลงาน", "Back to portfolio")}</a></p><h1>${esc(T(it, "title"))}</h1>${chips(T(it, "tags"))}
      ${it.image ? `<figure>${img(it.image, T(it, "title"), "shot", true)}</figure>` : ""}
      <div class="story">${steps.map(([k, label], i) => `<div class="card"><span class="step">${i + 1}</span><h3>${label}</h3><p>${nl(T(it, k)) || `<span class="muted">${L("ยังไม่ได้ใส่ข้อมูล", "Not written yet")}</span>`}</p></div>`).join("")}</div></section>`;
  }

  function blockHtml(b) {
    let body = "";
    if (b.type === "heading") body = `<h2>${esc(T(b, "text"))}</h2>`;
    else if (b.type === "text") body = `<p>${nl(T(b, "text"))}</p>`;
    else if (b.type === "image") body = `<figure>${img(b.image, T(b, "text") || "image", "shot", true)}${b.text ? `<figcaption class="muted">${esc(T(b, "text"))}</figcaption>` : ""}</figure>`;
    else if (b.type === "button") body = safeUrl(b.url) ? `<p><a class="btn primary" href="${safeUrl(b.url)}" target="_blank" rel="noopener">${esc(T(b, "text") || L("เปิดลิงก์", "Open"))}</a></p>` : editing() ? `<p class="muted">ปุ่มนี้ยังไม่มีลิงก์ https://</p>` : "";
    else if (b.type === "video") {
      const id = String(b.url || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/)?.[1];
      body = id ? `<iframe class="video" src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(T(b, "text") || "video")}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>${b.text ? `<p class="muted">${esc(T(b, "text"))}</p>` : ""}` : editing() ? `<p class="muted">ลิงก์ YouTube ไม่ถูกต้อง</p>` : "";
    }
    return `<div class="pblock ${editing() ? "card" : "reveal"}" data-bid="${esc(b.id)}">${body}${ctx.ui.blockTools()}</div>`;
  }

  function customPage(id) {
    const item = menu(ctx.data.site).find((m) => m.id === id);
    const blocks = ctx.data.site.pages[id].blocks.map(blockHtml).join("");
    return `<section><h1>${esc(item ? menuLabel(item, getLang()) : "")}</h1>${ctx.ui.addBar()}<div class="list" id="pageBlocks">${blocks || (editing() ? "" : `<p class="muted">${L("ยังไม่มีเนื้อหา", "No content yet")}</p>`)}</div></section>`;
  }

  return {
    current() {
      const h = location.hash.slice(1);
      if (views[h] || (isPageId(h) && ctx.data.site.pages?.[h])) return h;
      return h.startsWith("project/") && list("projects").some((i) => "project/" + i.id === h) ? h : "home";
    },
    html(page) {
      if (views[page]) return views[page]();
      if (page.startsWith("project/")) return caseStudy(list("projects").find((i) => "project/" + i.id === page));
      return customPage(page);
    },
    roles
  };
}
