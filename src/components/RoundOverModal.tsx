import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Sparkles, RotateCcw, ArrowRight, Home, Award } from 'lucide-react';
import { getWarkopRank } from '../engine/ranks';
import { faanToPoints } from '../engine/scoring';
import { getTileNameId } from '../engine/tiles';
import { PlayerId, PlayerState, RoundResult } from '../engine/types';
import { soundEngine } from '../utils/sound';
import { AvatarSvg } from './AvatarSvg';
import { MeldDisplay } from './MeldDisplay';
import { TileSvg } from './TileSvg';

interface RoundOverModalProps {
  result: RoundResult | null;
  players: PlayerState[];
  roundNumber: number;
  showLabels: boolean;
  onNextRound: () => void;
  onRestartMatch: () => void;
  onExitToMenu: () => void;
}

const WIN_CONFETTI = Array.from({ length: 34 }, (_, idx) => {
  const colors = ['#f4b41a', '#d62828', '#1e8e5a', '#1d4ed8', '#fdf6e3', '#fb7185'];
  return {
    id: idx,
    left: `${(idx * 2.9 + (idx % 4) * 1.3) % 98}%`,
    size: 7 + (idx % 3) * 4,
    color: colors[idx % colors.length],
    delay: `${(idx % 10) * 0.2}s`,
    duration: `${2.3 + (idx % 5) * 0.45}s`,
  };
});

