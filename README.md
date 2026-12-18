# For You ♡ — Website untuk Berdua

Website romantis untuk 2 orang: saling kirim pesan, foto, dan kenangan secara realtime.
Database: **Firebase** (Authentication + Firestore). Foto latar dipanggil dari **CSS** (`assets/img/hero.jpg`).

## Struktur
```
foryou/
├─ index.html
├─ css/style.css            ← memanggil foto: url("../assets/img/hero.jpg")
├─ js/app.js                ← logika (login, chat, galeri, kenangan, profil)
├─ js/firebase-config.js    ← ISI KONFIGURASI FIREBASE DI SINI
├─ assets/img/hero.jpg      ← TARUH FOTO KALIAN (nama harus hero.jpg)
├─ assets/audio/song.mp3    ← TARUH LAGU (opsional)
└─ firestore.rules          ← aturan keamanan database
```

## Langkah Setup
1. Buka https://console.firebase.google.com → **Add project**.
2. **Build → Authentication → Get started → Email/Password → Enable.**
   Lalu tab **Users → Add user**: buat **2 akun** (email + sandi untuk kamu dan pasanganmu).
3. **Build → Firestore Database → Create database** (mode production).
   Tab **Rules** → tempel isi `firestore.rules` → **ganti 2 email** dengan email kalian → Publish.
4. **Project settings (ikon ⚙) → Your apps → ikon Web `</>`** → daftarkan app → salin `firebaseConfig`
   ke file `js/firebase-config.js`.
5. Taruh foto utama di `assets/img/hero.jpg` dan lagu di `assets/audio/song.mp3`.
6. Ubah `DEFAULT_START_DATE` di `js/firebase-config.js` (atau ubah dari halaman Profil).

## Menjalankan
Karena memakai ES Module, buka lewat server (jangan klik dua kali file HTML):
- **VS Code**: ekstensi *Live Server* → klik kanan `index.html` → Open with Live Server, atau
- `python -m http.server 8000` lalu buka http://localhost:8000

## Online (agar bisa dibuka berdua dari HP masing-masing)
```
npm i -g firebase-tools
firebase login
firebase init hosting     # public directory: .   | single-page app: No
firebase deploy
```
Atau unggah folder ini ke Netlify / Vercel / GitHub Pages.
Pastikan domain hosting ada di **Authentication → Settings → Authorized domains**.

## Catatan teknis
- Foto dikompres otomatis di browser (maks ±900–1100 px) lalu disimpan sebagai teks base64
  di Firestore, jadi **tidak perlu Firebase Storage** (yang sekarang butuh paket berbayar).
  Batas Firestore 1 MB/dokumen sudah aman dengan kompresi ini.
- Hanya 2 email di `firestore.rules` yang bisa membaca/menulis data.
- Tiap orang hanya bisa menghapus pesan/foto/kenangan miliknya sendiri.
- Perlu membuat index? Tidak. Semua query hanya memakai satu `orderBy`.
