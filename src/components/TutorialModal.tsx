import React, { useState } from 'react';
import { X, BookOpen, Grid3X3, Trophy } from 'lucide-react';
import { getTileNameId } from '../engine/tiles';
import { TileKind } from '../engine/types';
import { TileSvg } from './TileSvg';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  showLabels: boolean;
}

const DOTS_KINDS: TileKind[] = ['dots_1', 'dots_2', 'dots_3', 'dots_4', 'dots_5', 'dots_6', 'dots_7', 'dots_8', 'dots_9'];
const BAMBOO_KINDS: TileKind[] = ['bamboo_1', 'bamboo_2', 'bamboo_3', 'bamboo_4', 'bamboo_5', 'bamboo_6', 'bamboo_7', 'bamboo_8', 'bamboo_9'];
const CHAR_KINDS: TileKind[] = ['char_1', 'char_2', 'char_3', 'char_4', 'char_5', 'char_6', 'char_7', 'char_8', 'char_9'];
const WIND_KINDS: TileKind[] = ['wind_east', 'wind_south', 'wind_west', 'wind_north'];
const DRAGON_KINDS: TileKind[] = ['dragon_red', 'dragon_green', 'dragon_white'];

interface FaanGuideRow {
  name: string;
  en: string;
  faan: string;
  desc: string;
  example: TileKind[];
}

