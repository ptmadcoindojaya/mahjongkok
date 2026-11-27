# 🀄 MAHJONGKOK — Kafe & Warkop Mahjong Hong Kong

**MAHJONGKOK** adalah game web **Mahjong Hong Kong 4-Pemain** (1 pemain manusia melawan 3 AI bot) dengan estetika *retro cozy pixel-art* bergaya **Balatro × Dave the Diver**, dibalut humor santai khas **warkop / angkringan Indonesia** dan lokalisasi penuh **Bahasa Indonesia kasual**.

Dibangun menggunakan **React**, **TypeScript**, **Tailwind CSS**, **Vite**, serta **Web Audio API** — seluruh 136 kartu Mahjong dan audio musik/suara dibuat secara prosedural (tanpa aset gambar/MP3 eksternal).

---

## ✨ Fitur Utama

### 1. Mesin Aturan Mahjong Hong Kong 136 Kartu Autentik
- **136 Kartu Pixel-Art SVG Kustom** (`shape-rendering="crispEdges"`):
  - **Bola / Tong (1–9)**, **Bambu / Suo (1–9)** (termasuk 1 Bambu *Burung Pipit* klasik), **Huruf / Wan (1–9)**, **4 Angin** (*Timur, Selatan, Barat, Utara*), dan **3 Naga** (*Merah 中, Hijau 發, Putih bingkai kobalt*).
  - Dilengkapi sakelar **Label Angka (`LABEL`)** untuk pemula serta **3 pilihan ukuran kartu (`Normal`, `Besar`, `Jumbo` — default `Besar`)** di `PENGATURAN MEJA` untuk kartu di tangan, kartu `BARU`, dan *meld* terbuka, ditambah kartu buangan & pratinjau *Buangan Terakhir* yang besar dan responsif di layar laptop standar (`1366×768`).
- **Alur Giliran & Aksi Lengkap**:
  - **Ambil (Draw)**, **Buang (Discard)**, **Pung (3 Kembar)**, **Chow (3 Berurutan)** (dengan pemilih kombinasi bila ada lebih dari satu opsi), **Kong (4 Kembar)** (*terbuka*, *tertutup*, maupun *tambah Kong* + kartu pengganti), **Menang Sendiri (Zimo)**, **Menang (Mahjong/Hu)**, dan **Seri (Draw)** saat dinding habis.
  - **Detektor Kartu Tunggu (`Tenpai ★`)**: Menandai kartu yang bisa dibuang untuk masuk kondisi Tenpai sekaligus menampilkan kartu apa saja yang ditunggu.
- **Sistem Skor Faan Hong Kong**:
  - Mendukung aturan **0 Faan (Santai)**, **1 Faan (Kasual)**, atau **3 Faan (Pro HK)**.
  - Menghitung *Ping Hu*, *Dui Dui Hu*, *Hun Yi Se*, *Qing Yi Se*, *Qi Dui (7 Pasang)*, *Set Naga*, *Angin Ronde/Kursi*, *Tiga Naga Kecil/Besar*, *Empat Angin*, hingga *Tiga Belas Yatim (13 Faan Limit)*.
  - Dilengkapi **Balatro Score Tally**: hitungan Faan tampil satu per satu dengan bunyi bernada naik, perkalian poin, konfeti pixel, dan sistem **Pangkat Warkop** (*Jongkok Pemula* → *Penunggu Dingklik* → *Suhu Angkringan* → *Juragan Warkop* → *Dewa Mahjongkok*).

### 2. 3 AI Bot Berkepribadian + Suara Karakter Prosedural
- **Pak Budi** *(Hati-hati & Taktis)* — Suara bariton hangat yang suka membuang kartu aman sambil mengomentari kopi hitam dan kaki kesemutan.
- **Teh Sari** *(Cepat & Agresif)* — Suara ceria bernada tinggi yang gemar menyikat *Pung/Chow* cepat.
- **Bang Jaka** *(Pemburu Faan Tinggi)* — Suara berat penuh gaya yang mengincar *Flush (Satu Jenis)* dan set *Naga*.
- **Balon Obrolan Tunggal & Celetukan *Idle***: Hanya **1 bot** yang berbicara pada satu waktu dengan *auto-dismiss* halus (~4 detik) dan posisi aman agar tidak terpotong layar atau menutupi kartu. Bot bereaksi di momen penting (*Pung/Chow/Kong/Tenpai/Menang*) serta melontarkan celetukan *idle* kocak khas warkop (dengan *cooldown* alami) bila pemain berpikir agak lama.
- **Suara Karakter Prosedural (Web Audio API)**: Setiap balon obrolan bot diiringi efek suara unik tanpa file audio eksternal (gumaman *wah-wah*, tawa iseng, *shock*, atau bunyi *boing* penggoda) dengan warna suara berbeda per karakter dan mematuhi pengaturan mute/volume **SFX**.

