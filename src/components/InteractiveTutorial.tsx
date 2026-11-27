import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  FastForward,
  GraduationCap,
  Home,
  Sparkles,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getWaitingTileKinds } from '../engine/handEvaluator';
import { evaluateWinningHand } from '../engine/scoring';
import { getTileNameId, getWindChar, parseTileKind, sortTiles } from '../engine/tiles';
import { Meld, Tile, TileKind } from '../engine/types';
import { soundEngine } from '../utils/sound';
import { AvatarSvg } from './AvatarSvg';
import { MeldDisplay } from './MeldDisplay';
import { TileBackSvg, TileSvg } from './TileSvg';

interface InteractiveTutorialProps {
  showLabels: boolean;
  soundEnabled: boolean;
  onToggleLabels: () => void;
  onToggleSound: () => void;
  onStartRealMatch: () => void;
  onExitToMenu: () => void;
}

type ScriptStage =
  | 'step1_discard_stray'
  | 'step2_claim_chow'
  | 'step2_discard_after_chow'
  | 'step3_claim_pung'
  | 'step4_discard_tenpai'
  | 'step5_wait_drop'
  | 'step5_claim_mahjong'
  | 'graduated';

function mkTile(kind: TileKind, suffix: string): Tile {
  const parsed = parseTileKind(kind);
  return {
    id: `tut_${kind}_${suffix}`,
    kind,
    suit: parsed.suit,
    value: parsed.value,
    sortOrder: parsed.sortOrder,
  };
}

const INITIAL_HAND: Tile[] = [
  // Set 1 (Siap - Chow 1-2-3 Bola)
  mkTile('dots_1', 'a'),
  mkTile('dots_2', 'a'),
  mkTile('dots_3', 'a'),
  // Calon Set 4 (6-7 Bola -> Tenpai di Step 4)
  mkTile('dots_6', 'a'),
  mkTile('dots_7', 'a'),
  // Calon Set 2 (4-5 Bambu -> Chow dengan 6 Bambu dari Bang Jaka di Step 2)
  mkTile('bamboo_4', 'a'),
  mkTile('bamboo_5', 'a'),
  // Kartu nyasar terakhir (1 Wan -> Dibuang di Step 4 untuk masuk Tenpai ★)
  mkTile('char_1', 'a'),
  // Pasang / Mata siap (8-8 Wan)
  mkTile('char_8', 'a'),
  mkTile('char_8', 'b'),
  // Kartu nyasar #1 (Angin Barat -> Dibuang di Step 1)
  mkTile('wind_west', 'a'),
  // Kartu nyasar #2 (Angin Utara -> Dibuang setelah Chow di Step 2)
  mkTile('wind_north', 'a'),
  // Calon Set 3 (Sepasang Naga Merah -> Pung dengan Naga Merah dari Teh Sari di Step 3)
  mkTile('dragon_red', 'a'),
  mkTile('dragon_red', 'b'),
];

const JAKA_CHOW_TILE = mkTile('bamboo_6', 'jaka');
const SARI_PUNG_TILE = mkTile('dragon_red', 'sari');
const BUDI_WIN_TILE = mkTile('dots_8', 'budi');

const CONFETTI_PIECES = Array.from({ length: 42 }, (_, idx) => {
  const colors = ['#f4b41a', '#d62828', '#1e8e5a', '#1d4ed8', '#fdf6e3', '#fb7185'];
  return {
    id: idx,
    left: `${(idx * 2.4 + (idx % 5) * 1.1) % 98}%`,
    size: 8 + (idx % 3) * 4,
    color: colors[idx % colors.length],
    delay: `${(idx % 12) * 0.18}s`,
    duration: `${2.2 + (idx % 5) * 0.45}s`,
  };
});

/** Custom crisp pixel-art Medal SVG for "Lulus Akademi Warkop" */
const AcademyBadgeSvg: React.FC = () => (
  <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className="w-20 h-20 mx-auto drop-shadow-[3px_3px_0_#1a120e]">
    {/* Ribbon */}
    <rect x={9} y={19} width={5} height={11} fill="#d62828" />
    <rect x={18} y={19} width={5} height={11} fill="#d62828" />
    <rect x={10} y={20} width={3} height={9} fill="#f25c54" />
    <rect x={19} y={20} width={3} height={9} fill="#f25c54" />
    <rect x={11} y={28} width={1} height={2} fill="#2b180e" />
    <rect x={20} y={28} width={1} height={2} fill="#2b180e" />
    {/* Outer ink ring */}
    <rect x={9} y={3} width={14} height={18} fill="#1a120e" />
    <rect x={7} y={5} width={18} height={14} fill="#1a120e" />
    <rect x={6} y={7} width={20} height={10} fill="#1a120e" />
    {/* Gold medal face */}
    <rect x={10} y={4} width={12} height={16} fill="#f4b41a" />
    <rect x={8} y={6} width={16} height={12} fill="#f4b41a" />
    <rect x={7} y={8} width={18} height={8} fill="#f4b41a" />
    {/* Inner jade medallion */}
    <rect x={11} y={6} width={10} height={12} fill="#15803d" />
    <rect x={9} y={8} width={14} height={8} fill="#15803d" />
    {/* Pixel Star in center */}
    <rect x={15} y={8} width={2} height={8} fill="#fdf6e3" />
    <rect x={12} y={11} width={8} height={2} fill="#fdf6e3" />
    <rect x={14} y={10} width={4} height={4} fill="#fde047" />
    {/* Gleam */}
    <rect x={10} y={5} width={3} height={1} fill="#fffdf7" />
  </svg>
);