const FAAN_GUIDE: FaanGuideRow[] = [
  {
    name: 'Ambil Sendiri',
    en: 'Zimo / Self-Draw',
    faan: '+1 Faan',
    desc: 'Menang langsung dari kartu yang kamu ambil sendiri dari dinding.',
    example: ['dots_5', 'dots_5', 'dots_5'],
  },
  {
    name: 'Tangan Tertutup',
    en: 'Men Qing',
    faan: '+1 Faan',
    desc: 'Menang tanpa pernah membuka Pung, Chow, atau Kong dari buangan lawan.',
    example: ['bamboo_2', 'bamboo_3', 'bamboo_4'],
  },
  {
    name: 'Semua Urutan',
    en: 'Ping Hu / All Chows',
    faan: '+1 Faan',
    desc: 'Keempat set berupa Chow (berurutan) + 1 pasang kartu angka.',
    example: ['dots_1', 'dots_2', 'dots_3', 'char_4', 'char_5', 'char_6'],
  },
  {
    name: 'Set Naga / Angin',
    en: 'Dragon / Seat / Round Wind',
    faan: '+1 Faan',
    desc: 'Pung atau Kong kartu Naga (Merah/Hijau/Putih) atau Angin Kursi/Ronde.',
    example: ['dragon_red', 'dragon_red', 'dragon_red', 'wind_east', 'wind_east', 'wind_east'],
  },
  {
    name: 'Semua Kembar',
    en: 'Dui Dui Hu / All Pungs',
    faan: '+3 Faan',
    desc: 'Keempat set berupa Pung atau Kong (semua kartu kembar tiga/empat).',
    example: ['dots_2', 'dots_2', 'dots_2', 'bamboo_8', 'bamboo_8', 'bamboo_8'],
  },
  {
    name: 'Setengah Satu Jenis',
    en: 'Hun Yi Se / Half Flush',
    faan: '+3 Faan',
    desc: 'Hanya 1 jenis kartu angka (misal Bambu saja) dicampur Angin/Naga.',
    example: ['bamboo_1', 'bamboo_2', 'bamboo_3', 'dragon_green', 'dragon_green', 'dragon_green'],
  },
  {
    name: 'Tujuh Pasang',
    en: 'Qi Dui / Seven Pairs',
    faan: '+4 Faan',
    desc: 'Tangan khusus: 7 pasang kartu kembar di tangan tertutup.',
    example: ['dots_3', 'dots_3', 'char_7', 'char_7', 'wind_north', 'wind_north'],
  },
  {
    name: 'Satu Jenis Penuh',
    en: 'Qing Yi Se / Full Flush',
    faan: '+7 Faan',
    desc: 'Semua 14 kartu berasal dari 1 jenis angka saja tanpa Angin/Naga!',
    example: ['char_1', 'char_2', 'char_3', 'char_5', 'char_5', 'char_5'],
  },
  {
    name: 'Tiga Naga Besar',
    en: 'Da San Yuan / Big 3 Dragons',
    faan: '+8 Faan (Limit)',
    desc: 'Pung/Kong dari ketiga Naga: Merah, Hijau, dan Putih sekaligus!',
    example: ['dragon_red', 'dragon_red', 'dragon_green', 'dragon_green', 'dragon_white', 'dragon_white'],
  },
  {
    name: 'Tiga Belas Yatim',
    en: 'Shi San Yao / 13 Orphans',
    faan: '+13 Faan (Max)',
    desc: 'Kartu 1 & 9 dari semua jenis + semua Angin + semua Naga + 1 pasang.',
    example: ['dots_1', 'dots_9', 'bamboo_1', 'char_9', 'wind_east', 'dragon_red'],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose, showLabels }) => {
  const [tab, setTab] = useState<'rules' | 'tiles' | 'faan'>('rules');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="pixel-panel w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#2b180e] text-cafe-ivory overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-cafe-woodMid border-b-4 border-cafe-ink">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-cafe-gold shrink-0" />
            <div>
              <h2 className="font-pixel text-xs sm:text-sm text-cafe-gold tracking-wide">
                PANDUAN KAFE MAHJONGKOK
              </h2>
              <p className="font-vt text-lg text-cafe-ivory/80 leading-none mt-0.5">
                Contekan santai Mahjong Hong Kong buat pemula & jagoan!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-cafe-crimson text-cafe-ivory p-1.5"
            aria-label="Tutup Panduan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 px-4 pt-3 pb-2 bg-[#21120a] border-b-2 border-cafe-ink">
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`pixel-btn px-3 py-1.5 text-[11px] sm:text-xs flex items-center gap-1.5 ${
              tab === 'rules'
                ? 'bg-cafe-gold text-cafe-ink font-bold'
                : 'bg-cafe-woodMid text-cafe-ivory/80'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Cara Main
          </button>
          <button
            type="button"
            onClick={() => setTab('tiles')}
            className={`pixel-btn px-3 py-1.5 text-[11px] sm:text-xs flex items-center gap-1.5 ${
              tab === 'tiles'
                ? 'bg-cafe-gold text-cafe-ink font-bold'
                : 'bg-cafe-woodMid text-cafe-ivory/80'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            136 Kartu
          </button>
          <button
            type="button"
            onClick={() => setTab('faan')}
            className={`pixel-btn px-3 py-1.5 text-[11px] sm:text-xs flex items-center gap-1.5 ${
              tab === 'faan'
                ? 'bg-cafe-gold text-cafe-ink font-bold'
                : 'bg-cafe-woodMid text-cafe-ivory/80'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Daftar Faan & Poin
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto pixel-scroll p-4 sm:p-5 space-y-4">
          {tab === 'rules' && (
            <div className="space-y-4 font-vt text-xl leading-snug">
              <div className="pixel-panel-ivory p-4">
                <h3 className="font-pixel text-xs text-cafe-crimson mb-2">
                  🎯 TUJUAN PERMAINAN (4 SET + 1 PASANG)
                </h3>
                <p className="text-cafe-ink/90">
                  Setiap pemain memegang <strong>13 kartu</strong>. Di giliranmu, kamu akan{' '}
                  <strong>Ambil (Draw)</strong> 1 kartu jadi 14 kartu, lalu{' '}
                  <strong>Buang (Discard)</strong> 1 kartu yang tidak terpakai. Orang pertama yang
                  berhasil menyusun <strong>4 Set</strong> (tiga kembar / tiga berurutan) ditambah{' '}
                  <strong>1 Pasang (Mata)</strong> langsung teriak{' '}
                  <span className="bg-cafe-gold px-1.5 font-bold">Menang (Mahjong/Hu)</span>!
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 bg-[#efe3c2] p-2.5 border-2 border-cafe-ink">
                  <div className="flex items-center gap-0.5">
                    {(['dots_2', 'dots_3', 'dots_4'] as TileKind[]).map((k, i) => (
                      <div key={i} className="w-8 h-11"><TileSvg kind={k} showLabel={showLabels} /></div>
                    ))}
                  </div>
                  <span className="font-pixel text-[10px] text-cafe-ink">+</span>
                  <div className="flex items-center gap-0.5">
                    {(['bamboo_7', 'bamboo_7', 'bamboo_7'] as TileKind[]).map((k, i) => (
                      <div key={i} className="w-8 h-11"><TileSvg kind={k} showLabel={showLabels} /></div>
                    ))}
                  </div>
                  <span className="font-pixel text-[10px] text-cafe-ink">+</span>
                  <div className="flex items-center gap-0.5">
                    {(['char_5', 'char_6', 'char_7'] as TileKind[]).map((k, i) => (
                      <div key={i} className="w-8 h-11"><TileSvg kind={k} showLabel={showLabels} /></div>
                    ))}
                  </div>
                  <span className="font-pixel text-[10px] text-cafe-ink">+</span>
                  <div className="flex items-center gap-0.5">
                    {(['dragon_red', 'dragon_red', 'dragon_red'] as TileKind[]).map((k, i) => (
                      <div key={i} className="w-8 h-11"><TileSvg kind={k} showLabel={showLabels} /></div>
                    ))}
                  </div>
                  <span className="font-pixel text-[10px] text-cafe-ink">+</span>
                  <div className="flex items-center gap-0.5">
                    {(['dots_9', 'dots_9'] as TileKind[]).map((k, i) => (
                      <div key={i} className="w-8 h-11"><TileSvg kind={k} showLabel={showLabels} /></div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-cafe-feltDark border-2 border-cafe-ink p-3">
                  <div className="font-pixel text-[10px] text-cafe-gold mb-1">
                    PUNG (3 KEMBAR)
                  </div>
                  <p className="text-cafe-ivory/90">
                    Ambil kartu buangan <strong>lawan mana saja</strong> kalau kamu sudah punya 2
                    kartu kembarnya di tangan. Set langsung terbuka di meja!
                  </p>
                </div>
                <div className="bg-cafe-feltDark border-2 border-cafe-ink p-3">
                  <div className="font-pixel text-[10px] text-sky-300 mb-1">
                    CHOW (3 BERURUTAN)
                  </div>
                  <p className="text-cafe-ivory/90">
                    Bentuk urutan 3 angka sejenis (misal 4-5-6 Bola).{' '}
                    <strong>Hanya boleh diambil dari pemain sebelah kiri (Bang Jaka)</strong> tepat
                    sebelum giliranmu!
                  </p>
                </div>
                <div className="bg-cafe-feltDark border-2 border-cafe-ink p-3">
                  <div className="font-pixel text-[10px] text-rose-300 mb-1">
                    KONG (4 KEMBAR)
                  </div>
                  <p className="text-cafe-ivory/90">
                    Gabungkan 4 kartu kembar! Bisa dari buangan lawan atau dari tangan sendiri.
                    Setelah Kong, kamu otomatis <strong>Ambil (Draw)</strong> 1 kartu bonus dari
                    ujung dinding.
                  </p>
                </div>
                <div className="bg-cafe-feltDark border-2 border-cafe-ink p-3">
                  <div className="font-pixel text-[10px] text-emerald-300 mb-1">
                    KARTU TUNGGU (TENPAI) & LEWATI (SKIP)
                  </div>
                  <p className="text-cafe-ivory/90">
                    Bintang <span className="text-cafe-gold font-bold">★</span> di kartu berarti
                    kalau dibuang kamu tinggal tunggu 1 kartu lagi buat menang! Kalau tidak mau
                    ambil buangan lawan, klik <strong>Lewati (Skip)</strong>.
                  </p>
                </div>
              </div>

              <div className="bg-[#1f120b] border-2 border-cafe-gold/60 p-3 text-cafe-gold/95">
                <span className="font-pixel text-[10px]">💡 TIPS KONTROL:</span> Klik sekali untuk
                memilih kartu (lihat info & kartu tunggu), lalu klik lagi atau{' '}
                <strong>klik ganda (double-click)</strong> untuk langsung{' '}
                <strong>Buang (Discard)</strong>!
              </div>
            </div>
          )}

          {tab === 'tiles' && (
            <div className="space-y-4">
              <p className="font-vt text-xl text-cafe-ivory/90">
                Total ada <strong>136 kartu</strong> di Mahjong Hong Kong: 34 jenis kartu unik ×
                masing-masing <strong>4 keping</strong>.
              </p>

              {[
                { title: 'BOLA / TONG (1 - 9)', sub: 'Lingkaran warna-warni — bisa buat Chow & Pung', kinds: DOTS_KINDS },
                { title: 'BAMBU / SUO (1 - 9)', sub: '1 Bambu bergambar Burung Pipit ikonik!', kinds: BAMBOO_KINDS },
                { title: 'HURUF / WAN (1 - 9)', sub: 'Angka Mandarin (biru) + huruf 萬 (merah)', kinds: CHAR_KINDS },
                { title: 'ANGIN (TIMUR, SELATAN, BARAT, UTARA)', sub: 'Hanya bisa Pung/Kong/Pasang (tidak bisa Chow)', kinds: WIND_KINDS },
                { title: 'NAGA (MERAH, HIJAU, PUTIH)', sub: 'Pung/Kong Naga langsung dapat +1 Faan!', kinds: DRAGON_KINDS },
              ].map((group) => (
                <div key={group.title} className="bg-cafe-feltDark border-2 border-cafe-ink p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <h4 className="font-pixel text-[10px] text-cafe-gold">{group.title}</h4>
                    <span className="font-vt text-lg text-cafe-ivory/75">{group.sub}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.kinds.map((k) => (
                      <div
                        key={k}
                        className="flex flex-col items-center bg-[#102b25] border border-cafe-ink px-1.5 py-1.5 min-w-[54px]"
                      >
                        <div className="w-10 h-14">
                          <TileSvg kind={k} showLabel={showLabels} />
                        </div>
                        <span className="font-vt text-sm text-cafe-ivory/90 mt-1 text-center leading-tight">
                          {getTileNameId(k).replace(' (Zhong)', '').replace(' (Fa)', '').replace(' (Bai)', '')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'faan' && (
            <div className="space-y-3">
              <div className="bg-cafe-feltDark border-2 border-cafe-gold/70 p-3 font-vt text-xl">
                Semakin tinggi total <strong>Faan</strong>, semakin besar poin yang kamu panen!
                Di <strong>Pengaturan</strong> kamu bisa pilih mode Santai (Min 0 Faan) atau
                Standar Hong Kong (Min 3 Faan).
                <div className="mt-2 flex flex-wrap gap-2 font-pixel text-[9px]">
                  <span className="bg-[#1a120e] px-2 py-1 text-cafe-ivory">0 Faan = 20 Poin</span>
                  <span className="bg-[#1a120e] px-2 py-1 text-cafe-ivory">1 Faan = 40 Poin</span>
                  <span className="bg-[#1a120e] px-2 py-1 text-cafe-ivory">2 Faan = 80 Poin</span>
                  <span className="bg-[#1a120e] px-2 py-1 text-cafe-gold">3 Faan = 160 Poin</span>
                  <span className="bg-[#1a120e] px-2 py-1 text-cafe-gold">4 Faan = 320 Poin</span>
                  <span className="bg-[#1a120e] px-2 py-1 text-rose-400">8+ Faan = 1.280 (Limit)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {FAAN_GUIDE.map((row) => (
                  <div
                    key={row.name}
                    className="pixel-panel-ivory p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-pixel text-[10px] text-cafe-ink">{row.name}</div>
                        <div className="font-vt text-base text-cafe-woodLight leading-none">
                          {row.en}
                        </div>
                      </div>
                      <span className="font-pixel text-[9px] bg-cafe-crimson text-cafe-ivory px-2 py-1 border border-cafe-ink shrink-0">
                        {row.faan}
                      </span>
                    </div>
                    <p className="font-vt text-lg text-cafe-ink/85 leading-tight">{row.desc}</p>
                    <div className="flex gap-1 pt-1">
                      {row.example.map((k, idx) => (
                        <div key={idx} className="w-7 h-9">
                          <TileSvg kind={k} showLabel={showLabels} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
