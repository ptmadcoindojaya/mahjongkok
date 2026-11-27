# 🀄 MAHJONGKOK — Kafe & Warkop Mahjong Hong Kong

Game web **Mahjong Hong Kong 4-Pemain** (1 pemain manusia vs 3 AI bot) bergaya retro pixel-art (*Balatro* × *Dave the Diver*) dengan lokalisasi penuh **Bahasa Indonesia kasual**, dibangun menggunakan **React**, **TypeScript**, **Tailwind CSS**, dan **Vite**.

---

## ✨ Fitur Utama

- **Aturan Mahjong Hong Kong 136 Kartu**:
  - 34 jenis kartu unik × 4 keping (**Bola 1–9**, **Bambu 1–9**, **Huruf Wan 1–9**, **4 Angin**, dan **3 Naga**), seluruhnya digambar menggunakan komponen **SVG pixel-art kustom** (`shape-rendering="crispEdges"`).
  - Giliran berlawanan arah jarum jam, rotasi **Bandar (Dealer)** & **Angin Ronde**, panggilan **Pung (3 Kembar)**, **Chow (3 Berurutan)** (dengan pemilih kombinasi multi-Chow), **Kong (4 Kembar)** (terbuka, tertutup, & tambah Kong + kartu pengganti), **Menang Sendiri (Zimo)**, **Menang (Mahjong/Hu)**, serta **Seri (Draw)** bila dinding habis.
  - Perhitungan **Faan Hong Kong** lengkap (*Ping Hu*, *Dui Dui Hu*, *Hun Yi Se*, *Qing Yi Se*, *Qi Dui / 7 Pasang*, *Set Naga*, *Angin Ronde/Kursi*, *Tiga Naga Kecil/Besar*, *Empat Angin*, hingga *Tiga Belas Yatim / 13 Faan Limit*) dengan pilihan batas **Minimal 0 / 1 / 3 Faan**.
  - Bantuan **Kartu Tunggu (`Tenpai ★`)** real-time saat memilih atau mengarahkan kursor ke kartu yang ingin dibuang.
- **3 AI Bot dengan Karakter & Celotehan Warkop**:
  - **Pak Budi** (*Hati-hati & Taktis*), **Teh Sari** (*Cepat & Agresif*), dan **Bang Jaka** (*Pemburu Faan Tinggi*), lengkap dengan balon obrolan satu-pembicara (*auto-dismiss*) di momen penting serta sistem **Pangkat Warkop** (*Jongkok Pemula* → *Dewa Mahjongkok*).
- **🎓 Tutorial Interaktif 5-Langkah (Akademi Warkop)**:
  - Latihan langsung dipandu **Pak Budi** dengan sorotan (*spotlight*) pada kartu & tombol target:
    1. Mengenal Kartu & Tujuan **4 Set + 1 Pasang**
    2. Cara **Chow (3 Berurutan)** dari pemain kiri
    3. Cara **Pung (3 Kembar)** dari lawan mana saja
    4. Membaca **Kartu Tunggu (`Tenpai ★`)**
    5. Teriak **Menang (Mahjong/Hu!)** + lencana kelulusan **Lulus Akademi Warkop**
- **Audio Lo-Fi Prosedural & Efek Retro CRT**:
  - Musik latar **lo-fi jazz / bossa-nova chiptune** murni via **Web Audio API** (100% *offline*, tanpa file MP3) yang otomatis lebih intens saat ada pemain masuk **Tenpai**.
  - Efek suara klak kartu kayu, teriakan kombo, dan *Balatro-style score tally* dengan nada menanjak.
  - Pengaturan terpisah untuk volume/sakelar **Musik Latar (BGM)**, **Efek Suara (SFX)**, serta opsi **Efek Layar CRT** (*scanline* & vinyet hangat) di `PENGATURAN MEJA`.

---

## 🎮 Kontrol & Cara Bermain Singkat

1. **Tujuan**: Susun **4 Set** (3 kembar / 3 berurutan) + **1 Pasang (Mata)** dari 14 kartu.
2. **Buang Kartu (Discard)**: Klik kartu sekali untuk memilih & melihat pratinjau `Tenpai ★`, lalu klik lagi (**klik ganda**) atau tekan tombol **Buang (Discard)**.
3. **Klaim Buangan Lawan**: Saat tombol aksi muncul, pilih **Menang (Mahjong/Hu)**, **Kong (4 Kembar)**, **Pung (3 Kembar)**, **Chow (3 Berurutan)** (khusus dari pemain sebelah kiri), atau **Lewati (Skip)**.
4. **Toolbar Cepat**: Aktifkan/matikan **Label Angka**, **Sortir** kartu, buka **Panduan & Daftar Faan**, lihat **Catatan Permainan (Log)**, bisukan audio, atau buka **Pengaturan Meja** (termasuk **Efek Layar CRT** & **Keluar ke Menu Utama**).

---

## 🚀 Menjalankan Secara Lokal

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server pengembangan Vite
npm run dev

# 3. Jalankan pengujian unit (Vitest)
npm test

# 4. Bangun bundel produksi
npm run build
```

---

## 🛠️ Ringkasan Progres Pengembangan

- [x] Mesin aturan Mahjong Hong Kong 136 kartu, detektor *Tenpai*, & kalkulator Faan + unit test Vitest (`7/7` lulus)
- [x] 136 kartu pixel-art SVG kustom + potret pixel-art pemain & 3 AI bot
- [x] Antarmuka meja kafe retro berbahasa Indonesia, Panduan/Cheat-Sheet, Catatan Permainan, & navigasi Menu Utama dengan konfirmasi
- [x] Mode **Tutorial Interaktif 5-Langkah** dipandu Pak Budi + lencana *Lulus Akademi Warkop*
- [x] Efek *juice* ala *Balatro* (CRT opsional, animasi kartu 3D, partikel/getar kombo, & *animated score tally*), Pangkat Warkop, serta musik lo-fi prosedural Web Audio API
- [x] Penyempurnaan balon obrolan satu-pembicara (*auto-dismiss*) & kebersihan tepi meja felt
