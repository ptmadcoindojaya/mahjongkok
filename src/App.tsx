import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  BookOpen,
  Home,
  Music,
  ScrollText,
  Settings,
  Sparkles,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AvatarSvg } from './components/AvatarSvg';
import { GameLogDrawer } from './components/GameLogDrawer';
import { InteractiveTutorial } from './components/InteractiveTutorial';
import { MeldDisplay } from './components/MeldDisplay';
import { CalloutJuiceOverlay, CrtOverlay } from './components/PixelJuiceOverlay';
import { RoundOverModal } from './components/RoundOverModal';
import { SettingsModal } from './components/SettingsModal';
import { TileButton } from './components/TileButton';
import { TileBackSvg, TileSvg } from './components/TileSvg';
import { TutorialModal } from './components/TutorialModal';
import { getWarkopRank } from './engine/ranks';
import { getTileNameId, getWindChar, getWindNameId } from './engine/tiles';
import { ActiveSpeech, ChowOption, PlayerState, Tile, TileKind } from './engine/types';
import { useMahjongGame } from './hooks/useMahjongGame';
import { soundEngine } from './utils/sound';

const SHOWCASE_TILES: TileKind[] = [
  'dots_1',
  'bamboo_1',
  'char_9',
  'wind_east',
  'dragon_red',
  'dragon_green',
  'dragon_white',
];

