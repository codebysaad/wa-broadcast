<div align="center">

# 🚀 WhatsApp Smart Broadcaster
### Aplikasi Broadcast WhatsApp Modern dengan Lampiran Media & Proteksi Anti-Bot

Dikembangkan oleh **[Kudus Dev](https://github.com/codebysaad)**

[![GitHub](https://img.shields.io/badge/Developer-Kudus%20Dev-10b981?style=for-the-badge&logo=github&logoColor=white)](https://github.com/codebysaad)
[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Engine](https://img.shields.io/badge/Engine-Baileys%20Multi--Device-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://github.com/WhiskeySockets/Baileys)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

---

</div>

## 📌 Tentang Proyek

**WhatsApp Smart Broadcaster** adalah aplikasi *stand-alone web application* yang dirancang untuk kebutuhan pengiriman pesan massal WhatsApp secara cerdas, andal, dan aman. Dilengkapi dengan dukungan **lampiran media (Foto, Dokumen PDF, Spreadsheet, Word, dll)** serta sistem **Proteksi Anti-Banned Cerdas (*Humanized Randomized Delay & Typing Simulation*)** untuk meminimalkan risiko terdeteksi robot oleh server WhatsApp.

Source code ini dikembangkan dan dikelola secara resmi oleh **Kudus Dev** ([github.com/codebysaad](https://github.com/codebysaad)).

---

## ✨ Fitur Unggulan

- ⚡ **Multi-Device WebSocket Engine (`@whiskeysockets/baileys`)**:
  - Koneksi langsung ke WhatsApp Web via socket tanpa perlu browser Google Chrome/Puppeteer yang memakan RAM tinggi.
  - Sesi login tersimpan secara persisten di folder `sessions/` lokal (tidak perlu scan QR ulang setiap kali membuka aplikasi).
- 🛡️ **Sistem Proteksi Anti-Bot & Anti-Banned**:
  - **Jeda Waktu Acak (*Random Delay*)**: Mengacak waktu jeda pengiriman (misal: 7 s/d 15 detik) antar pesan secara otomatis.
  - **Simulasi Mengetik (*Typing Presence*)**: Menampilkan status *"sedang mengetik..."* di HP penerima sebelum pesan dikirimkan.
  - **Istirahat Berkala (*Batch Resting Pause*)**: Memberikan jeda ekstra panjang otomatis setelah pengiriman sejumlah pesan (misal: istirahat 60 detik setiap 20 pesan).
  - **Spintax Pesan Acak**: Format variasi kalimat dinamis seperti `{Halo|Hai|Selamat pagi} {nama}, apa kabar?`.
  - **Variabel Dinamis**: Otomatis menyisipkan `{nama}`, `{nomor}`, `{var1}`, `{var2}` sesuai kolom penerima.
- 📎 **Dukungan Lampiran Media Penuh**:
  - Foto/Gambar: Format JPG, PNG, WEBP dengan teks *caption*.
  - Dokumen: Format PDF, Excel (.xlsx), Word (.docx), Zip, dll.
  - Fitur *Drag-and-Drop* dengan *live preview* dan informasi ukuran file.
- 👥 **Manajemen Kontak & Importer Cerdas**:
  - Import file spreadsheet **Excel (`.xlsx`, `.xls`)** dan **CSV**.
  - Input manual cepat (format: `08123456789, Nama Penerima`).
  - **Smart Formatter**: Otomatis menormalisasi nomor Indonesia (`08xx` atau `+628xx`) ke format standar internasional `628xx@s.whatsapp.net`.
  - Otomatis memfilter dan menghapus nomor duplikat serta nomor yang tidak valid.
- 📊 **Real-Time Live Dashboard & Monitoring**:
  - Live QR Code scanner via WebSocket (Socket.IO).
  - Tombol kontrol interaktif: **Mulai (Start)**, **Jeda (Pause)**, **Lanjutkan (Resume)**, dan **Hentikan (Stop)**.
  - Indikator *Progress Bar*, statistik *Sent / Failed / Pending*, dan *countdown timer* jeda anti-banned.
  - Riwayat kampanye broadcast lengkap yang dapat diunduh dalam format **CSV**.
- 📑 **Koleksi Template Pesan**:
  - Simpan dan kelola draf pesan promosi rutin atau pengumuman penting agar mudah digunakan kembali.

---

## 🛠️ Persyaratan Sistem

- **Node.js**: Versi 18.x atau lebih baru (Disarankan v20+)
- **NPM**: Versi 9.x atau lebih baru
- **Sistem Operasi**: Windows, macOS, atau Linux
- **Koneksi Internet**: Stabil di PC dan ponsel WhatsApp

---

## 🚀 Panduan Instalasi & Menjalankan Aplikasi

### 1. Clone Repositori
```bash
git clone https://github.com/codebysaad/whatsapp-broadcast.git
cd whatsapp-broadcast
```

### 2. Install Dependensi
```bash
npm install
```

### 3. Menjalankan Aplikasi

#### Cara 1: Menggunakan File Batch (1-Klik untuk Pengguna Windows)
Cukup klik ganda (*double-click*) pada file:
```
start.bat
```

#### Cara 2: Melalui Terminal / Command Prompt
```bash
npm start
```
Buka browser favorit Anda dan akses:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 📖 Panduan Penggunaan Lengkap

### Langkah 1: Menghubungkan Akun WhatsApp
1. Buka dashboard aplikasi di browser (`http://localhost:3000`).
2. Masuk ke menu **Perangkat WA** di sidebar sebelah kiri.
3. Buka aplikasi WhatsApp di ponsel Anda.
4. Buka menu **Titik Tiga (Android)** atau **Pengaturan (iPhone)** > pilih **Perangkat Tertaut (Linked Devices)**.
5. Ketuk tombol **Tautkan Perangkat** dan arahkan kamera ponsel ke Kode QR di layar monitor.
6. Tunggu beberapa saat hingga status berubah menjadi **Aktif / Terhubung**.

---

### Langkah 2: Mengimpor & Menyiapkan Kontak
1. Masuk ke menu **Kontak & File**.
2. Pilih metode input yang diinginkan:
   - **Upload Excel / CSV**: Seret file `.xlsx` atau `.csv`. Anda dapat mengunduh contoh format file melalui tombol yang tersedia. Kolom yang didukung meliputi `nama`, `phone / nomor`, `kota`, dll.
   - **Input Manual**: Masukkan satu baris per kontak, contoh:
     ```text
     081234567890, Budi Santoso
     089876543210, Siti Aminah
     +6281311223344, Hendra Kurniawan
     ```
3. Klik **Proses Nomor** dan periksa rekapitulasi kontak (Valid, Duplikat, Tidak Valid).
4. Klik tombol **Gunakan di Broadcast** untuk membawa data kontak ke halaman penyusun pesan.

---

### Langkah 3: Menyusun Pesan & Menambahkan Lampiran
1. Masuk ke menu **Kirim Broadcast**.
2. Masukkan nama kampanye (contoh: *Promo Akhir Bulan*).
3. Tulis pesan Anda. Anda dapat menggunakan tombol chip untuk menyisipkan variabel:
   - `{nama}` : Mengganti nama penerima secara otomatis.
   - `{nomor}` : Mengganti nomor HP penerima.
   - `{Halo|Hai|Selamat pagi}` : **Spintax** untuk mengacak variasi sapaan agar setiap pesan berbeda.
4. **Lampiran Media (Opsional)**:
   - Seret atau klik area lampiran media untuk mengunggah **Foto (JPG/PNG)** atau **Dokumen PDF/Word/Excel**.
   - Pratinjau file dan ukuran akan tampil secara langsung.

---

### Langkah 4: Memulai & Memantau Pengiriman
1. Klik tombol **Mulai Kirim Broadcast**.
2. Pada panel **Monitor Real-Time** di sebelah kanan:
   - Pantau progress pengiriman, persentase, serta jumlah pesan yang Berhasil dan Gagal.
   - Lihat hitungan mundur (*countdown timer*) jeda acak anti-banned.
   - Pantau log aktivitas live per kontak.
3. Anda dapat menggunakan tombol **Jeda (Pause)**, **Lanjutkan (Resume)**, atau **Hentikan (Stop)** kapan saja selama proses berlangsung.

---

### Langkah 5: Mengunduh Laporan
1. Masuk ke menu **Riwayat & Laporan**.
2. Klik ikon **Download (CSV)** pada baris kampanye untuk mengunduh rekap status pengiriman setiap nomor.

---

## 🛡️ Panduan & Tips Agar Akun Aman dari Banned (*Best Practices*)

Untuk menjaga kesehatan nomor WhatsApp Anda:

1. **Gunakan Konsep Akun Hangat (*Account Warm-up*)**:
   - Jangan langsung mengirim ratusan pesan pada nomor baru atau nomor yang jarang dipakai.
   - Awali dengan **20–30 pesan per hari** pada minggu pertama, lalu naikkan bertahap.
2. **Atur Jeda Waktu yang Wajar**:
   - Buka menu **Proteksi Anti-Bot** di aplikasi.
   - Atur **Jeda Minimal: 8 detik** dan **Jeda Maksimal: 18 detik**.
   - Aktifkan **Simulasi Mengetik: 3 detik**.
   - Aktifkan **Istirahat Berkala: setiap 15–20 pesan istirahat 60 detik**.
3. **Manfaatkan Spintax**:
   - Selalu gunakan spintax pada pesan promosi agar isi pesan yang dikirim tidak 100% identik di mata algoritma WhatsApp.
4. **Sertakan Kalimat Opt-Out**:
   - Tambahkan kalimat seperti *"Balas STOP jika Anda tidak ingin menerima pesan ini lagi."* di bagian bawah pesan untuk mencegah penerima menekan tombol *Laporkan Spam*.

---

## 📁 Struktur Direktori Proyek

```
whatsapp-broadcast/
├── data/                        # Penyimpanan data lokal (settings, templates, history)
│   ├── settings.json
│   ├── templates.json
│   └── campaigns.json
├── sessions/                    # Sesi otentikasi WhatsApp Baileys (Multi-Device)
├── src/
│   ├── app.js                   # Server utama Express & Socket.IO
│   ├── whatsapp/
│   │   ├── client.js            # Inisialisasi & event listener Baileys client
│   │   └── broadcaster.js       # Engine antrian broadcast, delay, & media sender
│   ├── routes/
│   │   ├── authRoutes.js        # API QR code & koneksi
│   │   ├── contactsRoutes.js    # API parsing kontak Excel/CSV & manual
│   │   ├── broadcastRoutes.js   # API eksekusi & riwayat broadcast
│   │   └── templateRoutes.js    # API CRUD template & pengaturan
│   ├── services/
│   │   ├── storageService.js    # Layanan persistensi data JSON
│   │   └── numberFormatter.js   # Pembersih nomor, spintax, & variabel interpolator
│   └── public/                  # Frontend Single-Page Application
│       ├── index.html           # Layout dashboard modern
│       ├── css/
│       │   └── style.css        # Styling glassmorphism & dark mode
│       └── js/
│           ├── socket.js        # Handler WebSocket real-time
│           └── app.js           # Logika interaksi antarmuka UI
├── package.json
├── start.bat                    # Skrip 1-klik untuk menjalankan di Windows
└── README.md
```

---

## 👨‍💻 Developer & Hak Cipta

Source code ini dikembangkan dengan dedikasi oleh:

**Kudus Dev**  
- **GitHub**: [https://github.com/codebysaad](https://github.com/codebysaad)  
- **Repository**: [https://github.com/codebysaad/whatsapp-broadcast](https://github.com/codebysaad)  

Jika Anda memiliki pertanyaan, saran perbaikan, atau ingin berkolaborasi, silakan kunjungi profil GitHub di atas.

---

<div align="center">
  <sub>Dibuat dengan ❤️ oleh <b>Kudus Dev</b> (@codebysaad)</sub>
</div>