### 3. 🎓 Tutorial Interaktif 5-Langkah (*Akademi Warkop*)
- Dapat diakses langsung dari Layar Judul lewat tombol **`🎓 TUTORIAL INTERAKTIF`**.
- Dipandu oleh **Pak Budi** dengan sorotan (*spotlight*) pada kartu/tombol target:
  1. Mengenal Kartu & Tujuan 4 Set + 1 Pasang
  2. Cara **Chow (3 Berurutan)** dari pemain sebelah kiri
  3. Cara **Pung (3 Kembar)** & bonus Faan Naga Merah
  4. Membaca indikator **Kartu Tunggu (`Tenpai ★`)**
  5. Mengunci **Menang (Mahjong / Hu!)** + lencana kelulusan **Lulus Akademi Warkop**!
- Dilengkapi tombol **`Lewati Tutorial`** kapan saja dan **Panduan & Daftar Faan** bergambar.

### 4. Visual "Juice" Ala *Balatro*, Pengaturan Visual, & Audio Prosedural (Web Audio API)
- **Fisika Kartu**: Ayunan *idle* lembut pada kartu di tangan + efek angkat, skala pegas, dan kemiringan 3D mengikuti posisi kursor saat *hover*.
- **Pengaturan Visual (`PENGATURAN MEJA`)**: Pilihan ukuran kartu (**`Normal` / `Besar` / `Jumbo`**), sakelar **Efek Layar CRT** (garis *scanline* tipis & vinyet hangat yang tetap tajam dibaca), **Label Angka**, **Bantuan Tenpai `★`**, **Sortir Otomatis**, serta **Kecepatan AI Bot** (*Santai / Normal / Cepat*).
- **Musik Latar Lo-Fi Bossa-Nova Prosedural**: Berjalan 100% *offline* via Web Audio API dan otomatis meningkat intensitasnya saat ada pemain masuk **Tenpai**.
- **Kontrol Audio Terpisah**: Volume dan sakelar terpisah untuk **Musik Latar (BGM)** dan **Efek Suara (SFX + Suara Karakter)** di `PENGATURAN MEJA`, plus tombol bisukan cepat di HUD atas.

---

## 🚀 Cara Menjalankan Secara Lokal

Pastikan **Node.js (v18+ / LTS)** sudah terpasang di komputermu.

```powershell
# 1. Instal dependensi
npm install

# 2. Jalankan server pengembangan (Vite)
npm run dev
```

Buka URL lokal yang tampil di terminal (biasanya `http://localhost:5173`) melalui browser.

### Perintah Lainnya
```powershell
# Menjalankan unit test mesin Mahjong (Vitest)
npm test

# Memeriksa TypeScript & membangun bundel produksi
npm run build

# Pratinjau hasil build produksi
npm run preview
```

---

## 📝 Ringkasan Pembaruan Terbaru
- **Pilihan Ukuran Kartu (`Normal`, `Besar`, `Jumbo`)**: Atur ukuran kartu di tangan, kartu `BARU`, dan *meld* terbuka melalui **`PENGATURAN MEJA`** (default **`Besar`**) dengan tata letak responsif yang tetap rapi di layar laptop standar (`1366×768`).
- **Kartu Lebih Besar & Mudah Dibaca**: Ukuran kartu di tangan pemain, kartu baru (`BARU`), *meld* terbuka, area buangan, dan pratinjau *Buangan Terakhir* diperbesar agar simbol dan angka super jelas.
- **Celetukan Idle & Suara Karakter Prosedural**: Bot dapat menyapa iseng saat pemain lama berpikir (dengan *cooldown* alami), disertai efek suara gumaman/tawa/celetukan unik tiap karakter berbasis Web Audio API.
- **Balon Obrolan Tunggal & Meja Bersih**: Hanya 1 pembicara aktif dengan *fade-out* otomatis dan tata letak meja hijau *felt* yang lapang.
- **Tutorial Interaktif 5-Langkah, Efek CRT, & Musik Lo-Fi Prosedural**: Mode latihan *Akademi Warkop*, *Balatro score tally*, *screen-shake*, partikel pixel, BGM dinamis saat Tenpai, dan navigasi aman ke Menu Utama.