function SeatHeader({
  player,
  isCurrentTurn,
  isDealer,
  compact = false,
  seatPosition = 'bottom',
  activeSpeech,
}: {
  player: PlayerState;
  isCurrentTurn: boolean;
  isDealer: boolean;
  compact?: boolean;
  seatPosition?: 'top' | 'left' | 'right' | 'bottom';
  activeSpeech?: ActiveSpeech | null;
}) {
  const showBubble =
    !player.isHuman && activeSpeech && activeSpeech.playerId === player.id;

  const bubblePosClass =
    seatPosition === 'top'
      ? 'top-full mt-2 left-1/2 -translate-x-1/2'
      : seatPosition === 'left'
      ? 'bottom-full mb-2 left-0'
      : 'bottom-full mb-2 right-0';

  const tailPosClass =
    seatPosition === 'top'
      ? '-top-[7px] left-1/2 -translate-x-1/2 border-t-2 border-l-2'
      : seatPosition === 'left'
      ? '-bottom-[7px] left-5 border-b-2 border-r-2'
      : '-bottom-[7px] right-5 border-b-2 border-r-2';

  return (
    <div
      className={`relative flex items-center gap-2 px-2 py-1.5 border-2 border-cafe-ink transition-all ${
        isCurrentTurn
          ? 'bg-[#3d2511] ring-2 ring-cafe-gold shadow-pixel-sm'
          : 'bg-[#21120a]/95'
      }`}
    >
      <div className="relative shrink-0 border-2 border-cafe-ink bg-cafe-ink">
        <AvatarSvg playerId={player.id} className={compact ? 'w-8 h-8' : 'w-10 h-10'} />
        {isDealer && (
          <span
            title="Bandar (Dealer)"
            className="absolute -bottom-1.5 -right-1.5 bg-cafe-crimson text-cafe-gold font-pixel text-[6px] px-1 border border-cafe-ink"
          >
            BDR
          </span>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-pixel text-[9px] sm:text-[10px] text-cafe-ivory truncate">
            {player.name}
          </span>
          <span
            title={`Angin Kursi: ${getWindNameId(player.seatWind)}`}
            className="bg-cafe-gold text-cafe-ink font-pixel text-[8px] px-1 py-0.5 border border-cafe-ink leading-none"
          >
            {getWindChar(player.seatWind)}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="font-pixel text-[9px] text-cafe-gold">
            {player.score.toLocaleString('id-ID')}
          </span>
          <span className="font-vt text-sm text-cafe-ivory/65 hidden sm:inline truncate">
            {player.title}
          </span>
        </div>
      </div>

      {/* Single-Speaker Clamped Speech Bubble with Smooth Auto-Dismiss Fade */}
      {showBubble && (
        <div
          key={activeSpeech.id}
          className={`absolute ${bubblePosClass} z-30 w-max max-w-[215px] sm:max-w-[250px] bg-cafe-ivory text-cafe-ink border-2 border-cafe-ink px-2.5 py-1 font-vt text-base sm:text-lg leading-tight shadow-pixel-sm pointer-events-none transition-opacity duration-500 ${
            activeSpeech.fading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute w-2.5 h-2.5 bg-cafe-ivory border-cafe-ink rotate-45 ${tailPosClass}`}
          />
          <span className="relative z-10">"{activeSpeech.text}"</span>
        </div>
      )}
    </div>
  );
}

function DiscardRiver({
  tiles,
  label,
  latestTileId,
  showLabels,
}: {
  tiles: Tile[];
  label: string;
  latestTileId?: string;
  showLabels: boolean;
}) {
  return (
    <div className="bg-black/20 border border-cafe-ivory/10 p-1.5 rounded-[2px] flex flex-col gap-1 min-h-[58px]">
      <div className="font-pixel text-[7px] text-cafe-ivory/50 uppercase tracking-wider">
        {label} ({tiles.length})
      </div>
      <div className="flex flex-wrap gap-0.5">
        {tiles.map((t) => (
          <TileButton
            key={t.id}
            tile={t}
            size="xs"
            showLabel={showLabels}
            isLatestDiscard={t.id === latestTileId}
          />
        ))}
      </div>
    </div>
  );
}

export function App() {
  const game = useMahjongGame();
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [interactiveTutorialActive, setInteractiveTutorialActive] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [hoveredTileId, setHoveredTileId] = useState<string | null>(null);
  const [pickingChow, setPickingChow] = useState(false);

  // Unlock Web Audio & launch cozy procedural Lo-Fi BGM smoothly on first user interaction
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAndStartBgm();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const anyAudioOn = game.settings.soundEnabled || game.settings.bgmEnabled;
  const titleRank = getWarkopRank(game.bestScore);
  const currentMatchRank = getWarkopRank(game.players[0].score);

  const handleRequestExitToMenu = () => {
    if (game.phase === 'menu') return;
    if (game.phase === 'round_over' || game.phase === 'match_over') {
      setSettingsOpen(false);
      setLogOpen(false);
      setPickingChow(false);
      game.exitToMenu();
      return;
    }
    soundEngine.playTick();
    setExitConfirmOpen(true);
  };

  const handleConfirmExitToMenu = () => {
    setExitConfirmOpen(false);
    setSettingsOpen(false);
    setLogOpen(false);
    setPickingChow(false);
    game.exitToMenu();
  };

  const human = game.players[0];
  const rightBot = game.players[1];
  const topBot = game.players[2];
  const leftBot = game.players[3];

  const isHumanDiscardTurn = game.phase === 'playing_discard' && game.currentTurn === 0;
  const activeTileForPreview = hoveredTileId ?? game.selectedTileId;
  const previewWaits = activeTileForPreview
    ? game.discardTenpaiMap.get(activeTileForPreview)
    : undefined;

  const selectedTileObj = useMemo(
    () => human.hand.find((t) => t.id === game.selectedTileId) ?? null,
    [human.hand, game.selectedTileId]
  );

  const handleTileClick = (tile: Tile) => {
    if (!isHumanDiscardTurn) return;
    if (game.selectedTileId === tile.id) {
      game.humanDiscardTile(tile);
    } else {
      soundEngine.playTick();
      game.setSelectedTileId(tile.id);
    }
  };

  const handleTileDoubleClick = (tile: Tile) => {
    if (!isHumanDiscardTurn) return;
    game.humanDiscardTile(tile);
  };

  const handleChowButtonClick = (options: ChowOption[]) => {
    if (options.length === 1) {
      game.humanClaimChow(options[0]);
      setPickingChow(false);
    } else {
      soundEngine.playTick();
      setPickingChow((prev) => !prev);
    }
  };

  if (interactiveTutorialActive) {
    return (
      <>
        <InteractiveTutorial
          showLabels={game.settings.showLabels}
          tileSize={game.settings.tileSize}
          soundEnabled={anyAudioOn}
          onToggleLabels={() => game.updateSettings({ showLabels: !game.settings.showLabels })}
          onToggleSound={game.toggleAllAudio}
          onStartRealMatch={() => {
            setInteractiveTutorialActive(false);
            game.startNewMatch();
          }}
          onExitToMenu={() => {
            setInteractiveTutorialActive(false);
            game.exitToMenu();
          }}
        />
        <CrtOverlay enabled={game.settings.crtEnabled} />
      </>
    );
  }

  const shakeClass =
    game.shakeLevel === 'big'
      ? 'animate-pixel-shake'
      : game.shakeLevel === 'micro'
      ? 'animate-micro-shake'
      : '';

  return (
    <div
      className={`h-screen w-screen flex flex-col cafe-wood-bg text-cafe-ivory overflow-hidden select-none ${shakeClass}`}
    >
      <CrtOverlay enabled={game.settings.crtEnabled} />

      {/* MAIN MENU OVERLAY */}
      {game.phase === 'menu' && (
        <div className="fixed inset-0 z-50 cafe-felt-bg flex items-center justify-center p-4 overflow-y-auto">
          <div className="pixel-panel relative max-w-2xl w-full bg-[#2b180e]/95 p-6 sm:p-8 text-center space-y-5">
            {/* Floating Pixel Tiles Showcase */}
            <div className="flex justify-center items-end gap-2 sm:gap-3 pt-1">
              {SHOWCASE_TILES.map((kind, idx) => (
                <div
                  key={kind}
                  className="w-10 h-14 sm:w-12 sm:h-16 animate-float-slow drop-shadow-[0_6px_0_#1a120e]"
                  style={{ animationDelay: `${idx * 180}ms` }}
                >
                  <TileSvg kind={kind} showLabel={game.settings.showLabels} />
                </div>
              ))}
            </div>

            <div>
              <div className="inline-block bg-cafe-crimson text-cafe-gold font-pixel text-[9px] px-2.5 py-1 border-2 border-cafe-ink mb-2">
                KAFE & WARKOP MAHJONG HONG KONG • 4 PEMAIN
              </div>
              <h1 className="font-pixel text-2xl sm:text-4xl text-cafe-gold drop-shadow-[4px_4px_0_#1a120e] tracking-wider">
                MAHJONGKOK
              </h1>
              <p className="font-vt text-2xl text-cafe-ivory/90 mt-2 max-w-lg mx-auto leading-snug">
                Nongkrong di dingklik sambil sruput kopi & main Mahjong Hong Kong 136 kartu bareng{' '}
                <strong className="text-cafe-gold">Pak Budi</strong>,{' '}
                <strong className="text-rose-300">Teh Sari</strong>, dan{' '}
                <strong className="text-emerald-300">Bang Jaka</strong>!
              </p>

              {/* Playful Indonesian Warkop Rank Pill */}
              <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 bg-[#1c1009] border-2 border-cafe-gold/70 px-3 py-1.5">
                <span className="font-pixel text-[8px] text-cafe-ivory/70">PANGKAT TERBAIKMU:</span>
                <span
                  className={`font-pixel text-[9px] px-2 py-0.5 border border-cafe-ink ${titleRank.badgeColor}`}
                >
                  {titleRank.icon} {titleRank.title.toUpperCase()}
                </span>
                <span className="font-vt text-base text-amber-200/80">
                  ({game.bestScore.toLocaleString('id-ID')} Poin)
                </span>
              </div>
            </div>

            {/* Opponent Cast Cards */}
            <div className="grid grid-cols-3 gap-2.5 text-left">
              {[rightBot, topBot, leftBot].map((bot) => (
                <div
                  key={bot.id}
                  className="bg-cafe-feltDark border-2 border-cafe-ink p-2.5 flex flex-col items-center text-center"
                >
                  <AvatarSvg playerId={bot.id} className="w-11 h-11 border-2 border-cafe-ink mb-1.5" />
                  <div className="font-pixel text-[9px] text-cafe-gold">{bot.name}</div>
                  <div className="font-vt text-base text-cafe-ivory/80 leading-tight mt-0.5">
                    {bot.title}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Mode Selector */}
            <div className="bg-[#1f120b] border-2 border-cafe-ink p-3">
              <div className="font-pixel text-[9px] text-cafe-gold mb-2">
                PILIH ATURAN MINIMAL FAAN
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([0, 1, 3] as const).map((faan) => (
                  <button
                    key={faan}
                    type="button"
                    onClick={() => game.updateSettings({ minFaan: faan })}
                    className={`pixel-btn py-2 px-2 font-pixel text-[9px] sm:text-[10px] ${
                      game.settings.minFaan === faan
                        ? 'bg-cafe-gold text-cafe-ink'
                        : 'bg-cafe-woodMid text-cafe-ivory/80'
                    }`}
                  >
                    {faan === 0 ? '0 FAAN (SANTAI)' : faan === 1 ? '1 FAAN (KASUAL)' : '3 FAAN (PRO HK)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Buttons */}
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => game.startNewMatch()}
                className="pixel-btn bg-cafe-emerald text-cafe-ivory px-6 py-3.5 font-pixel text-xs sm:text-sm flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-cafe-gold" />
                MULAI MAIN!
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  setInteractiveTutorialActive(true);
                }}
                className="pixel-btn bg-cafe-gold text-cafe-ink px-5 py-3.5 font-pixel text-xs flex items-center gap-2"
              >
                🎓 TUTORIAL INTERAKTIF
              </button>
              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                className="pixel-btn bg-cafe-woodLight text-cafe-ivory px-5 py-3.5 font-pixel text-xs flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4 text-cafe-gold" />
                PANDUAN & FAAN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP CAFE WOODEN HUD */}
      <header className="shrink-0 h-12 px-2.5 sm:px-4 border-b-4 border-cafe-ink flex items-center justify-between gap-2 bg-cafe-woodMid shadow-md z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={handleRequestExitToMenu}
            className="font-pixel text-[11px] sm:text-xs text-cafe-gold hover:text-yellow-300 tracking-wide shrink-0 flex items-center gap-1.5 cursor-pointer transition-transform active:translate-y-0.5"
            title="Kembali ke Menu Utama"
          >
            <Home className="w-3.5 h-3.5 text-cafe-gold/90" />
            MAHJONGKOK
          </button>
          <div className="hidden md:flex items-center gap-1.5 bg-[#21120a] border-2 border-cafe-ink px-2 py-1">
            <span className="font-pixel text-[8px] text-cafe-gold">
              RONDE {game.roundNumber}
            </span>
            <span className="text-cafe-ivory/40">•</span>
            <span className="font-pixel text-[8px] text-cafe-ivory">
              ANGIN {getWindNameId(game.roundWind).toUpperCase()} ({getWindChar(game.roundWind)})
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-cafe-feltDark border-2 border-cafe-ink px-2 py-1">
            <span className="font-pixel text-[8px] text-emerald-300">
              DINDING: {game.wallCount}
            </span>
          </div>
          <div className="hidden lg:flex items-center bg-[#21120a] border-2 border-cafe-ink px-2 py-1 font-pixel text-[8px] text-amber-200">
            MIN {game.settings.minFaan} FAAN
          </div>
          {game.isAnyPlayerTenpai && game.settings.bgmEnabled && (
            <div
              title="Musik Lo-Fi meningkat karena ada pemain dalam kondisi Tenpai!"
              className="hidden xl:flex items-center gap-1 bg-cafe-crimson/90 border-2 border-cafe-ink px-2 py-1 font-pixel text-[7px] text-cafe-gold animate-pulse"
            >
              <Music className="w-3 h-3" />
              TENPAI!
            </div>
          )}
        </div>

        {/* Quick Toolbar Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => game.updateSettings({ showLabels: !game.settings.showLabels })}
            title="Tampilkan/Sembunyikan Label Angka pada Kartu"
            className={`pixel-btn px-2 py-1.5 font-pixel text-[8px] flex items-center gap-1 ${
              game.settings.showLabels
                ? 'bg-cafe-gold text-cafe-ink'
                : 'bg-[#2b180e] text-cafe-ivory/80'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">LABEL</span>
          </button>
          <button
            type="button"
            onClick={game.sortHumanHandNow}
            title="Rapikan / Sortir Kartu di Tanganmu"
            className="pixel-btn bg-[#2b180e] text-cafe-ivory px-2 py-1.5 font-pixel text-[8px] flex items-center gap-1"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-cafe-gold" />
            <span className="hidden sm:inline">SORTIR</span>
          </button>
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            title="Buka Panduan & Daftar Faan"
            className="pixel-btn bg-cafe-cobalt text-cafe-ivory px-2 py-1.5 font-pixel text-[8px] flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PANDUAN</span>
          </button>
          <button
            type="button"
            onClick={() => setLogOpen((o) => !o)}
            title="Catatan Permainan (Game Log)"
            className="pixel-btn bg-[#2b180e] text-cafe-ivory px-2 py-1.5 font-pixel text-[8px] flex items-center gap-1"
          >
            <ScrollText className="w-3.5 h-3.5 text-cafe-gold" />
            <span className="hidden md:inline">LOG</span>
          </button>
          <button
            type="button"
            onClick={game.toggleAllAudio}
            title={anyAudioOn ? 'Bisukan Semua Audio (BGM & SFX)' : 'Nyalakan Audio (BGM & SFX)'}
            className="pixel-btn bg-[#2b180e] text-cafe-ivory p-1.5"
          >
            {anyAudioOn ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Pengaturan Meja"
            className="pixel-btn bg-[#2b180e] text-cafe-ivory p-1.5"
          >
            <Settings className="w-3.5 h-3.5 text-cafe-gold" />
          </button>
        </div>
      </header>

      {/* MAIN CAFE FELT TABLE ARENA */}
      <main className="flex-1 min-h-0 cafe-felt-bg relative flex flex-col justify-between p-2 sm:p-3 gap-2 overflow-hidden">
        {/* BALATRO-STYLE JUICY CALLOUT STAMP + PIXEL BURST + FLOATING SCORE */}
        <CalloutJuiceOverlay callout={game.callout} />

        {/* TOP OPPONENT: TEH SARI (Seat 2) */}
        <section className="shrink-0 flex flex-col items-center gap-1.5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <SeatHeader
              player={topBot}
              isCurrentTurn={game.currentTurn === 2}
              isDealer={game.dealerId === 2}
              seatPosition="top"
              activeSpeech={game.activeSpeech}
              compact
            />
            {/* Top Bot Concealed Hand Backs */}
            <div className="flex items-center gap-[1px]">
              {topBot.hand.map((t) => (
                <div key={t.id} className="w-5 h-7 sm:w-6 sm:h-8">
                  <TileBackSvg />
                </div>
              ))}
            </div>
            <MeldDisplay melds={topBot.melds} showLabels={game.settings.showLabels} compact />
          </div>
        </section>

        {/* MIDDLE ROW: LEFT BOT (BANG JAKA) + CENTER TABLE + RIGHT BOT (PAK BUDI) */}
        <section className="flex-1 min-h-0 grid grid-cols-[auto_1fr_auto] gap-2 sm:gap-3 items-stretch">
          {/* LEFT BOT: BANG JAKA (Seat 3) */}
          <div className="flex flex-col items-center justify-center gap-2 w-28 sm:w-36 lg:w-44">
            <SeatHeader
              player={leftBot}
              isCurrentTurn={game.currentTurn === 3}
              isDealer={game.dealerId === 3}
              seatPosition="left"
              activeSpeech={game.activeSpeech}
              compact
            />
            <div className="flex flex-wrap justify-center gap-[1px] max-w-[110px]">
              {leftBot.hand.map((t) => (
                <div key={t.id} className="w-6 h-4">
                  <TileBackSvg orientation="horizontal" />
                </div>
              ))}
            </div>
            <MeldDisplay melds={leftBot.melds} showLabels={game.settings.showLabels} compact />
          </div>

          {/* CENTER FELT DISCARD ARENA & TURN COMPASS */}
          <div className="min-h-0 flex flex-col justify-between bg-[#11352d]/85 border-4 border-[#3d2111] shadow-inner p-2 sm:p-3 gap-2 overflow-y-auto pixel-scroll">
            {/* Center Status Bar / Wind Compass */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1a120e]/85 border-2 border-cafe-gold/40 px-3 py-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 bg-cafe-gold animate-pulse" />
                <span className="font-pixel text-[9px] sm:text-[10px] text-cafe-gold">
                  {game.phase === 'waiting_claim'
                    ? 'KESEMPATAN AMBIL KARTU!'
                    : game.currentTurn === 0
                    ? 'GILIRANMU — PILIH KARTU UNTUK BUANG'
                    : `GILIRAN ${game.players[game.currentTurn].name.toUpperCase()}...`}
                </span>
              </div>

              {game.lastDiscard && (
                <div className="flex items-center gap-2">
                  <span className="font-vt text-lg text-cafe-ivory/85">
                    Buangan terakhir ({game.players[game.lastDiscard.playerId].name}):
                  </span>
                  <div className="flex items-center gap-2 bg-cafe-feltDark border-2 border-cafe-gold px-2 py-1 shadow-pixel-sm">
                    <div className="w-8 h-11 sm:w-9 sm:h-12 shrink-0">
                      <TileSvg kind={game.lastDiscard.tile.kind} showLabel={game.settings.showLabels} />
                    </div>
                    <span className="font-pixel text-[9px] sm:text-[10px] text-cafe-gold">
                      {getTileNameId(game.lastDiscard.tile.kind)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 4-Quadrant Discard Rivers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 flex-1 content-start">
              <DiscardRiver
                tiles={topBot.discards}
                label={`Buangan ${topBot.name} (${getWindNameId(topBot.seatWind)})`}
                latestTileId={game.lastDiscard?.tile.id}
                showLabels={game.settings.showLabels}
              />
              <DiscardRiver
                tiles={rightBot.discards}
                label={`Buangan ${rightBot.name} (${getWindNameId(rightBot.seatWind)})`}
                latestTileId={game.lastDiscard?.tile.id}
                showLabels={game.settings.showLabels}
              />
              <DiscardRiver
                tiles={leftBot.discards}
                label={`Buangan ${leftBot.name} (${getWindNameId(leftBot.seatWind)})`}
                latestTileId={game.lastDiscard?.tile.id}
                showLabels={game.settings.showLabels}
              />
              <DiscardRiver
                tiles={human.discards}
                label={`Buangan Kamu (${getWindNameId(human.seatWind)})`}
                latestTileId={game.lastDiscard?.tile.id}
                showLabels={game.settings.showLabels}
              />
            </div>
          </div>

          {/* RIGHT BOT: PAK BUDI (Seat 1) */}
          <div className="flex flex-col items-center justify-center gap-2 w-28 sm:w-36 lg:w-44">
            <SeatHeader
              player={rightBot}
              isCurrentTurn={game.currentTurn === 1}
              isDealer={game.dealerId === 1}
              seatPosition="right"
              activeSpeech={game.activeSpeech}
              compact
            />
            <div className="flex flex-wrap justify-center gap-[1px] max-w-[110px]">
              {rightBot.hand.map((t) => (
                <div key={t.id} className="w-6 h-4">
                  <TileBackSvg orientation="horizontal" />
                </div>
              ))}
            </div>
            <MeldDisplay melds={rightBot.melds} showLabels={game.settings.showLabels} compact />
          </div>
        </section>

        {/* BOTTOM HUMAN AREA: PROFILE + ACTION BAR + TENPAI + SPACIOUS WOODEN RACK */}
        <section className="shrink-0 flex flex-col gap-1.5 pt-0.5">
          {/* Sleek Combined Bar: Human Profile (left) + Dynamic Actions & Tenpai (center) */}
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px] px-1">
            {/* Compact Human Profile & Dynamic Warkop Rank */}
            <div className="shrink-0">
              <SeatHeader
                player={{ ...human, title: `${currentMatchRank.icon} ${currentMatchRank.title}` }}
                isCurrentTurn={game.currentTurn === 0}
                isDealer={game.dealerId === 0}
                compact
              />
            </div>

            {/* Center Dynamic Action Bar & Tenpai Preview Strip */}
            <div className="flex-1 flex flex-wrap items-center justify-center gap-2">
            {/* CLAIMING ACTION BAR (Hu / Kong / Pung / Chow / Skip) */}
            {game.phase === 'waiting_claim' && game.pendingClaim && (
              <div className="flex flex-wrap items-center justify-center gap-2 bg-[#2b180e] border-[3px] border-cafe-gold px-3 py-2 shadow-pixel animate-tile-drop">
                <div className="flex items-center gap-2.5 pr-2.5 border-r-2 border-cafe-ink">
                  <div className="w-9 h-12 sm:w-10 sm:h-[3.4rem] shrink-0">
                    <TileSvg
                      kind={game.pendingClaim.discardedTile.kind}
                      showLabel={game.settings.showLabels}
                    />
                  </div>
                  <div className="font-vt text-xl leading-tight">
                    <div className="text-cafe-gold font-bold">
                      {game.players[game.pendingClaim.discarderId].name} membuang
                    </div>
                    <div>{getTileNameId(game.pendingClaim.discardedTile.kind)}</div>
                  </div>
                </div>

                {game.pendingClaim.canHu && (
                  <button
                    type="button"
                    onClick={() => {
                      setPickingChow(false);
                      game.humanClaimHu();
                    }}
                    className="pixel-btn bg-cafe-gold text-cafe-ink px-3.5 py-2 font-pixel text-[10px] animate-pulse"
                  >
                    ★ Menang (Mahjong/Hu)! ({game.pendingClaim.huEvaluation?.totalFaan} Faan)
                  </button>
                )}

                {game.pendingClaim.canKong && (
                  <button
                    type="button"
                    onClick={() => {
                      setPickingChow(false);
                      game.humanClaimPungOrKong(true);
                    }}
                    className="pixel-btn bg-cafe-crimson text-cafe-ivory px-3 py-2 font-pixel text-[10px]"
                  >
                    Kong (4 Kembar)
                  </button>
                )}

                {game.pendingClaim.canPung && (
                  <button
                    type="button"
                    onClick={() => {
                      setPickingChow(false);
                      game.humanClaimPungOrKong(false);
                    }}
                    className="pixel-btn bg-cafe-emerald text-cafe-ivory px-3 py-2 font-pixel text-[10px]"
                  >
                    Pung (3 Kembar)
                  </button>
                )}

                {game.pendingClaim.chowOptions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleChowButtonClick(game.pendingClaim!.chowOptions)}
                    className="pixel-btn bg-cafe-cobalt text-cafe-ivory px-3 py-2 font-pixel text-[10px]"
                  >
                    Chow (3 Berurutan)
                    {game.pendingClaim.chowOptions.length > 1 ? ' ▾' : ''}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setPickingChow(false);
                    game.humanSkipClaim();
                  }}
                  className="pixel-btn bg-cafe-woodMid text-cafe-ivory px-3 py-2 font-pixel text-[10px]"
                >
                  Lewati (Skip)
                </button>
              </div>
            )}

            {/* MULTI-CHOW PICKER SUB-BAR */}
            {game.phase === 'waiting_claim' &&
              pickingChow &&
              game.pendingClaim &&
              game.pendingClaim.chowOptions.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 bg-[#1a120e] border-2 border-sky-400 px-3 py-1.5">
                  <span className="font-pixel text-[8px] text-sky-300">PILIH URUTAN CHOW:</span>
                  {game.pendingClaim.chowOptions.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setPickingChow(false);
                        game.humanClaimChow(opt);
                      }}
                      className="pixel-btn bg-cafe-feltDark px-2 py-1 flex items-center gap-0.5 hover:bg-cafe-feltLight"
                    >
                      {opt.allKinds.map((k, kIdx) => (
                        <div key={kIdx} className="w-6 h-8">
                          <TileSvg kind={k} showLabel={game.settings.showLabels} />
                        </div>
                      ))}
                    </button>
                  ))}
                </div>
              )}

            {/* HUMAN SELF-TURN ACTIONS (Zimo / Self Kong / Discard button) */}
            {isHumanDiscardTurn && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {game.humanSelfCapabilities.canZimo && (
                  <button
                    type="button"
                    onClick={game.humanCallZimo}
                    className="pixel-btn bg-cafe-gold text-cafe-ink px-4 py-2 font-pixel text-[10px] animate-pulse"
                  >
                    ★ Menang Sendiri (Mahjong/Zimo)! ({game.humanSelfCapabilities.zimoEval?.totalFaan} Faan)
                  </button>
                )}

                {game.humanSelfCapabilities.concealedKongs.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => game.humanCallConcealedKong(kind)}
                    className="pixel-btn bg-cafe-crimson text-cafe-ivory px-3 py-2 font-pixel text-[10px]"
                  >
                    Kong Tertutup ({getTileNameId(kind)})
                  </button>
                ))}

                {game.humanSelfCapabilities.addedKongs.map((item) => (
                  <button
                    key={item.tile.id}
                    type="button"
                    onClick={() => game.humanCallAddedKong(item.tile, item.meldIndex)}
                    className="pixel-btn bg-cafe-crimson text-cafe-ivory px-3 py-2 font-pixel text-[10px]"
                  >
                    Tambah Kong ({getTileNameId(item.tile.kind)})
                  </button>
                ))}

                {selectedTileObj ? (
                  <button
                    type="button"
                    onClick={() => game.humanDiscardTile(selectedTileObj)}
                    className="pixel-btn bg-cafe-gold text-cafe-ink px-4 py-2 font-pixel text-[10px]"
                  >
                    Buang (Discard): {getTileNameId(selectedTileObj.kind)}
                  </button>
                ) : (
                  <div className="bg-[#21120a]/90 border-2 border-cafe-gold/50 px-3 py-1.5 font-vt text-lg text-cafe-gold">
                    Klik kartu 2× (atau pilih lalu klik Buang) untuk membuang 1 kartu!
                  </div>
                )}
              </div>
            )}

            {/* LIVE TENPAI / KARTU TUNGGU HELPER */}
            {game.settings.showTenpaiHint &&
              (previewWaits && previewWaits.length > 0 ? (
                <div className="flex items-center gap-2 bg-[#2b180e] border-2 border-cafe-gold px-2.5 py-1.5 shadow-pixel-sm">
                  <span className="font-pixel text-[8px] text-cafe-gold">
                    ★ BUANG INI → TUNGGU:
                  </span>
                  <div className="flex items-center gap-1">
                    {previewWaits.slice(0, 6).map((k) => (
                      <div key={k} className="w-8 h-11" title={getTileNameId(k)}>
                        <TileSvg kind={k} showLabel={game.settings.showLabels} />
                      </div>
                    ))}
                    {previewWaits.length > 6 && (
                      <span className="font-pixel text-[8px] text-cafe-ivory">
                        +{previewWaits.length - 6}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                game.currentHumanWaits.length > 0 && (
                  <div className="flex items-center gap-2 bg-emerald-950/90 border-2 border-emerald-400 px-2.5 py-1.5 shadow-pixel-sm">
                    <span className="font-pixel text-[8px] text-emerald-300">
                      ★ KARTU TUNGGU (TENPAI):
                    </span>
                    <div className="flex items-center gap-1">
                      {game.currentHumanWaits.slice(0, 6).map((k) => (
                        <div key={k} className="w-8 h-11" title={getTileNameId(k)}>
                          <TileSvg kind={k} showLabel={game.settings.showLabels} />
                        </div>
                      ))}
                    </div>
                  </div>
                )
              ))}
            </div>
          </div>

          {/* HUMAN WOODEN TILE RACK (Full-width responsive tray for Besar/Jumbo tiles + Melds!) */}
          <div className="cafe-wood-bg border-t-4 border-x-4 border-cafe-ink px-2 sm:px-3.5 py-2.5 shadow-pixel flex flex-wrap items-end justify-center gap-y-2.5 gap-x-3 sm:gap-x-4">
            {/* Human Concealed Hand (Balatro staggered idle breathe + 3D hover tilt!) */}
            <div className="flex flex-wrap items-end justify-center gap-0.5 sm:gap-1 py-1">
              {human.hand.map((tile, idx) => (
                <TileButton
                  key={tile.id}
                  tile={tile}
                  handPreset={game.settings.tileSize}
                  showLabel={game.settings.showLabels}
                  interactive={isHumanDiscardTurn}
                  selected={game.selectedTileId === tile.id}
                  isNewDraw={tile.id === game.lastDrawnTileId}
                  hasTenpaiHint={game.discardTenpaiMap.has(tile.id)}
                  idleIndex={idx}
                  onClick={() => handleTileClick(tile)}
                  onDoubleClick={() => handleTileDoubleClick(tile)}
                  onMouseEnter={() => setHoveredTileId(tile.id)}
                  onMouseLeave={() => setHoveredTileId(null)}
                />
              ))}
            </div>

            {/* Human Exposed Melds */}
            {human.melds.length > 0 && (
              <div className="shrink-0 pb-0.5 pl-2 border-l-2 border-cafe-ink/60">
                <MeldDisplay
                  melds={human.melds}
                  showLabels={game.settings.showLabels}
                  sizePreset={game.settings.tileSize}
                />
              </div>
            )}
          </div>
        </section>
      </main>

      {/* MODALS & DRAWERS */}
      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        showLabels={game.settings.showLabels}
      />
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={game.settings}
        onUpdate={game.updateSettings}
        onNewMatch={() => game.startNewMatch()}
        onRequestExitToMenu={handleRequestExitToMenu}
      />
      <GameLogDrawer isOpen={logOpen} onClose={() => setLogOpen(false)} logs={game.logs} />
      <RoundOverModal
        result={game.phase === 'round_over' ? game.roundResult : null}
        players={game.players}
        roundNumber={game.roundNumber}
        showLabels={game.settings.showLabels}
        onNextRound={game.startNextRound}
        onRestartMatch={() => game.startNewMatch()}
        onExitToMenu={handleConfirmExitToMenu}
      />

      {/* EXIT TO MAIN MENU CONFIRMATION MODAL */}
      {exitConfirmOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <div className="pixel-panel w-full max-w-sm bg-[#2b180e] text-cafe-ivory overflow-hidden animate-tile-drop">
            <div className="flex items-center gap-2 px-4 py-3 bg-cafe-crimson border-b-4 border-cafe-ink">
              <AlertTriangle className="w-4 h-4 text-cafe-gold shrink-0" />
              <h3 className="font-pixel text-[11px] text-cafe-gold">KELUAR KE MENU UTAMA?</h3>
            </div>
            <div className="p-4 space-y-4">
              <p className="font-vt text-xl text-cafe-ivory/95 leading-snug">
                Pertandingan yang sedang berjalan belum selesai. Progres ronde & skor meja saat ini
                akan hilang kalau kamu keluar sekarang. Yakin mau kembali ke Menu Utama?
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTick();
                    setExitConfirmOpen(false);
                  }}
                  className="pixel-btn bg-cafe-woodMid text-cafe-ivory px-3.5 py-2 font-pixel text-[9px]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExitToMenu}
                  className="pixel-btn bg-cafe-crimson text-cafe-ivory px-3.5 py-2 font-pixel text-[9px] flex items-center gap-1.5"
                >
                  <Home className="w-3.5 h-3.5 text-cafe-gold" />
                  Ya, Keluar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