export const RoundOverModal: React.FC<RoundOverModalProps> = ({
  result,
  players,
  roundNumber,
  showLabels,
  onNextRound,
  onRestartMatch,
  onExitToMenu,
}) => {
  const [revealedCount, setRevealedCount] = useState(0);
  const [tallyDone, setTallyDone] = useState(false);

  const evalData = result?.evaluation;
  const faanItems = useMemo(() => evalData?.faanItems ?? [], [evalData]);

  // Balatro-style escalating score tally sequencer!
  useEffect(() => {
    if (!result || result.type === 'draw' || faanItems.length === 0) {
      setRevealedCount(faanItems.length);
      setTallyDone(true);
      return;
    }

    setRevealedCount(0);
    setTallyDone(false);

    const timers: number[] = [];
    faanItems.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setRevealedCount(idx + 1);
        soundEngine.playTallyTick(idx);
      }, 340 * (idx + 1));
      timers.push(t);
    });

    const finalTimer = window.setTimeout(() => {
      setTallyDone(true);
      soundEngine.playScoreExplode();
    }, 340 * (faanItems.length + 1) + 120);
    timers.push(finalTimer);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [result, faanItems]);

  if (!result) return null;

  const isDraw = result.type === 'draw';
  const winner = result.winnerId !== undefined ? players[result.winnerId] : null;
  const loser = result.loserId !== undefined ? players[result.loserId] : null;

  const visibleItems = faanItems.slice(0, revealedCount);
  const runningFaan = Math.min(
    visibleItems.reduce((sum, item) => sum + item.faan, 0),
    13
  );
  const runningBasePoints = isDraw ? 0 : faanToPoints(runningFaan);
  const finalWinnerGain =
    result.winnerId !== undefined ? result.scoreDeltas[result.winnerId] : 0;

  // Check Warkop rank for Human player (and detect rank-up!)
  const humanAfterScore = players[0].score;
  const humanBeforeScore = humanAfterScore - result.scoreDeltas[0];
  const rankNow = getWarkopRank(humanAfterScore);
  const rankBefore = getWarkopRank(humanBeforeScore);
  const rankedUp = rankNow.minScore > rankBefore.minScore;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      {/* Celebratory Pixel Confetti when someone wins! */}
      {!isDraw &&
        tallyDone &&
        WIN_CONFETTI.map((c) => (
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

      <div className="pixel-panel w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#2b180e] text-cafe-ivory overflow-hidden animate-tile-drop">
        {/* Top Banner */}
        <div
          className={`px-5 py-4 border-b-4 border-cafe-ink flex items-center justify-between gap-3 ${
            isDraw
              ? 'bg-cafe-cobalt'
              : winner?.isHuman
              ? 'bg-gradient-to-r from-[#b87d0b] via-[#f4b41a] to-[#b87d0b] text-cafe-ink'
              : 'bg-cafe-crimson text-cafe-ivory'
          }`}
        >
          <div className="flex items-center gap-3">
            {winner ? (
              <div className="border-2 border-cafe-ink bg-cafe-ink">
                <AvatarSvg playerId={winner.id} className="w-12 h-12" />
              </div>
            ) : (
              <Trophy className="w-10 h-10 text-cafe-gold" />
            )}
            <div>
              <h2 className="font-pixel text-sm sm:text-base tracking-wide">
                {isDraw
                  ? `RONDE ${roundNumber} — SERI (DRAW)!`
                  : winner?.isHuman
                  ? 'SELAMAT! KAMU MENANG (MAHJONG)!'
                  : `${winner?.name.toUpperCase()} MENANG (MAHJONG)!`}
              </h2>
              <p className="font-vt text-xl leading-none mt-1 opacity-95">
                {isDraw
                  ? 'Semua kartu di dinding sudah habis. Bandar tetap bertahan di ronde selanjutnya!'
                  : result.type === 'zimo'
                  ? 'Menang lewat Ambil Sendiri (Zimo) — semua lawan ikut patungan poin!'
                  : `Menang lewat buangan (Hu/Ron) dari ${loser?.name} (${
                      result.winningTile ? getTileNameId(result.winningTile.kind) : ''
                    })`}
              </p>
            </div>
          </div>

          {evalData && (
            <div
              className={`bg-cafe-ink text-cafe-gold px-3 py-2 border-2 border-cafe-ivory text-center shrink-0 transition-transform ${
                tallyDone ? 'scale-105 ring-2 ring-cafe-gold' : ''
              }`}
            >
              <div className="font-pixel text-lg leading-none">{runningFaan}</div>
              <div className="font-pixel text-[8px] mt-1">
                {evalData.isLimit && tallyDone ? 'FAAN (LIMIT!)' : 'FAAN'}
              </div>
            </div>
          )}
        </div>

        {/* Body */}
        <div
          className="flex-1 overflow-y-auto pixel-scroll p-4 sm:p-5 space-y-4"
          onClick={() => {
            if (!tallyDone) {
              setRevealedCount(faanItems.length);
              setTallyDone(true);
              soundEngine.playScoreExplode();
            }
          }}
        >
          {/* Winning Hand Display */}
          {!isDraw && result.winnerHandSnapshot && (
            <div className="bg-cafe-feltDark border-2 border-cafe-ink p-3 space-y-2.5">
              <div className="font-pixel text-[10px] text-cafe-gold flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                SUSUNAN KARTU PEMENANG
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-wrap items-end gap-1">
                  {result.winnerHandSnapshot.map((tile) => {
                    const isWinTile = tile.id === result.winningTile?.id;
                    return (
                      <div
                        key={tile.id}
                        className={`relative w-9 h-12 sm:w-10 sm:h-14 ${
                          isWinTile ? 'ring-2 ring-cafe-gold -translate-y-1.5 ml-1.5' : ''
                        }`}
                      >
                        <TileSvg kind={tile.kind} showLabel={showLabels} />
                        {isWinTile && (
                          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-cafe-crimson text-cafe-ivory font-pixel text-[6px] px-1 border border-cafe-ink">
                            HU!
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {result.winnerMeldsSnapshot && result.winnerMeldsSnapshot.length > 0 && (
                  <MeldDisplay melds={result.winnerMeldsSnapshot} showLabels={showLabels} />
                )}
              </div>
            </div>
          )}

          {/* Balatro-Style Animated Score Tally! */}
          {evalData && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[10px] text-cafe-gold">
                  HITUNGAN KOMBO FAAN (BALATRO TALLY)
                </span>
                {!tallyDone && (
                  <span className="font-vt text-base text-cafe-ivory/65">
                    (Klik untuk percepat)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visibleItems.map((item) => (
                  <div
                    key={item.id}
                    className="pixel-panel-ivory px-3 py-2 flex items-center justify-between gap-2 animate-tally-pop"
                  >
                    <div>
                      <div className="font-pixel text-[10px] text-cafe-ink">{item.nameId}</div>
                      <div className="font-vt text-base text-cafe-woodLight leading-tight">
                        {item.nameEn}
                      </div>
                    </div>
                    <span className="font-pixel text-[10px] bg-cafe-crimson text-cafe-gold px-2 py-1 border-2 border-cafe-ink shrink-0">
                      +{item.faan} FAAN
                    </span>
                  </div>
                ))}
              </div>

              {/* Multiplying Score Chip Bar */}
              <div className="bg-[#1a120e] border-2 border-cafe-gold p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-pixel text-[9px] sm:text-[10px]">
                  <span className="bg-cafe-cobalt text-cafe-ivory px-2.5 py-1 border border-cafe-ink">
                    {runningFaan} FAAN
                  </span>
                  <span className="text-cafe-gold">→</span>
                  <span className="bg-cafe-crimson text-cafe-gold px-2.5 py-1 border border-cafe-ink">
                    DASAR {runningBasePoints} POIN
                  </span>
                  {result.type === 'zimo' && (
                    <>
                      <span className="text-cafe-gold">×</span>
                      <span className="bg-cafe-emerald text-cafe-ivory px-2.5 py-1 border border-cafe-ink">
                        1.5× ZIMO
                      </span>
                    </>
                  )}
                </div>
                <div
                  className={`font-pixel text-xs sm:text-sm px-3 py-1.5 border-2 border-cafe-ink transition-all ${
                    tallyDone
                      ? 'bg-cafe-gold text-cafe-ink scale-105 shadow-pixel-sm'
                      : 'bg-cafe-woodMid text-cafe-ivory/80'
                  }`}
                >
                  {tallyDone
                    ? `TOTAL +${finalWinnerGain.toLocaleString('id-ID')} POIN!`
                    : 'MENGHITUNG...'}
                </div>
              </div>
            </div>
          )}

          {/* Player Warkop Rank Banner */}
          <div className="bg-[#1f120b] border-2 border-cafe-gold/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-cafe-gold shrink-0" />
              <span className="font-pixel text-[9px] text-cafe-ivory/85">PANGKAT WARKOPMU:</span>
              <span
                className={`font-pixel text-[9px] px-2 py-1 border border-cafe-ink ${rankNow.badgeColor}`}
              >
                {rankNow.icon} {rankNow.title.toUpperCase()}
              </span>
            </div>
            {rankedUp ? (
              <span className="font-pixel text-[8px] bg-cafe-gold text-cafe-ink px-2 py-0.5 border border-cafe-ink animate-bounce">
                ★ NAIK PANGKAT!
              </span>
            ) : (
              <span className="font-vt text-base text-cafe-ivory/70">{rankNow.subtitle}</span>
            )}
          </div>

          {/* Scoreboard / Point Transfer */}
          <div className="space-y-2">
            <div className="font-pixel text-[10px] text-cafe-gold">
              PEROLEHAN POIN MEJA (RONDE {roundNumber})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([0, 1, 2, 3] as PlayerId[]).map((pid) => {
                const p = players[pid];
                const delta = result.scoreDeltas[pid];
                return (
                  <div
                    key={pid}
                    className={`border-2 border-cafe-ink p-2.5 flex flex-col items-center text-center ${
                      pid === result.winnerId
                        ? 'bg-[#3d2b12] ring-2 ring-cafe-gold'
                        : 'bg-[#1c110b]'
                    }`}
                  >
                    <AvatarSvg playerId={pid} className="w-10 h-10 border border-cafe-ink mb-1" />
                    <div className="font-pixel text-[9px] text-cafe-ivory">{p.name}</div>
                    <div className="font-pixel text-xs text-cafe-gold mt-1">
                      {p.score.toLocaleString('id-ID')}
                    </div>
                    <div
                      className={`font-pixel text-[9px] mt-0.5 ${
                        delta > 0
                          ? 'text-emerald-400'
                          : delta < 0
                          ? 'text-rose-400'
                          : 'text-cafe-ivory/60'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '±0'} Poin
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-[#21120a] border-t-4 border-cafe-ink flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExitToMenu}
              className="pixel-btn bg-cafe-woodLight text-cafe-ivory px-3 py-2 font-pixel text-[10px] flex items-center gap-2"
            >
              <Home className="w-3.5 h-3.5 text-cafe-gold" />
              Menu Utama
            </button>
            <button
              type="button"
              onClick={onRestartMatch}
              className="pixel-btn bg-cafe-woodMid text-cafe-ivory px-3 py-2 font-pixel text-[10px] flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Main Lagi
            </button>
          </div>
          <button
            type="button"
            onClick={onNextRound}
            className="pixel-btn bg-cafe-emerald text-cafe-ivory px-5 py-2.5 font-pixel text-xs flex items-center gap-2"
          >
            Lanjut Ronde {roundNumber + 1}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