export const InteractiveTutorial: React.FC<InteractiveTutorialProps> = ({
  showLabels,
  soundEnabled,
  onToggleLabels,
  onToggleSound,
  onStartRealMatch,
  onExitToMenu,
}) => {
  const [stage, setStage] = useState<ScriptStage>('step1_discard_stray');
  const [hand, setHand] = useState<Tile[]>(() => INITIAL_HAND);
  const [melds, setMelds] = useState<Meld[]>([]);
  const [humanDiscards, setHumanDiscards] = useState<Tile[]>([]);
  const [jakaDiscards, setJakaDiscards] = useState<Tile[]>([mkTile('char_3', 'bg1')]);
  const [sariDiscards, setSariDiscards] = useState<Tile[]>([mkTile('bamboo_9', 'bg2')]);
  const [budiDiscards, setBudiDiscards] = useState<Tile[]>([mkTile('dots_9', 'bg3')]);
  const [activeDiscard, setActiveDiscard] = useState<{ tile: Tile; by: string } | null>(null);
  const [callout, setCallout] = useState<{ text: string; sub: string; color: string } | null>(null);
  const [shaking, setShaking] = useState(false);

  // Sync dynamic lo-fi BGM mood during Step 5 Tenpai tension!
  useEffect(() => {
    soundEngine.setMood(
      stage === 'step5_wait_drop' || stage === 'step5_claim_mahjong' ? 'tenpai' : 'chill'
    );
    return () => {
      soundEngine.setMood('chill');
    };
  }, [stage]);

  const triggerCallout = (text: string, sub: string, color: string) => {
    setCallout({ text, sub, color });
    setTimeout(() => {
      setCallout((curr) => (curr?.text === text ? null : curr));
    }, 1350);
  };

  // Current step number 1..5
  const stepNumber = useMemo(() => {
    switch (stage) {
      case 'step1_discard_stray':
        return 1;
      case 'step2_claim_chow':
      case 'step2_discard_after_chow':
        return 2;
      case 'step3_claim_pung':
        return 3;
      case 'step4_discard_tenpai':
        return 4;
      case 'step5_wait_drop':
      case 'step5_claim_mahjong':
      case 'graduated':
        return 5;
    }
  }, [stage]);

  // Real waiting tiles computed by our authentic engine!
  const currentWaits = useMemo(() => {
    if (stage === 'step5_wait_drop' || stage === 'step5_claim_mahjong') {
      return getWaitingTileKinds(hand, melds);
    }
    return [];
  }, [stage, hand, melds]);

  // Target tile ID highlighted for player to click in hand
  const targetHandTileId = useMemo(() => {
    if (stage === 'step1_discard_stray') return 'tut_wind_west_a';
    if (stage === 'step2_discard_after_chow') return 'tut_wind_north_a';
    if (stage === 'step4_discard_tenpai') return 'tut_char_1_a';
    return null;
  }, [stage]);

  // Winning hand evaluation for graduation summary
  const finalEvaluation = useMemo(() => {
    if (stage !== 'graduated') return null;
    return evaluateWinningHand([...hand, BUDI_WIN_TILE], melds, {
      isSelfDraw: false,
      roundWind: 'east',
      seatWind: 'east',
      winningTileKind: BUDI_WIN_TILE.kind,
    });
  }, [stage, hand, melds]);

  // Dialogue script hosted by Pak Budi in natural casual Indonesian
  const dialogue = useMemo(() => {
    switch (stage) {
      case 'step1_discard_stray':
        return {
          badge: 'LANGKAH 1/5 • MENGENAL KARTU & TUJUAN',
          title: 'Tujuan: 4 Set + 1 Pasang (Mata)!',
          text: 'Halo! Aku Pak Budi. Santai aja, belajar Mahjong itu gampang kok! Tujuanmu adalah menyusun 4 Set (3 berurutan atau 3 kembar) + 1 Pasang. Tanganmu sudah rapi banget nih—ada 1-2-3 Bola, pasang 8-8 Wan, & calon set lainnya. Yuk buang dulu kartu nyasar yang sendirian: klik ANGIN BARAT yang bersinar!',
          hint: 'Klik kartu Angin Barat (bertanda ▼ KLIK INI) untuk membuangnya.',
        };
      case 'step2_claim_chow':
        return {
          badge: 'LANGKAH 2/5 • CARA CHOW (3 BERURUTAN)',
          title: 'Bang Jaka Buang 6 Bambu — Saatnya CHOW!',
          text: 'Nah pas banget! Bang Jaka (pemain di SEBELAH KIRI) baru saja membuang 6 Bambu. Di tanganmu ada 4 & 5 Bambu, jadi pas untuk membentuk urutan 4-5-6 Bambu! Ingat ya: CHOW hanya boleh diambil dari buangan pemain sebelah kiri saja. Yuk klik tombol CHOW!',
          hint: 'Klik tombol biru "Chow (3 Berurutan)" yang sedang disorot!',
        };
      case 'step2_discard_after_chow':
        return {
          badge: 'LANGKAH 2/5 • SET CHOW TERBUKA!',
          title: 'Mantap! Sekarang Buang 1 Kartu Sisa',
          text: 'Asik! Set Chow 4-5-6 Bambu langsung terkunci rapi di sebelah kanan meja. Setiap kali kamu mengambil kartu lawan, kamu harus membuang 1 kartu yang tidak terpakai biar jumlah kartumu tetap pas. Klik ANGIN UTARA untuk dibuang!',
          hint: 'Klik kartu Angin Utara yang bersinar untuk dibuang.',
        };
      case 'step3_claim_pung':
        return {
          badge: 'LANGKAH 3/5 • CARA PUNG (3 KEMBAR)',
          title: 'Teh Sari Buang Naga Merah — Sikat PUNG!',
          text: 'Wih hoki! Teh Sari (pemain di ATAS) membuang Naga Merah, padahal kamu sudah pegang sepasang Naga Merah! Beda dengan Chow, PUNG bisa diambil dari lawan MANA SAJA. Apalagi Pung Naga langsung memberimu bonus +1 Faan! Klik tombol PUNG sekarang!',
          hint: 'Klik tombol hijau "Pung (3 Kembar)" yang sedang disorot!',
        };
      case 'step4_discard_tenpai':
        return {
          badge: 'LANGKAH 4/5 • MENUNGGU KARTU (TENPAI ★)',
          title: 'Satu Langkah Lagi Menuju Tenpai ★!',
          text: 'Keren banget! 2 set sudah terbuka (Chow Bambu + Pung Naga Merah), plus di tangan sudah ada 1-2-3 Bola, pasang 8-8 Wan, dan 6-7 Bola! Lihat tanda bintang ★ di kartu 1 WAN? Kalau kamu buang 1 Wan, kamu langsung masuk TENPAI — tinggal tunggu 5 Bola atau 8 Bola buat menang! Klik 1 Wan!',
          hint: 'Klik kartu 1 Wan bertanda ★ untuk masuk kondisi Tenpai!',
        };
      case 'step5_wait_drop':
        return {
          badge: 'LANGKAH 5/5 • KONDISI TENPAI AKTIF!',
          title: 'Deg-degan... Menunggu 5 Bola atau 8 Bola!',
          text: 'Mantap jiwa! Sekarang lihat kotak hijau KARTU TUNGGU (TENPAI) di bawah: kamu cuma butuh 5 Bola atau 8 Bola untuk melengkapi set ke-4 (6-7-8 atau 5-6-7 Bola)! Sebentar ya, giliran Bapak nih... hmm buang apa ya...',
          hint: 'Tunggu sebentar, Pak Budi sedang membuang kartu...',
        };
      case 'step5_claim_mahjong':
        return {
          badge: 'LANGKAH 5/5 • MENANG (MAHJONG / HU!)',
          title: 'ADUH! Bapak Salah Buang 8 Bola — MENANG!',
          text: 'HAHAHA kena deh Bapak! Kartu 8 Bola yang baru Bapak buang melengkapi set ke-4 kamu jadi 6-7-8 Bola! Total lengkap 4 Set + 1 Pasang + Bonus Naga Merah! Langsung tekan tombol emas MENANG (MAHJONG / HU!) sekarang juga!',
          hint: 'Klik tombol emas "★ MENANG (MAHJONG / HU)!" untuk mengunci kemenangan!',
        };
      case 'graduated':
        return {
          badge: 'SELESAI • AKADEMI WARKOP',
          title: 'Selamat! Kamu Sudah Siap Main!',
          text: 'Keren pol! Kamu resmi lulus latihan Mahjong Hong Kong bareng Pak Budi!',
          hint: '',
        };
    }
  }, [stage]);

  // Step interaction handlers
  const handleHandTileClick = (tile: Tile) => {
    if (tile.id !== targetHandTileId) return;

    if (stage === 'step1_discard_stray') {
      soundEngine.playClack(1.0);
      setHand((prev) => prev.filter((t) => t.id !== tile.id));
      setHumanDiscards((prev) => [...prev, tile]);
      // Script Bang Jaka (left) discarding 6 Bambu after a crisp beat
      setTimeout(() => {
        soundEngine.playClack(0.9);
        setJakaDiscards((prev) => [...prev, JAKA_CHOW_TILE]);
        setActiveDiscard({ tile: JAKA_CHOW_TILE, by: 'Bang Jaka' });
        setStage('step2_claim_chow');
      }, 360);
      return;
    }

    if (stage === 'step2_discard_after_chow') {
      soundEngine.playClack(1.0);
      setHand((prev) => prev.filter((t) => t.id !== tile.id));
      setHumanDiscards((prev) => [...prev, tile]);
      // Script Teh Sari (top) discarding Red Dragon
      setTimeout(() => {
        soundEngine.playClack(0.92);
        setSariDiscards((prev) => [...prev, SARI_PUNG_TILE]);
        setActiveDiscard({ tile: SARI_PUNG_TILE, by: 'Teh Sari' });
        setStage('step3_claim_pung');
      }, 360);
      return;
    }

    if (stage === 'step4_discard_tenpai') {
      soundEngine.playClack(1.0);
      setHand((prev) => prev.filter((t) => t.id !== tile.id));
      setHumanDiscards((prev) => [...prev, tile]);
      setActiveDiscard(null);
      setStage('step5_wait_drop');

      // Short dramatic pause showing Tenpai waiting box, then Pak Budi drops 8 Bola!
      setTimeout(() => {
        soundEngine.playClack(0.88);
        setBudiDiscards((prev) => [...prev, BUDI_WIN_TILE]);
        setActiveDiscard({ tile: BUDI_WIN_TILE, by: 'Pak Budi' });
        setStage('step5_claim_mahjong');
      }, 1500);
    }
  };

  const handleClickChow = () => {
    if (stage !== 'step2_claim_chow') return;
    soundEngine.playClaim('chow');
    const b4 = hand.find((t) => t.kind === 'bamboo_4')!;
    const b5 = hand.find((t) => t.kind === 'bamboo_5')!;
    setHand((prev) => prev.filter((t) => t.id !== b4.id && t.id !== b5.id));
    setJakaDiscards((prev) => prev.filter((t) => t.id !== JAKA_CHOW_TILE.id));
    setMelds((prev) => [
      ...prev,
      {
        type: 'chow',
        tiles: sortTiles([b4, b5, JAKA_CHOW_TILE]),
        fromPlayer: 3,
        claimedTileId: JAKA_CHOW_TILE.id,
      },
    ]);
    setActiveDiscard(null);
    triggerCallout('CHOW!', 'Urutan 4-5-6 Bambu terbuka!', 'bg-cafe-cobalt text-cafe-ivory');
    setStage('step2_discard_after_chow');
  };

  const handleClickPung = () => {
    if (stage !== 'step3_claim_pung') return;
    soundEngine.playClaim('pung');
    const reds = hand.filter((t) => t.kind === 'dragon_red');
    const redIds = new Set(reds.map((t) => t.id));
    setHand((prev) => prev.filter((t) => !redIds.has(t.id)));
    setSariDiscards((prev) => prev.filter((t) => t.id !== SARI_PUNG_TILE.id));
    setMelds((prev) => [
      ...prev,
      {
        type: 'pung',
        tiles: [...reds, SARI_PUNG_TILE],
        fromPlayer: 2,
        claimedTileId: SARI_PUNG_TILE.id,
      },
    ]);
    setActiveDiscard(null);
    triggerCallout('PUNG!', '3× Naga Merah (+1 Faan) terkunci!', 'bg-cafe-emerald text-cafe-ivory');
    setStage('step4_discard_tenpai');
  };

  const handleClickMahjong = () => {
    if (stage !== 'step5_claim_mahjong') return;
    soundEngine.playWinFanfare();
    setBudiDiscards((prev) => prev.filter((t) => t.id !== BUDI_WIN_TILE.id));
    setActiveDiscard(null);
    setShaking(true);
    triggerCallout('MAHJONG! (HU!)', '4 Set + 1 Pasang Sempurna!', 'bg-cafe-gold text-cafe-ink');
    setTimeout(() => setShaking(false), 980);
    setTimeout(() => {
      setStage('graduated');
    }, 850);
  };

  return (
    <div
      className={`h-screen w-screen flex flex-col cafe-wood-bg text-cafe-ivory overflow-hidden select-none ${
        shaking ? 'animate-pixel-shake' : ''
      }`}
    >
      {/* PIXEL CONFETTI SHOWER ON WIN / GRADUATION */}
      {(stage === 'graduated' || shaking) &&
        CONFETTI_PIECES.map((c) => (
          <div
            key={c.id}
            className="pixel-confetti-piece"
            style={{
              left: c.left,
              width: `${c.size}px`,
              height: `${c.size}px`,
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.duration,
            }}
          />
        ))}

      {/* TOP TUTORIAL HEADER */}
      <header className="shrink-0 h-12 px-3 sm:px-4 border-b-4 border-cafe-ink flex items-center justify-between gap-2 bg-cafe-woodMid z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 bg-cafe-gold text-cafe-ink px-2 py-1 border-2 border-cafe-ink shrink-0">
            <GraduationCap className="w-4 h-4" />
            <span className="font-pixel text-[9px] sm:text-[10px]">AKADEMI WARKOP</span>
          </div>

          {/* 5-Step Progress Indicator */}
          <div className="hidden sm:flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => (
              <div
                key={num}
                className={`px-2 py-1 border-2 border-cafe-ink font-pixel text-[8px] transition-colors ${
                  num < stepNumber || stage === 'graduated'
                    ? 'bg-cafe-emerald text-cafe-ivory'
                    : num === stepNumber
                    ? 'bg-cafe-gold text-cafe-ink'
                    : 'bg-[#21120a] text-cafe-ivory/45'
                }`}
              >
                {num}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLabels}
            className={`pixel-btn px-2 py-1.5 font-pixel text-[8px] flex items-center gap-1 ${
              showLabels ? 'bg-cafe-gold text-cafe-ink' : 'bg-[#2b180e] text-cafe-ivory/80'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">LABEL</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="pixel-btn bg-[#2b180e] text-cafe-ivory p-1.5"
            title={soundEnabled ? 'Matikan Suara' : 'Nyalakan Suara'}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="pixel-btn bg-cafe-crimson text-cafe-ivory px-2.5 py-1.5 font-pixel text-[8px] flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            MENU
          </button>
        </div>
      </header>

      {/* CAFE FELT TABLE ARENA */}
      <main className="flex-1 min-h-0 cafe-felt-bg relative flex flex-col justify-between p-2 sm:p-3 gap-2 overflow-hidden">
        {/* JUICY CALLOUT STAMP */}
        {callout && (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
            <div className={`animate-pop-stamp px-6 py-4 border-4 border-cafe-ink shadow-pixel-lg text-center ${callout.color}`}>
              <div className="font-pixel text-2xl sm:text-3xl tracking-wider">{callout.text}</div>
              <div className="font-vt text-2xl mt-1 font-bold">{callout.sub}</div>
            </div>
          </div>
        )}

        {/* TOP OPPONENT: TEH SARI (Highlighted in Step 3!) */}
        <section className="shrink-0 flex justify-center">
          <div
            className={`flex items-center gap-3 px-2.5 py-1.5 border-2 border-cafe-ink transition-all ${
              stage === 'step3_claim_pung'
                ? 'bg-[#3d2511] tutorial-spotlight'
                : 'bg-[#21120a]/90'
            }`}
          >
            <div className="border-2 border-cafe-ink bg-cafe-ink shrink-0">
              <AvatarSvg playerId={2} className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-[9px] text-cafe-ivory">Teh Sari</span>
                <span className="bg-cafe-gold text-cafe-ink font-pixel text-[7px] px-1 border border-cafe-ink">
                  {getWindChar('west')}
                </span>
              </div>
              <div className="font-vt text-base text-cafe-ivory/75 leading-none mt-0.5">
                {stage === 'step3_claim_pung' ? '"Eh aku buang Naga Merah ya!"' : 'Pemain Atas'}
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-[1px]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="w-5 h-7">
                  <TileBackSvg />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-0.5 pl-1 border-l-2 border-cafe-ink">
              {sariDiscards.map((t) => (
                <div
                  key={t.id}
                  className={`w-6 h-8 ${
                    t.id === activeDiscard?.tile.id ? 'animate-pulse-glow' : ''
                  }`}
                >
                  <TileSvg kind={t.kind} showLabel={showLabels} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MIDDLE SECTION: BANG JAKA (LEFT) + PAK BUDI DIALOGUE & TABLE CENTER + PAK BUDI (RIGHT) */}
        <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[175px_1fr_175px] gap-2 sm:gap-3 items-center">
          {/* LEFT OPPONENT: BANG JAKA (Highlighted in Step 2!) */}
          <div
            className={`hidden lg:flex flex-col items-center gap-2 p-2 border-2 border-cafe-ink transition-all ${
              stage === 'step2_claim_chow'
                ? 'bg-[#3d2511] tutorial-spotlight'
                : 'bg-[#21120a]/85'
            }`}
          >
            <div className="border-2 border-cafe-ink bg-cafe-ink">
              <AvatarSvg playerId={3} className="w-10 h-10" />
            </div>
            <div className="text-center">
              <div className="font-pixel text-[9px] text-cafe-gold">Bang Jaka</div>
              <div className="font-vt text-base text-cafe-ivory/80 leading-tight">
                Pemain Kiri (Sumber Chow!)
              </div>
            </div>
            {stage === 'step2_claim_chow' && (
              <div className="bg-cafe-ivory text-cafe-ink border-2 border-cafe-ink px-2 py-0.5 font-vt text-base text-center">
                "Nih kubuang 6 Bambu!"
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-0.5">
              {jakaDiscards.map((t) => (
                <div
                  key={t.id}
                  className={`w-7 h-9 ${
                    t.id === activeDiscard?.tile.id ? 'animate-pulse-glow' : ''
                  }`}
                >
                  <TileSvg kind={t.kind} showLabel={showLabels} />
                </div>
              ))}
            </div>
          </div>

          {/* CENTER: WARM PAK BUDI PIXEL DIALOGUE BOX + ACTIVE DISCARD PREVIEW */}
          <div className="flex flex-col items-center justify-center gap-3 max-w-2xl w-full mx-auto">
            {/* Warm Pixel-Art Dialogue Box Hosted by Pak Budi */}
            <div className="pixel-panel w-full bg-[#2b180e]/95 border-cafe-gold/90 overflow-hidden">
              {/* Top Dialogue Header with Skip Tutorial Button */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-cafe-woodMid border-b-2 border-cafe-ink">
                <div className="flex items-center gap-2">
                  <span className="bg-cafe-gold text-cafe-ink font-pixel text-[8px] px-2 py-0.5 border border-cafe-ink">
                    {dialogue.badge}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTick();
                    onExitToMenu();
                  }}
                  className="pixel-btn bg-[#21120a] text-cafe-ivory/90 hover:text-cafe-gold px-2.5 py-1 font-pixel text-[8px] flex items-center gap-1"
                >
                  <FastForward className="w-3 h-3 text-cafe-gold" />
                  Lewati Tutorial
                </button>
              </div>

              {/* Pak Budi Avatar + Warm Indonesian Narration */}
              <div className="p-3 sm:p-4 flex items-start gap-3 sm:gap-4">
                <div className="shrink-0 flex flex-col items-center">
                  <div className="border-2 border-cafe-gold bg-cafe-ink shadow-pixel-sm">
                    <AvatarSvg playerId={1} className="w-12 h-12 sm:w-14 sm:h-14" />
                  </div>
                  <span className="font-pixel text-[7px] text-cafe-gold mt-1">PAK BUDI</span>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="font-pixel text-[10px] sm:text-xs text-cafe-gold leading-relaxed">
                    {dialogue.title}
                  </h2>
                  <p className="font-vt text-xl sm:text-[22px] text-cafe-ivory leading-snug">
                    {dialogue.text}
                  </p>
                  {dialogue.hint && (
                    <div className="inline-flex items-center gap-1.5 bg-cafe-feltDark border border-cafe-gold/60 px-2.5 py-1 font-pixel text-[8px] text-amber-200 mt-1">
                      <Sparkles className="w-3 h-3 text-cafe-gold shrink-0" />
                      {dialogue.hint}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Active Table Discard Showcase (when Bang Jaka / Teh Sari / Pak Budi discards!) */}
            {activeDiscard && (
              <div className="flex items-center gap-3 bg-[#103029]/95 border-2 border-cafe-gold px-4 py-2 shadow-pixel animate-tile-drop">
                <div className="w-11 h-[3.75rem] animate-pulse-glow">
                  <TileSvg kind={activeDiscard.tile.kind} showLabel={showLabels} />
                </div>
                <div>
                  <div className="font-pixel text-[9px] text-cafe-gold">
                    {activeDiscard.by.toUpperCase()} MEMBUANG:
                  </div>
                  <div className="font-vt text-2xl text-cafe-ivory leading-none mt-1">
                    {getTileNameId(activeDiscard.tile.kind)}
                  </div>
                </div>
              </div>
            )}

            {/* Compact Discard Summary Row */}
            {humanDiscards.length > 0 && !activeDiscard && (
              <div className="flex items-center gap-2 bg-black/25 border border-cafe-ivory/15 px-3 py-1.5">
                <span className="font-pixel text-[8px] text-cafe-ivory/65">BUANGANMU:</span>
                <div className="flex items-center gap-1">
                  {humanDiscards.map((t) => (
                    <div key={t.id} className="w-7 h-9">
                      <TileSvg kind={t.kind} showLabel={showLabels} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT OPPONENT: PAK BUDI (Highlighted in Step 5!) */}
          <div
            className={`hidden lg:flex flex-col items-center gap-2 p-2 border-2 border-cafe-ink transition-all ${
              stage === 'step5_wait_drop' || stage === 'step5_claim_mahjong'
                ? 'bg-[#3d2511] tutorial-spotlight'
                : 'bg-[#21120a]/85'
            }`}
          >
            <div className="border-2 border-cafe-ink bg-cafe-ink">
              <AvatarSvg playerId={1} className="w-10 h-10" />
            </div>
            <div className="text-center">
              <div className="font-pixel text-[9px] text-cafe-gold">Pak Budi</div>
              <div className="font-vt text-base text-cafe-ivory/80 leading-tight">
                Mentor & Pemain Kanan
              </div>
            </div>
            {stage === 'step5_claim_mahjong' && (
              <div className="bg-cafe-ivory text-cafe-ink border-2 border-cafe-ink px-2 py-0.5 font-vt text-base text-center">
                "Eh! 8 Bola ya?!"
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-0.5">
              {budiDiscards.map((t) => (
                <div
                  key={t.id}
                  className={`w-7 h-9 ${
                    t.id === activeDiscard?.tile.id ? 'animate-pulse-glow' : ''
                  }`}
                >
                  <TileSvg kind={t.kind} showLabel={showLabels} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BOTTOM AREA: SPOTLIGHT ACTION BUTTONS + TENPAI BOX + PLAYER HAND + MELDS */}
        <section className="shrink-0 flex flex-col gap-2">
          {/* Action Buttons & Live Tenpai Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 min-h-[46px]">
            {stage === 'step2_claim_chow' && (
              <div className="relative">
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-cafe-gold text-cafe-ink font-pixel text-[8px] px-1.5 py-0.5 border border-cafe-ink whitespace-nowrap animate-bounce">
                  ▼ KLIK CHOW!
                </span>
                <button
                  type="button"
                  onClick={handleClickChow}
                  className="pixel-btn tutorial-spotlight bg-cafe-cobalt text-cafe-ivory px-5 py-2.5 font-pixel text-xs"
                >
                  CHOW (3 Berurutan) • 4-5-6 Bambu
                </button>
              </div>
            )}

            {stage === 'step3_claim_pung' && (
              <div className="relative">
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-cafe-gold text-cafe-ink font-pixel text-[8px] px-1.5 py-0.5 border border-cafe-ink whitespace-nowrap animate-bounce">
                  ▼ KLIK PUNG!
                </span>
                <button
                  type="button"
                  onClick={handleClickPung}
                  className="pixel-btn tutorial-spotlight bg-cafe-emerald text-cafe-ivory px-5 py-2.5 font-pixel text-xs"
                >
                  PUNG (3 Kembar) • 3× Naga Merah
                </button>
              </div>
            )}

            {stage === 'step4_discard_tenpai' && (
              <div className="flex items-center gap-2 bg-[#2b180e] border-2 border-cafe-gold px-3 py-1.5 shadow-pixel-sm">
                <span className="font-pixel text-[8px] text-cafe-gold">
                  ★ BUANG 1 WAN → KAMU AKAN MENUNGGU:
                </span>
                <div className="flex items-center gap-1">
                  {(['dots_5', 'dots_8'] as TileKind[]).map((k) => (
                    <div key={k} className="w-6 h-8" title={getTileNameId(k)}>
                      <TileSvg kind={k} showLabel={showLabels} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentWaits.length > 0 && (
              <div
                className={`flex items-center gap-2 bg-emerald-950 border-2 border-emerald-400 px-3 py-1.5 shadow-pixel-sm ${
                  stage === 'step5_wait_drop' ? 'tutorial-spotlight' : ''
                }`}
              >
                <span className="font-pixel text-[8px] sm:text-[9px] text-emerald-300">
                  ★ KARTU TUNGGU (TENPAI):
                </span>
                <div className="flex items-center gap-1.5">
                  {currentWaits.map((k) => (
                    <div key={k} className="flex items-center gap-1 bg-black/35 px-1.5 py-0.5 border border-emerald-500/60">
                      <div className="w-6 h-8">
                        <TileSvg kind={k} showLabel={showLabels} />
                      </div>
                      <span className="font-vt text-base text-cafe-ivory">{getTileNameId(k)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stage === 'step5_claim_mahjong' && (
              <div className="relative">
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-cafe-crimson text-cafe-gold font-pixel text-[8px] px-2 py-0.5 border border-cafe-ink whitespace-nowrap animate-bounce">
                  ▼ KLIK UNTUK MENANG!
                </span>
                <button
                  type="button"
                  onClick={handleClickMahjong}
                  className="pixel-btn tutorial-spotlight bg-cafe-gold text-cafe-ink px-6 py-3 font-pixel text-xs sm:text-sm"
                >
                  ★ MENANG (MAHJONG / HU)!
                </button>
              </div>
            )}
          </div>

          {/* HUMAN WOODEN TILE RACK */}
          <div className="cafe-wood-bg border-t-4 border-x-4 border-cafe-ink px-3 sm:px-4 py-3 shadow-pixel flex flex-col lg:flex-row items-center justify-between gap-3">
            {/* Player Badge */}
            <div className="flex items-center gap-2 bg-[#21120a] border-2 border-cafe-ink px-2.5 py-1.5 shrink-0">
              <div className="border-2 border-cafe-ink bg-cafe-ink">
                <AvatarSvg playerId={0} className="w-9 h-9" />
              </div>
              <div>
                <div className="font-pixel text-[9px] text-cafe-gold">Kamu (Murid)</div>
                <div className="font-vt text-base text-cafe-ivory/75 leading-none mt-0.5">
                  {melds.length} Set Terbuka • {hand.length} Kartu
                </div>
              </div>
            </div>

            {/* Player Concealed Hand with Spotlight on Target Tile */}
            <div className="flex flex-wrap items-end justify-center gap-1 py-2">
              {hand.map((tile, idx) => {
                const isTarget = tile.id === targetHandTileId;
                const isTenpaiStar = stage === 'step4_discard_tenpai' && tile.id === 'tut_char_1_a';
                const dimmed = targetHandTileId !== null && !isTarget;

                return (
                  <div key={tile.id} className="relative">
                    {isTarget && (
                      <span className="absolute -top-7 left-1/2 -translate-x-1/2 z-40 bg-cafe-gold text-cafe-ink font-pixel text-[7px] px-1.5 py-0.5 border border-cafe-ink whitespace-nowrap animate-bounce shadow-pixel-sm pointer-events-none">
                        ▼ KLIK INI!
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!isTarget}
                      onClick={() => handleHandTileClick(tile)}
                      title={getTileNameId(tile.kind)}
                      style={{
                        animationDelay: !isTarget && !dimmed ? `${idx * 100}ms` : undefined,
                      }}
                      className={`relative block w-11 h-[3.75rem] sm:w-12 sm:h-[4.1rem] transition-all duration-150 focus:outline-none ${
                        isTarget
                          ? '-translate-y-3 tutorial-spotlight cursor-pointer hover:-translate-y-4 hover:scale-105 rounded-[2px]'
                          : dimmed
                          ? 'opacity-45 cursor-not-allowed'
                          : 'cursor-default animate-tile-breathe'
                      }`}
                    >
                      <TileSvg kind={tile.kind} showLabel={showLabels} />
                      {isTenpaiStar && (
                        <span className="absolute -top-2 -right-1 z-40 w-4 h-4 bg-cafe-crimson text-cafe-gold border border-cafe-ink flex items-center justify-center font-pixel text-[9px]">
                          ★
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Exposed Melds (Highlighted right after Chow / Pung!) */}
            <div
              className={`shrink-0 p-1 rounded-[2px] transition-all ${
                melds.length > 0 &&
                (stage === 'step2_discard_after_chow' || stage === 'step4_discard_tenpai')
                  ? 'ring-2 ring-cafe-gold bg-black/30'
                  : ''
              }`}
            >
              {melds.length > 0 ? (
                <MeldDisplay melds={melds} showLabels={showLabels} />
              ) : (
                <div className="border-2 border-dashed border-cafe-ivory/25 px-3 py-2 font-vt text-base text-cafe-ivory/50">
                  Area Set Terbuka (Chow / Pung)
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* GRADUATION CEREMONY MODAL — "LULUS AKADEMI WARKOP" */}
      {stage === 'graduated' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <div className="pixel-panel w-full max-w-xl bg-[#2b180e] text-cafe-ivory overflow-hidden animate-tile-drop">
            <div className="bg-gradient-to-r from-[#b87d0b] via-[#f4b41a] to-[#b87d0b] text-cafe-ink px-5 py-4 border-b-4 border-cafe-ink text-center">
              <div className="inline-flex items-center gap-1.5 bg-cafe-ink text-cafe-gold font-pixel text-[8px] px-2.5 py-1 mb-2">
                <Award className="w-3.5 h-3.5" />
                PENGHARGAAN RESMI KAFE MAHJONGKOK
              </div>
              <h2 className="font-pixel text-base sm:text-lg">LULUS AKADEMI WARKOP!</h2>
            </div>

            <div className="p-5 space-y-4 text-center">
              <AcademyBadgeSvg />

              <p className="font-vt text-2xl text-cafe-ivory/95 leading-snug">
                Selamat! Pak Budi bangga banget sama kamu! Sekarang kamu sudah paham cara{' '}
                <strong className="text-sky-300">Chow</strong>,{' '}
                <strong className="text-emerald-300">Pung</strong>, baca tanda{' '}
                <strong className="text-cafe-gold">Tenpai ★</strong>, dan teriak{' '}
                <strong className="text-rose-300">Mahjong (Hu!)</strong>!
              </p>

              {/* Winning Hand Showcase */}
              <div className="bg-cafe-feltDark border-2 border-cafe-ink p-3 space-y-2 text-left">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[9px] text-cafe-gold">
                    TANGAN KEMENANGAN PERTAMAMU
                  </span>
                  {finalEvaluation && (
                    <span className="bg-cafe-crimson text-cafe-gold font-pixel text-[8px] px-2 py-0.5 border border-cafe-ink">
                      +{finalEvaluation.totalFaan} FAAN (NAGA MERAH)
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-end justify-center gap-2">
                  <div className="flex items-end gap-0.5">
                    {sortTiles([...hand, BUDI_WIN_TILE]).map((t) => (
                      <div
                        key={t.id}
                        className={`w-8 h-11 ${
                          t.id === BUDI_WIN_TILE.id ? 'ring-2 ring-cafe-gold -translate-y-1' : ''
                        }`}
                      >
                        <TileSvg kind={t.kind} showLabel={showLabels} />
                      </div>
                    ))}
                  </div>
                  <MeldDisplay melds={melds} showLabels={showLabels} compact />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClack(1.1);
                    onStartRealMatch();
                  }}
                  className="pixel-btn bg-cafe-emerald text-cafe-ivory px-5 py-3 font-pixel text-[10px] sm:text-xs flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-cafe-gold" />
                  MAIN PERTANDINGAN SUNGGUHAN!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTick();
                    onExitToMenu();
                  }}
                  className="pixel-btn bg-cafe-woodMid text-cafe-ivory px-4 py-3 font-pixel text-[10px] flex items-center gap-2"
                >
                  <Home className="w-3.5 h-3.5 text-cafe-gold" />
                  MENU UTAMA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
