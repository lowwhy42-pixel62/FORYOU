// ==========================================================
//  ISI DENGAN DATA FIREBASE KAMU
//  Firebase Console → Project settings → Your apps → Web app → firebaseConfig
// ==========================================================
export const firebaseConfig = {
  apiKey: "ISI_API_KEY",
  authDomain: "ISI_PROJECT_ID.firebaseapp.com",
  projectId: "ISI_PROJECT_ID",
  storageBucket: "ISI_PROJECT_ID.appspot.com",
  messagingSenderId: "ISI_SENDER_ID",
  appId: "ISI_APP_ID"
};

// Tanggal jadian default (format YYYY-MM-DD). Bisa diubah juga dari halaman Profil.
export const DEFAULT_START_DATE = "2026-08-14";

// Kalimat acak untuk tombol "Kejutan Spesial"
export const SURPRISES = [
  "Kamu adalah alasan aku tersenyum hari ini. ♡",
  "Terima kasih sudah sabar menghadapi aku. Aku sayang kamu. ♡",
  "Apa pun harinya, rumahku tetap kamu. ♡",
  "Hari ini kamu hebat. Aku bangga sama kamu. ♡",
  "Peluk jauh dariku untukmu, sekarang juga. ♡",
  "Kalau capek, ingat: ada aku yang selalu di sisimu. ♡"
];
