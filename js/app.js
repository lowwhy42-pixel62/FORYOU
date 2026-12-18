import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, addDoc, deleteDoc, doc, setDoc, onSnapshot,
  query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, DEFAULT_START_DATE, SURPRISES } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

let me = null;                 // user login saat ini
let users = {};                // uid -> {name,bio,avatar}
let startDate = DEFAULT_START_DATE;
let unsubs = [];

/* ================= NAVIGASI ================= */
function showPage() {
  const page = (location.hash || "#home").slice(1);
  const valid = ["home", "galeri", "pesan", "kenangan", "profil"];
  const p = valid.includes(page) ? page : "home";
  $$(".page").forEach((el) => el.classList.toggle("active", el.id === "page-" + p));
  $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.page === p));
  window.scrollTo({ top: 0 });
  if (p === "pesan") scrollChat();
}
window.addEventListener("hashchange", showPage);
showPage();

$("#toTop").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });

/* ================= MUSIK ================= */
const song = $("#song");
$("#playPause").onclick = () => {
  if (song.paused) song.play().then(() => ($("#playPause").textContent = "❚❚")).catch(() => {});
  else { song.pause(); $("#playPause").textContent = "▶"; }
};

/* ================= HITUNG HARI ================= */
function updateCounter() {
  const start = new Date(startDate + "T00:00:00");
  const days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
  $("#dayCount").textContent = days.toLocaleString("id-ID");
}
setInterval(updateCounter, 60000);

/* ================= UTIL ================= */
const esc = (s = "") => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nameOf = (uid) => users[uid]?.name || (uid === me?.uid ? "Aku" : "Dia");
const fmtTime = (ts) => {
  if (!ts?.toDate) return "";
  return ts.toDate().toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

// Kompres gambar -> data URL JPEG (muat di dokumen Firestore, tanpa Storage berbayar)
function compressImage(file, maxSide = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r);
      c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = reject;
    img.src = url;
  });
}

function openLightbox(src) {
  $("#lightImg").src = src;
  $("#lightbox").classList.add("show");
}
$("#lightbox").onclick = () => $("#lightbox").classList.remove("show");

function showModal(html) {
  $("#modalBody").innerHTML = html;
  $("#modal").classList.add("show");
}
$("#modalClose").onclick = () => $("#modal").classList.remove("show");

function floatHearts(n = 18) {
  for (let i = 0; i < n; i++) {
    const h = document.createElement("div");
    h.className = "float-heart";
    h.textContent = "♥";
    h.style.left = Math.random() * 100 + "vw";
    h.style.fontSize = 16 + Math.random() * 30 + "px";
    h.style.animationDelay = Math.random() * 1.2 + "s";
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 5000);
  }
}

$("#surpriseBtn").onclick = (e) => {
  e.preventDefault();
  const msg = SURPRISES[Math.floor(Math.random() * SURPRISES.length)];
  showModal(`<div class="script" style="font-size:2.6rem">Kejutan! 🎁</div><p>${esc(msg)}</p>`);
  floatHearts();
};

/* ================= AUTH ================= */
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#loginErr").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, $("#loginEmail").value.trim(), $("#loginPass").value);
  } catch (err) {
    $("#loginErr").textContent = "Email atau kata sandi salah, atau Firebase belum diisi.";
  }
});
$("#logoutBtn").onclick = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
  unsubs.forEach((u) => u());
  unsubs = [];
  me = user;
  $("#loginOverlay").classList.toggle("show", !user);
  if (user) startListeners();
});

