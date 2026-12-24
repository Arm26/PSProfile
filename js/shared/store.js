// ชั้นเก็บข้อมูล: Firebase (ถ้าตั้งค่าใน config.js) หรือโหมดทดลองในเบราว์เซอร์
const SDK = "https://www.gstatic.com/firebasejs/13.5.1";
const KEY = "portfolio-draft-v1";
const clone = (x) => JSON.parse(JSON.stringify(x));

async function localStore() {
  let base = window.SAMPLE_DATA;
  // ถ้ามีไฟล์ data.json ในเว็บ (แบบ A) จะใช้แทนข้อมูลตัวอย่าง
  try {
    const r = await fetch("data.json", { cache: "no-store" });
    if (r.ok) base = await r.json();
  } catch {}
  let data = clone(base);
  try { data = JSON.parse(localStorage.getItem(KEY)) || data; } catch {}
  const persist = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch { throw new Error("พื้นที่เบราว์เซอร์เต็ม ลดจำนวนรูป หรือใช้ Firebase"); }
    data = next;
  };
  return {
    mode: "local",
    onAuth: (cb) => cb(null),
    async load() { return clone({ site: data.site, items: data.items }); },
    async image(id) { return data.images?.[id] || ""; },
    async addImage(url) {
      const id = "img-" + crypto.randomUUID();
      persist({ ...data, images: { ...data.images, [id]: url } });
      return id;
    },
    async removeImage(id) {
      const images = { ...data.images }; delete images[id];
      persist({ ...data, images });
    },
    async saveSite(site) { persist({ ...data, site }); },
    async saveItems(list) {
      const map = new Map(data.items.map((i) => [i.id, i]));
      list.forEach((i) => map.set(i.id, i));
      persist({ ...data, items: [...map.values()] });
    },
    async removeItem(id) { persist({ ...data, items: data.items.filter((i) => i.id !== id) }); },
    async replaceAll(next) { persist(clone(next)); },
    async reset() { localStorage.removeItem(KEY); }
  };
}

async function firebaseStore(config) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`)
  ]);
  const app = initializeApp(config);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  const siteRef = F.doc(db, "site", "main");
  const cache = new Map();

  // เขียนเป็นชุด ชุดละไม่เกินขีดจำกัดขนาดของ Firestore
  const commit = async (ops) => {
    for (let i = 0; i < ops.length; i += 8) {
      const b = F.writeBatch(db);
      ops.slice(i, i + 8).forEach(([ref, value]) => value ? b.set(ref, value) : b.delete(ref));
      await b.commit();
    }
  };

  return {
    mode: "firebase",
    empty: false,
    onAuth: (cb) => A.onAuthStateChanged(auth, cb),
    login: (email, pass) => A.signInWithEmailAndPassword(auth, email, pass),
    logout: () => A.signOut(auth),
    async load() {
      const s = await F.getDoc(siteRef);
      this.empty = !s.exists();
      if (this.empty) return clone({ site: window.SAMPLE_DATA.site, items: window.SAMPLE_DATA.items });
      const q = await F.getDocs(F.collection(db, "items"));
      return { site: s.data(), items: q.docs.map((d) => d.data()) };
    },
    async image(id) {
      if (!cache.has(id)) {
        const d = await F.getDoc(F.doc(db, "images", id));
        cache.set(id, d.exists() ? d.data().data : "");
      }
      return cache.get(id);
    },
    async addImage(url) {
      const ref = F.doc(F.collection(db, "images"));
      await F.setDoc(ref, { data: url });
      cache.set(ref.id, url);
      return ref.id;
    },
    removeImage: (id) => F.deleteDoc(F.doc(db, "images", id)),
    saveSite: (site) => F.setDoc(siteRef, site),
    saveItems: (list) => commit(list.map((i) => [F.doc(db, "items", i.id), i])),
    removeItem: (id) => F.deleteDoc(F.doc(db, "items", id)),
    async replaceAll(next) {
      const old = await F.getDocs(F.collection(db, "items"));
      const keep = new Set(next.items.map((i) => i.id));
      await commit(Object.entries(next.images || {}).map(([id, data]) => [F.doc(db, "images", id), { data }]));
      await commit(next.items.map((i) => [F.doc(db, "items", i.id), i]));
      await commit(old.docs.filter((d) => !keep.has(d.id)).map((d) => [d.ref, null]));
      // เขียน site เป็นลำดับสุดท้าย เพื่อให้การนำเข้าที่ล้มกลางทางลองใหม่ได้
      await F.setDoc(siteRef, next.site);
      this.empty = false;
      cache.clear();
    }
  };
}

export function createStore() {
  const c = window.FIREBASE_CONFIG;
  return c && c.apiKey ? firebaseStore(c) : localStore();
}