/* ================= REALTIME DATA ================= */
function startListeners() {
  // profil pengguna
  unsubs.push(onSnapshot(collection(db, "users"), (snap) => {
    users = {};
    snap.forEach((d) => (users[d.id] = d.data()));
    renderProfile();
  }));

  // pengaturan pasangan (tanggal jadian)
  unsubs.push(onSnapshot(doc(db, "settings", "couple"), (d) => {
    if (d.exists() && d.data().startDate) startDate = d.data().startDate;
    $("#profStart").value = startDate;
    updateCounter();
  }));

  // pesan
  unsubs.push(onSnapshot(query(collection(db, "messages"), orderBy("createdAt", "asc")), (snap) => {
    const list = $("#chatList");
    list.innerHTML = "";
    if (snap.empty) list.innerHTML = '<div class="empty">Belum ada pesan. Kirim kabar pertamamu ♡</div>';
    snap.forEach((d) => {
      const m = d.data();
      const mine = m.from === me.uid;
      const el = document.createElement("div");
      el.className = "msg " + (mine ? "me" : "them");
      el.innerHTML =
        (m.image ? `<img src="${m.image}" alt="foto">` : "") +
        (m.text ? `<div>${esc(m.text)}</div>` : "") +
        `<time>${mine ? "" : esc(nameOf(m.from)) + " · "}${fmtTime(m.createdAt)}</time>` +
        (mine ? '<button class="del" title="Hapus">✕</button>' : "");
      el.querySelector("img")?.addEventListener("click", () => openLightbox(m.image));
      el.querySelector(".del")?.addEventListener("click", () => deleteDoc(doc(db, "messages", d.id)));
      list.appendChild(el);
    });
    scrollChat();
  }));

  // galeri
  unsubs.push(onSnapshot(query(collection(db, "photos"), orderBy("createdAt", "desc")), (snap) => {
    const g = $("#gallery");
    g.innerHTML = "";
    if (snap.empty) g.innerHTML = '<div class="empty">Belum ada foto. Kirim foto pertama kalian ♡</div>';
    snap.forEach((d) => {
      const p = d.data();
      const el = document.createElement("div");
      el.className = "glass item";
      el.innerHTML =
        `<img src="${p.data}" alt="">` +
        `<div class="cap">${esc(p.caption || "")}<small>${esc(nameOf(p.from))} · ${fmtTime(p.createdAt)}</small></div>` +
        (p.from === me.uid ? '<button class="del" title="Hapus">✕</button>' : "");
      el.querySelector("img").onclick = () => openLightbox(p.data);
      el.querySelector(".del")?.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (confirm("Hapus foto ini?")) deleteDoc(doc(db, "photos", d.id));
      });
      g.appendChild(el);
    });
  }));

  // kenangan
  unsubs.push(onSnapshot(query(collection(db, "memories"), orderBy("date", "desc")), (snap) => {
    const t = $("#timeline");
    t.innerHTML = "";
    if (snap.empty) t.innerHTML = '<div class="empty">Belum ada kenangan tertulis ♡</div>';
    snap.forEach((d) => {
      const m = d.data();
      const el = document.createElement("div");
      el.className = "glass tl-item";
      const dateTxt = new Date(m.date + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
      el.innerHTML =
        `<h3>${esc(m.title)}</h3><div class="date">${dateTxt} · ${esc(nameOf(m.from))}</div><p>${esc(m.note || "")}</p>` +
        (m.from === me.uid ? '<button class="del" title="Hapus">✕</button>' : "");
      el.querySelector(".del")?.addEventListener("click", () => confirm("Hapus kenangan ini?") && deleteDoc(doc(db, "memories", d.id)));
      t.appendChild(el);
    });
  }));
}

function scrollChat() {
  const l = $("#chatList");
  requestAnimationFrame(() => (l.scrollTop = l.scrollHeight));
}

/* ================= KIRIM PESAN ================= */
$("#chatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = $("#chatInput").value.trim();
  if (!text) return;
  $("#chatInput").value = "";
  await addDoc(collection(db, "messages"), { text, from: me.uid, createdAt: serverTimestamp() });
});

$("#chatImg").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const image = await compressImage(f);
  await addDoc(collection(db, "messages"), { text: "", image, from: me.uid, createdAt: serverTimestamp() });
});

/* ================= KIRIM FOTO (GALERI) ================= */
let pendingPhoto = null;
$("#photoInput").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  pendingPhoto = await compressImage(f, 1100, 0.75);
  $("#photoPreview").src = pendingPhoto;
  $("#captionBox").hidden = false;
});
$("#photoCancel").onclick = () => { pendingPhoto = null; $("#captionBox").hidden = true; $("#photoCaption").value = ""; };
$("#photoSend").onclick = async () => {
  if (!pendingPhoto) return;
  await addDoc(collection(db, "photos"), {
    data: pendingPhoto, caption: $("#photoCaption").value.trim(), from: me.uid, createdAt: serverTimestamp()
  });
  $("#photoCancel").click();
  floatHearts(8);
};

/* ================= KENANGAN ================= */
$("#memForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  await addDoc(collection(db, "memories"), {
    title: $("#memTitle").value.trim(),
    date: $("#memDate").value,
    note: $("#memNote").value.trim(),
    from: me.uid,
    createdAt: serverTimestamp()
  });
  e.target.reset();
});

/* ================= PROFIL ================= */
const DEFAULT_AV = "assets/img/avatar.svg";
let newAvatar = null;

function renderProfile() {
  if (!me) return;
  const mine = users[me.uid] || {};
  $("#profName").value = mine.name || "";
  $("#profBio").value = mine.bio || "";
  $("#myAvatar").src = newAvatar || mine.avatar || DEFAULT_AV;

  const otherId = Object.keys(users).find((id) => id !== me.uid);
  const o = otherId ? users[otherId] : null;
  $("#partnerName").textContent = o?.name || "Pasanganmu";
  $("#partnerBio").textContent = o?.bio || "Belum ada bio ♡";
  $("#partnerAvatar").src = o?.avatar || DEFAULT_AV;
}

$("#avatarInput").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  newAvatar = await compressImage(f, 320, 0.8);
  $("#myAvatar").src = newAvatar;
});

$("#profForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = { name: $("#profName").value.trim(), bio: $("#profBio").value.trim() };
  if (newAvatar) data.avatar = newAvatar;
  await setDoc(doc(db, "users", me.uid), data, { merge: true });
  const s = $("#profStart").value;
  if (s) await setDoc(doc(db, "settings", "couple"), { startDate: s }, { merge: true });
  newAvatar = null;
  showModal('<div class="script" style="font-size:2.4rem">Tersimpan ♡</div>');
});

updateCounter();
