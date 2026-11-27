import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { chooseBotClaim, chooseBotDiscard, chooseBotSelfAction, getBotLine } from '../engine/ai';
import {
  canExposedKongTile,
  canPungTile,
  getPossibleAddedKongs,
  getPossibleChows,
  getPossibleConcealedKongs,
  getWaitingTileKinds,
} from '../engine/handEvaluator';
import { evaluateWinningHand } from '../engine/scoring';
import { loadBestScore, saveBestScoreIfHigher } from '../engine/ranks';
import {
  WIND_ORDER,
  createDeck,
  getTileNameId,
  getWindNameId,
  shuffleDeck,
  sortTiles,
} from '../engine/tiles';
import {
  ActiveSpeech,
  CalloutBanner,
  ChowOption,
  GamePhase,
  GameSettings,
  LogEntry,
  PendingHumanClaim,
  PlayerId,
  PlayerState,
  RoundResult,
  Tile,
  TileKind,
  WindValue,
} from '../engine/types';
import { soundEngine, VoiceCue } from '../utils/sound';

const INITIAL_SETTINGS: GameSettings = {
  minFaan: 0,
  tileSize: 'large',
  showLabels: true,
  showTenpaiHint: true,
  botSpeed: 'normal',
  soundEnabled: true,
  sfxVolume: 0.8,
  bgmEnabled: true,
  bgmVolume: 0.42,
  crtEnabled: true,
  autoSort: true,
};

function createInitialPlayers(dealerId: PlayerId, scores?: Record<PlayerId, number>): PlayerState[] {
  const seatWindFor = (id: PlayerId): WindValue => {
    const offset = (id - dealerId + 4) % 4;
    return WIND_ORDER[offset];
  };

  return [
    {
      id: 0,
      name: 'Kamu',
      title: 'Tamu Kehormatan',
      bio: 'Pemain utama di Kafe Mahjongkok!',
      isHuman: true,
      seatWind: seatWindFor(0),
      hand: [],
      melds: [],
      discards: [],
      score: scores ? scores[0] : 1000,
      speechKey: 0,
    },
    {
      id: 1,
      name: 'Pak Budi',
      title: 'Hati-hati & Taktis',
      bio: 'Bapak-bapak santai yang jarang buang kartu bahaya.',
      isHuman: false,
      personality: 'defensive',
      seatWind: seatWindFor(1),
      hand: [],
      melds: [],
      discards: [],
      score: scores ? scores[1] : 1000,
      speechKey: 0,
    },
    {
      id: 2,
      name: 'Teh Sari',
      title: 'Cepat & Agresif',
      bio: 'Hobi Pung & Chow cepat biar keburu menang duluan!',
      isHuman: false,
      personality: 'aggressive',
      seatWind: seatWindFor(2),
      hand: [],
      melds: [],
      discards: [],
      score: scores ? scores[2] : 1000,
      speechKey: 0,
    },
    {
      id: 3,
      name: 'Bang Jaka',
      title: 'Pemburu Faan Tinggi',
      bio: 'Suka ngincer Satu Jenis (Flush) & Naga buat poin gede.',
      isHuman: false,
      personality: 'high_faan',
      seatWind: seatWindFor(3),
      hand: [],
      melds: [],
      discards: [],
      score: scores ? scores[3] : 1000,
      speechKey: 0,
    },
  ];
}

function getNextPlayer(id: PlayerId): PlayerId {
  return ((id + 1) % 4) as PlayerId;
}

export function useMahjongGame() {
  const [settings, setSettings] = useState<GameSettings>(INITIAL_SETTINGS);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [players, setPlayers] = useState<PlayerState[]>(() => createInitialPlayers(0));
  const [wall, setWall] = useState<Tile[]>([]);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [roundWindIndex, setRoundWindIndex] = useState<number>(0);
  const [dealerId, setDealerId] = useState<PlayerId>(0);
  const [currentTurn, setCurrentTurn] = useState<PlayerId>(0);
  const [lastDrawnTileId, setLastDrawnTileId] = useState<string | null>(null);
  const [lastDiscard, setLastDiscard] = useState<{ tile: Tile; playerId: PlayerId } | null>(null);
  const [justKonged, setJustKonged] = useState<boolean>(false);
  const [pendingClaim, setPendingClaim] = useState<PendingHumanClaim | null>(null);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [callout, setCallout] = useState<CalloutBanner | null>(null);
  const [activeSpeech, setActiveSpeech] = useState<ActiveSpeech | null>(null);
  const [shakeLevel, setShakeLevel] = useState<'none' | 'micro' | 'big'>('none');
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);

  const logIdRef = useRef(1);
  const calloutIdRef = useRef(1);
  const speechIdRef = useRef(1);
  const speechFadeTimerRef = useRef<number | null>(null);
  const speechClearTimerRef = useRef<number | null>(null);
  const activeSpeechRef = useRef<ActiveSpeech | null>(null);
  const lastIdleBanterAtRef = useRef<number>(0);
  const lastTenpaiAnnouncedRef = useRef(false);
  const roundWind: WindValue = WIND_ORDER[roundWindIndex % 4];

  useEffect(() => {
    activeSpeechRef.current = activeSpeech;
  }, [activeSpeech]);

  useEffect(() => {
    soundEngine.configure({
      sfxEnabled: settings.soundEnabled,
      sfxVolume: settings.sfxVolume,
      bgmEnabled: settings.bgmEnabled,
      bgmVolume: settings.bgmVolume,
    });
  }, [settings.soundEnabled, settings.sfxVolume, settings.bgmEnabled, settings.bgmVolume]);

  const addLog = useCallback((text: string, type: LogEntry['type'] = 'info') => {
    const id = logIdRef.current++;
    setLogs((prev) => [{ id, text, type }, ...prev].slice(0, 80));
  }, []);

  const triggerCallout = useCallback(
    (
      text: string,
      subtext: string,
      color: CalloutBanner['color'],
      options?: { chipText?: string; intensity?: 'normal' | 'big' }
    ) => {
      const id = calloutIdRef.current++;
      const intensity = options?.intensity ?? 'normal';
      setCallout({
        id,
        text,
        subtext,
        chipText: options?.chipText,
        color,
        intensity,
      });

      setShakeLevel(intensity === 'big' ? 'big' : 'micro');
      window.setTimeout(
        () => setShakeLevel('none'),
        intensity === 'big' ? 920 : 280
      );

      window.setTimeout(() => {
        setCallout((curr) => (curr?.id === id ? null : curr));
      }, intensity === 'big' ? 1750 : 1400);
    },
    []
  );

  const clearBotSpeech = useCallback(() => {
    if (speechFadeTimerRef.current !== null) {
      window.clearTimeout(speechFadeTimerRef.current);
      speechFadeTimerRef.current = null;
    }
    if (speechClearTimerRef.current !== null) {
      window.clearTimeout(speechClearTimerRef.current);
      speechClearTimerRef.current = null;
    }
    setActiveSpeech(null);
  }, []);

  /** Single-speaker bot speech bubble with smooth auto-dismiss (~4s) + procedural voice! */
  const setBotSpeech = useCallback((botId: PlayerId, line: string, cue: VoiceCue = 'mumble') => {
    if (botId === 0) return;
    if (speechFadeTimerRef.current !== null) {
      window.clearTimeout(speechFadeTimerRef.current);
    }
    if (speechClearTimerRef.current !== null) {
      window.clearTimeout(speechClearTimerRef.current);
    }
    const id = speechIdRef.current++;
    setActiveSpeech({ id, playerId: botId, text: line, fading: false });
    soundEngine.playCharacterVoice(botId, cue);

    speechFadeTimerRef.current = window.setTimeout(() => {
      setActiveSpeech((curr) => (curr?.id === id ? { ...curr, fading: true } : curr));
    }, 3600);

    speechClearTimerRef.current = window.setTimeout(() => {
      setActiveSpeech((curr) => (curr?.id === id ? null : curr));
    }, 4150);
  }, []);

  useEffect(() => {
    return () => {
      if (speechFadeTimerRef.current !== null) window.clearTimeout(speechFadeTimerRef.current);
      if (speechClearTimerRef.current !== null) window.clearTimeout(speechClearTimerRef.current);
    };
  }, []);

  const dealRound = useCallback(
    (
      nextDealer: PlayerId,
      nextRoundNum: number,
      nextWindIdx: number,
      existingScores?: Record<PlayerId, number>
    ) => {
      const shuffled = shuffleDeck(createDeck());
      const freshPlayers = createInitialPlayers(nextDealer, existingScores);

      let cursor = 0;
      for (let i = 0; i < 4; i++) {
        const count = i === nextDealer ? 14 : 13;
        const dealt = shuffled.slice(cursor, cursor + count);
        cursor += count;
        freshPlayers[i].hand = sortTiles(dealt);
      }

      const remainingWall = shuffled.slice(cursor);
      const dealerLastTile = freshPlayers[nextDealer].hand[freshPlayers[nextDealer].hand.length - 1];

      setPlayers(freshPlayers);
      setWall(remainingWall);
      setDealerId(nextDealer);
      setRoundNumber(nextRoundNum);
      setRoundWindIndex(nextWindIdx);
      setCurrentTurn(nextDealer);
      setLastDrawnTileId(nextDealer === 0 ? dealerLastTile.id : null);
      setLastDiscard(null);
      setPendingClaim(null);
      setSelectedTileId(null);
      setJustKonged(false);
      setRoundResult(null);
      setPhase('playing_discard');

      // Pick ONE bot to welcome the table at round start (never all 3 talking at once!)
      const greeter = ([1, 2, 3] as PlayerId[])[(nextRoundNum - 1) % 3];
      setBotSpeech(greeter, getBotLine(greeter, 'greeting'));

      const windLabel = getWindNameId(WIND_ORDER[nextWindIdx % 4]);
      addLog(
        `--- Ronde ${nextRoundNum} (Angin ${windLabel}) dimulai! Bandar: ${freshPlayers[nextDealer].name} ---`,
        'system'
      );
      soundEngine.playClack(1.1);
    },
    [addLog, setBotSpeech]
  );

  const startNewMatch = useCallback(
    (overrideSettings?: Partial<GameSettings>) => {
      if (overrideSettings) {
        setSettings((prev) => ({ ...prev, ...overrideSettings }));
      }
      setLogs([]);
      dealRound(0, 1, 0);
    },
    [dealRound]
  );

  const exitToMenu = useCallback(() => {
    clearBotSpeech();
    setPhase('menu');
    setPendingClaim(null);
    setSelectedTileId(null);
    setCallout(null);
    setRoundResult(null);
    setLastDiscard(null);
    setLastDrawnTileId(null);
    setJustKonged(false);
    soundEngine.playTick();
  }, [clearBotSpeech]);

  const startNextRound = useCallback(() => {
    const scoreMap: Record<PlayerId, number> = {
      0: players[0].score,
      1: players[1].score,
      2: players[2].score,
      3: players[3].score,
    };

    // In HK Mahjong, if Dealer wins or Draw, Dealer keeps seat; otherwise rotates counter-clockwise
    const dealerStays =
      roundResult?.type === 'draw' || roundResult?.winnerId === dealerId;
    const nextDealer = dealerStays ? dealerId : getNextPlayer(dealerId);
    const wrappedWind = !dealerStays && nextDealer === 0 ? (roundWindIndex + 1) % 4 : roundWindIndex;

    dealRound(nextDealer, roundNumber + 1, wrappedWind, scoreMap);
  }, [players, roundResult, dealerId, roundWindIndex, roundNumber, dealRound]);

  const finishWithWin = useCallback(
    (
      winnerId: PlayerId,
      winType: 'zimo' | 'ron',
      winningTile: Tile,
      currentPlayers: PlayerState[],
      loserId?: PlayerId,
      isLastTile = false,
      isAfterKong = false
    ) => {
      const winner = currentPlayers[winnerId];
      const concealedForEval =
        winType === 'ron' ? [...winner.hand, winningTile] : [...winner.hand];
      const evaluation = evaluateWinningHand(concealedForEval, winner.melds, {
        isSelfDraw: winType === 'zimo',
        roundWind,
        seatWind: winner.seatWind,
        isLastTile,
        isAfterKong,
        winningTileKind: winningTile.kind,
      });

      const deltas: Record<PlayerId, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
      if (winType === 'zimo') {
        const eachPay = Math.ceil(evaluation.basePoints / 2);
        ([0, 1, 2, 3] as PlayerId[]).forEach((pid) => {
          if (pid === winnerId) deltas[pid] = eachPay * 3;
          else deltas[pid] = -eachPay;
        });
      } else if (loserId !== undefined) {
        deltas[winnerId] = evaluation.basePoints;
        deltas[loserId] = -evaluation.basePoints;
      }

      const updatedPlayers = currentPlayers.map((p) => ({
        ...p,
        score: p.score + deltas[p.id],
      }));

      setPlayers(updatedPlayers);
      setBestScore(saveBestScoreIfHigher(updatedPlayers[0].score));
      setPendingClaim(null);
      setPhase('round_over');
      soundEngine.playWinFanfare();
      if (!winner.isHuman) {
        setBotSpeech(winnerId, getBotLine(winnerId, 'hu'), 'laugh');
      } else {
        clearBotSpeech();
      }

      const winTitle =
        winType === 'zimo' ? 'MAHJONG! (AMBIL SENDIRI)' : 'MAHJONG! (HU)';
      triggerCallout(
        winTitle,
        `${winner.name} menang • ${evaluation.totalFaan} Faan!`,
        'gold',
        {
          chipText: `+${deltas[winnerId].toLocaleString('id-ID')} POIN!`,
          intensity: 'big',
        }
      );

      addLog(
        `🎉 ${winner.name} MENANG (${winType === 'zimo' ? 'Zimo / Ambil Sendiri' : `Hu dari buangan ${currentPlayers[loserId!].name}`}) dengan ${evaluation.totalFaan} Faan (+${deltas[winnerId]} Poin)!`,
        'win'
      );

      setRoundResult({
        type: winType,
        winnerId,
        loserId,
        winningTile,
        evaluation,
        scoreDeltas: deltas,
        winnerHandSnapshot: sortTiles(concealedForEval),
        winnerMeldsSnapshot: [...winner.melds],
      });
    },
    [roundWind, addLog, triggerCallout]
  );

  const finishWithDraw = useCallback(
    (currentPlayers: PlayerState[]) => {
      setPendingClaim(null);
      setPhase('round_over');
      triggerCallout('SERI! (DRAW)', 'Kartu dinding habis — tidak ada pemenang', 'cobalt');
      addLog('Dinding kartu habis! Ronde berakhir Seri (Huang Zhuang).', 'system');
      setRoundResult({
        type: 'draw',
        scoreDeltas: { 0: 0, 1: 0, 2: 0, 3: 0 },
      });
      setPlayers(currentPlayers);
    },
    [addLog, triggerCallout]
  );

  /** Resolves bot claims or advances turn after a discard (once human has declined or wasn't eligible) */
  const resolveAfterHumanDeclined = useCallback(
    (
      discardedTile: Tile,
      discarderId: PlayerId,
      currentPlayers: PlayerState[],
      currentWall: Tile[]
    ) => {
      const nextSeat = getNextPlayer(discarderId);
      const isLastTile = currentWall.length === 0;

      // Check bot claims in priority order: Hu > Kong/Pung > Chow
      const botOrder: PlayerId[] = [
        getNextPlayer(discarderId),
        getNextPlayer(getNextPlayer(discarderId)),
        getNextPlayer(getNextPlayer(getNextPlayer(discarderId))),
      ].filter((id) => id !== 0 && id !== discarderId);

      // 1. Check Bot Hu
      for (const bid of botOrder) {
        const decision = chooseBotClaim(
          currentPlayers[bid],
          discardedTile,
          bid === nextSeat,
          roundWind,
          settings.minFaan,
          isLastTile
        );
        if (decision.action === 'hu') {
          // Remove tile from discarder's discard river since it was claimed
          const cleaned = currentPlayers.map((p) =>
            p.id === discarderId
              ? { ...p, discards: p.discards.filter((t) => t.id !== discardedTile.id) }
              : p
          );
          finishWithWin(bid, 'ron', discardedTile, cleaned, discarderId, isLastTile, false);
          return;
        }
      }

      // 2. Check Bot Kong or Pung
      for (const bid of botOrder) {
        const decision = chooseBotClaim(
          currentPlayers[bid],
          discardedTile,
          bid === nextSeat,
          roundWind,
          settings.minFaan,
          isLastTile
        );
        if (decision.action === 'kong' || decision.action === 'pung') {
          const isKong = decision.action === 'kong';
          const needCount = isKong ? 3 : 2;
          const matching = currentPlayers[bid].hand
            .filter((t) => t.kind === discardedTile.kind)
            .slice(0, needCount);
          const matchingIds = new Set(matching.map((t) => t.id));

          const updated = currentPlayers.map((p) => {
            if (p.id === discarderId) {
              return {
                ...p,
                discards: p.discards.filter((t) => t.id !== discardedTile.id),
              };
            }
            if (p.id === bid) {
              return {
                ...p,
                hand: sortTiles(p.hand.filter((t) => !matchingIds.has(t.id))),
                melds: [
                  ...p.melds,
                  {
                    type: isKong ? ('kong_exposed' as const) : ('pung' as const),
                    tiles: [...matching, discardedTile],
                    fromPlayer: discarderId,
                    claimedTileId: discardedTile.id,
                  },
                ],
              };
            }
            return p;
          });

          setPlayers(updated);
          setLastDiscard(null);
          setCurrentTurn(bid);
          setBotSpeech(bid, getBotLine(bid, isKong ? 'kong' : 'pung'), 'hype');
          soundEngine.playClaim(isKong ? 'kong' : 'pung');
          triggerCallout(
            isKong ? 'KONG!' : 'PUNG!',
            `${currentPlayers[bid].name} mengambil ${getTileNameId(discardedTile.kind)}`,
            isKong ? 'crimson' : 'emerald',
            { chipText: isKong ? '4 KEMBAR +1 KARTU!' : '3 KEMBAR!' }
          );
          addLog(
            `${currentPlayers[bid].name} memanggil ${isKong ? 'Kong (4 Kembar)' : 'Pung (3 Kembar)'} pada ${getTileNameId(discardedTile.kind)}!`,
            'claim'
          );

          if (isKong) {
            setJustKonged(true);
            setPhase('playing_draw');
          } else {
            setJustKonged(false);
            setPhase('playing_discard');
          }
          return;
        }
      }

      // 3. Check Bot Chow (only nextSeat if nextSeat is a bot)
      if (nextSeat !== 0) {
        const decision = chooseBotClaim(
          currentPlayers[nextSeat],
          discardedTile,
          true,
          roundWind,
          settings.minFaan,
          isLastTile
        );
        if (decision.action === 'chow') {
          const usedIds = new Set(decision.option.handTiles.map((t) => t.id));
          const meldTiles = sortTiles([...decision.option.handTiles, discardedTile]);

          const updated = currentPlayers.map((p) => {
            if (p.id === discarderId) {
              return {
                ...p,
                discards: p.discards.filter((t) => t.id !== discardedTile.id),
              };
            }
            if (p.id === nextSeat) {
              return {
                ...p,
                hand: sortTiles(p.hand.filter((t) => !usedIds.has(t.id))),
                melds: [
                  ...p.melds,
                  {
                    type: 'chow' as const,
                    tiles: meldTiles,
                    fromPlayer: discarderId,
                    claimedTileId: discardedTile.id,
                  },
                ],
              };
            }
            return p;
          });

          setPlayers(updated);
          setLastDiscard(null);
          setCurrentTurn(nextSeat);
          setJustKonged(false);
          setBotSpeech(nextSeat, getBotLine(nextSeat, 'chow'), 'hype');
          soundEngine.playClaim('chow');
          triggerCallout(
            'CHOW!',
            `${currentPlayers[nextSeat].name} menyusun urutan ${getTileNameId(discardedTile.kind)}`,
            'cobalt',
            { chipText: 'URUTAN 3 KARTU!' }
          );
          addLog(
            `${currentPlayers[nextSeat].name} memanggil Chow (3 Berurutan) dengan ${getTileNameId(discardedTile.kind)}!`,
            'claim'
          );
          setPhase('playing_discard');
          return;
        }
      }

      // 4. Nobody claimed — check empty wall or advance to next player's draw!
      if (currentWall.length === 0) {
        finishWithDraw(currentPlayers);
        return;
      }

      setCurrentTurn(nextSeat);
      setJustKonged(false);
      setPhase('playing_draw');
    },
    [roundWind, settings.minFaan, finishWithWin, finishWithDraw, addLog, triggerCallout]
  );

  /** Handles any player discarding a tile */
  const executeDiscard = useCallback(
    (playerId: PlayerId, tile: Tile) => {
      const updatedPlayers = players.map((p) => {
        if (p.id !== playerId) return p;
        const remaining = p.hand.filter((t) => t.id !== tile.id);
        return {
          ...p,
          hand: p.isHuman && !settings.autoSort ? remaining : sortTiles(remaining),
          discards: [...p.discards, tile],
        };
      });

      setPlayers(updatedPlayers);
      setLastDiscard({ tile, playerId });
      setLastDrawnTileId(null);
      setSelectedTileId(null);
      setJustKonged(false);
      soundEngine.playClack(playerId === 0 ? 1.0 : 0.92);

      addLog(
        `${updatedPlayers[playerId].name} membuang ${getTileNameId(tile.kind)}.`,
        'action'
      );

      // Check if Human (seat 0) can claim this discard!
      if (playerId !== 0) {
        const human = updatedPlayers[0];
        const isHumanNext = getNextPlayer(playerId) === 0;
        const isLastTile = wall.length === 0;

        const huEval = evaluateWinningHand([...human.hand, tile], human.melds, {
          isSelfDraw: false,
          roundWind,
          seatWind: human.seatWind,
          isLastTile,
          winningTileKind: tile.kind,
        });
        const canHu = huEval.canWin && huEval.totalFaan >= settings.minFaan;
        const canKong = canExposedKongTile(human.hand, tile) && wall.length > 0;
        const canPung = canPungTile(human.hand, tile);
        const chowOptions = isHumanNext ? getPossibleChows(human.hand, tile) : [];

        if (canHu || canKong || canPung || chowOptions.length > 0) {
          setPendingClaim({
            discardedTile: tile,
            discarderId: playerId,
            canHu,
            huEvaluation: canHu ? huEval : undefined,
            canKong,
            canPung,
            chowOptions,
          });
          setPhase('waiting_claim');
          soundEngine.playTick();
          return;
        }
      }

      // Otherwise immediately let bots evaluate claims or move to next turn
      resolveAfterHumanDeclined(tile, playerId, updatedPlayers, wall);
    },
    [
      players,
      wall,
      roundWind,
      settings.minFaan,
      settings.autoSort,
      addLog,
      resolveAfterHumanDeclined,
    ]
  );

  // Human actions
  const humanDiscardTile = useCallback(
    (tile: Tile) => {
      if (phase !== 'playing_discard' || currentTurn !== 0) return;
      executeDiscard(0, tile);
    },
    [phase, currentTurn, executeDiscard]
  );

  const humanCallZimo = useCallback(() => {
    if (phase !== 'playing_discard' || currentTurn !== 0) return;
    const human = players[0];
    const winningTile =
      human.hand.find((t) => t.id === lastDrawnTileId) ?? human.hand[human.hand.length - 1];
    if (!winningTile) return;
    finishWithWin(0, 'zimo', winningTile, players, undefined, wall.length === 0, justKonged);
  }, [phase, currentTurn, players, lastDrawnTileId, wall.length, justKonged, finishWithWin]);

  const humanCallConcealedKong = useCallback(
    (kind: TileKind) => {
      if (phase !== 'playing_discard' || currentTurn !== 0 || wall.length === 0) return;
      const human = players[0];
      const matching = human.hand.filter((t) => t.kind === kind);
      if (matching.length !== 4) return;

      const updated = players.map((p) =>
        p.id === 0
          ? {
              ...p,
              hand: p.hand.filter((t) => t.kind !== kind),
              melds: [
                ...p.melds,
                { type: 'kong_concealed' as const, tiles: matching },
              ],
            }
          : p
      );
      setPlayers(updated);
      setJustKonged(true);
      soundEngine.playClaim('kong');
      triggerCallout('KONG TERTUTUP!', `Kamu menyusun 4x ${getTileNameId(kind)}`, 'crimson');
      addLog(`Kamu memanggil Kong Tertutup (${getTileNameId(kind)}) dan mengambil kartu pengganti!`, 'claim');
      setPhase('playing_draw');
    },
    [phase, currentTurn, wall.length, players, triggerCallout, addLog]
  );

  const humanCallAddedKong = useCallback(
    (tile: Tile, meldIndex: number) => {
      if (phase !== 'playing_discard' || currentTurn !== 0 || wall.length === 0) return;
      const updated = players.map((p) => {
        if (p.id !== 0) return p;
        const newMelds = p.melds.map((m, idx) =>
          idx === meldIndex
            ? { ...m, type: 'kong_exposed' as const, tiles: [...m.tiles, tile] }
            : m
        );
        return {
          ...p,
          hand: p.hand.filter((t) => t.id !== tile.id),
          melds: newMelds,
        };
      });
      setPlayers(updated);
      setJustKonged(true);
      soundEngine.playClaim('kong');
      triggerCallout('TAMBAH KONG!', `Kamu melengkapi Kong ${getTileNameId(tile.kind)}`, 'crimson');
      addLog(`Kamu menambah Kong (${getTileNameId(tile.kind)}) dan mengambil kartu pengganti!`, 'claim');
      setPhase('playing_draw');
    },
    [phase, currentTurn, wall.length, players, triggerCallout, addLog]
  );

  const humanClaimHu = useCallback(() => {
    if (phase !== 'waiting_claim' || !pendingClaim || !pendingClaim.canHu) return;
    const { discardedTile, discarderId } = pendingClaim;
    const cleaned = players.map((p) =>
      p.id === discarderId
        ? { ...p, discards: p.discards.filter((t) => t.id !== discardedTile.id) }
        : p
    );
    finishWithWin(0, 'ron', discardedTile, cleaned, discarderId, wall.length === 0, false);
  }, [phase, pendingClaim, players, wall.length, finishWithWin]);

  const humanClaimPungOrKong = useCallback(
    (isKong: boolean) => {
      if (phase !== 'waiting_claim' || !pendingClaim) return;
      const { discardedTile, discarderId } = pendingClaim;
      const needCount = isKong ? 3 : 2;
      const matching = players[0].hand
        .filter((t) => t.kind === discardedTile.kind)
        .slice(0, needCount);
      if (matching.length < needCount) return;
      const matchingIds = new Set(matching.map((t) => t.id));

      const updated = players.map((p) => {
        if (p.id === discarderId) {
          return {
            ...p,
            discards: p.discards.filter((t) => t.id !== discardedTile.id),
          };
        }
        if (p.id === 0) {
          const rest = p.hand.filter((t) => !matchingIds.has(t.id));
          return {
            ...p,
            hand: settings.autoSort ? sortTiles(rest) : rest,
            melds: [
              ...p.melds,
              {
                type: isKong ? ('kong_exposed' as const) : ('pung' as const),
                tiles: [...matching, discardedTile],
                fromPlayer: discarderId,
                claimedTileId: discardedTile.id,
              },
            ],
          };
        }
        return p;
      });

      setPlayers(updated);
      setPendingClaim(null);
      setLastDiscard(null);
      setCurrentTurn(0);
      if (discarderId !== 0) {
        setBotSpeech(discarderId, getBotLine(discarderId, 'stolen'), 'shock');
      }
      soundEngine.playClaim(isKong ? 'kong' : 'pung');
      triggerCallout(
        isKong ? 'KONG!' : 'PUNG!',
        `Kamu mengambil ${getTileNameId(discardedTile.kind)}`,
        isKong ? 'crimson' : 'emerald',
        { chipText: isKong ? '4 KEMBAR +1 KARTU!' : '3 KEMBAR!' }
      );
      addLog(
        `Kamu memanggil ${isKong ? 'Kong (4 Kembar)' : 'Pung (3 Kembar)'} pada ${getTileNameId(discardedTile.kind)}!`,
        'claim'
      );

      if (isKong) {
        setJustKonged(true);
        setPhase('playing_draw');
      } else {
        setJustKonged(false);
        setPhase('playing_discard');
      }
    },
    [phase, pendingClaim, players, settings.autoSort, triggerCallout, addLog]
  );

  const humanClaimChow = useCallback(
    (option: ChowOption) => {
      if (phase !== 'waiting_claim' || !pendingClaim) return;
      const { discardedTile, discarderId } = pendingClaim;
      const usedIds = new Set(option.handTiles.map((t) => t.id));
      const meldTiles = sortTiles([...option.handTiles, discardedTile]);

      const updated = players.map((p) => {
        if (p.id === discarderId) {
          return {
            ...p,
            discards: p.discards.filter((t) => t.id !== discardedTile.id),
          };
        }
        if (p.id === 0) {
          const rest = p.hand.filter((t) => !usedIds.has(t.id));
          return {
            ...p,
            hand: settings.autoSort ? sortTiles(rest) : rest,
            melds: [
              ...p.melds,
              {
                type: 'chow' as const,
                tiles: meldTiles,
                fromPlayer: discarderId,
                claimedTileId: discardedTile.id,
              },
            ],
          };
        }
        return p;
      });

      setPlayers(updated);
      setPendingClaim(null);
      setLastDiscard(null);
      setCurrentTurn(0);
      setJustKonged(false);
      if (discarderId !== 0) {
        setBotSpeech(discarderId, getBotLine(discarderId, 'stolen'), 'shock');
      }
      soundEngine.playClaim('chow');
      triggerCallout(
        'CHOW!',
        `Kamu menyusun urutan dengan ${getTileNameId(discardedTile.kind)}`,
        'cobalt',
        { chipText: 'URUTAN 3 KARTU!' }
      );
      addLog(
        `Kamu memanggil Chow (3 Berurutan) dengan ${getTileNameId(discardedTile.kind)}!`,
        'claim'
      );
      setPhase('playing_discard');
    },
    [phase, pendingClaim, players, settings.autoSort, triggerCallout, addLog]
  );

  const humanSkipClaim = useCallback(() => {
    if (phase !== 'waiting_claim' || !pendingClaim) return;
    const { discardedTile, discarderId } = pendingClaim;
    setPendingClaim(null);
    soundEngine.playTick();
    resolveAfterHumanDeclined(discardedTile, discarderId, players, wall);
  }, [phase, pendingClaim, players, wall, resolveAfterHumanDeclined]);

  const sortHumanHandNow = useCallback(() => {
    setPlayers((prev) =>
      prev.map((p) => (p.id === 0 ? { ...p, hand: sortTiles(p.hand) } : p))
    );
    soundEngine.playTick();
  }, []);

  // Speed delay helper
  const botDelayMs = settings.botSpeed === 'fast' ? 320 : settings.botSpeed === 'slow' ? 1050 : 620;

  // Automated Draw Phase (for both Human and Bots)
  useEffect(() => {
    if (phase !== 'playing_draw') return;

    const timer = setTimeout(() => {
      if (wall.length === 0) {
        finishWithDraw(players);
        return;
      }

      // Draw from back of wall after Kong, front normally
      const drawnTile = justKonged ? wall[wall.length - 1] : wall[0];
      const nextWall = justKonged ? wall.slice(0, -1) : wall.slice(1);

      setWall(nextWall);
      setPlayers((prev) =>
        prev.map((p) => {
          if (p.id !== currentTurn) return p;
          // Keep newly drawn tile at the right end of human hand so it's easy to spot!
          const baseHand = p.isHuman && settings.autoSort ? sortTiles(p.hand) : p.hand;
          return { ...p, hand: [...baseHand, drawnTile] };
        })
      );

      if (currentTurn === 0) {
        setLastDrawnTileId(drawnTile.id);
        soundEngine.playDraw();
        addLog(`Kamu mengambil kartu (Draw): ${getTileNameId(drawnTile.kind)}.`, 'info');
      } else {
        setLastDrawnTileId(null);
      }

      setPhase('playing_discard');
    }, currentTurn === 0 ? 220 : Math.floor(botDelayMs * 0.55));

    return () => clearTimeout(timer);
  }, [
    phase,
    currentTurn,
    wall,
    justKonged,
    players,
    botDelayMs,
    settings.autoSort,
    finishWithDraw,
    addLog,
  ]);

  // Automated Bot Discard / Self-Action Phase
  useEffect(() => {
    if (phase !== 'playing_discard' || currentTurn === 0) return;

    const timer = setTimeout(() => {
      const bot = players[currentTurn];
      const selfAction = chooseBotSelfAction(
        bot,
        roundWind,
        settings.minFaan,
        wall.length === 0,
        justKonged
      );

      if (selfAction.action === 'zimo') {
        const winTile = bot.hand[bot.hand.length - 1];
        finishWithWin(
          currentTurn,
          'zimo',
          winTile,
          players,
          undefined,
          wall.length === 0,
          justKonged
        );
        return;
      }

      if (selfAction.action === 'kong_concealed' && wall.length > 0) {
        const matching = bot.hand.filter((t) => t.kind === selfAction.kind);
        const updated = players.map((p) =>
          p.id === currentTurn
            ? {
                ...p,
                hand: sortTiles(p.hand.filter((t) => t.kind !== selfAction.kind)),
                melds: [
                  ...p.melds,
                  { type: 'kong_concealed' as const, tiles: matching },
                ],
              }
            : p
        );
        setPlayers(updated);
        setJustKonged(true);
        setBotSpeech(currentTurn, getBotLine(currentTurn, 'kong'), 'hype');
        soundEngine.playClaim('kong');
        triggerCallout('KONG TERTUTUP!', `${bot.name} menyusun 4 kembar!`, 'crimson', {
          chipText: '4 KEMBAR +1 KARTU!',
        });
        addLog(`${bot.name} memanggil Kong Tertutup dan mengambil kartu pengganti!`, 'claim');
        setPhase('playing_draw');
        return;
      }

      if (selfAction.action === 'kong_added' && wall.length > 0) {
        const updated = players.map((p) => {
          if (p.id !== currentTurn) return p;
          const newMelds = p.melds.map((m, idx) =>
            idx === selfAction.meldIndex
              ? { ...m, type: 'kong_exposed' as const, tiles: [...m.tiles, selfAction.tile] }
              : m
          );
          return {
            ...p,
            hand: sortTiles(p.hand.filter((t) => t.id !== selfAction.tile.id)),
            melds: newMelds,
          };
        });
        setPlayers(updated);
        setJustKonged(true);
        setBotSpeech(currentTurn, getBotLine(currentTurn, 'kong'), 'hype');
        soundEngine.playClaim('kong');
        triggerCallout('TAMBAH KONG!', `${bot.name} melengkapi Kong!`, 'crimson', {
          chipText: '4 KEMBAR +1 KARTU!',
        });
        addLog(`${bot.name} melengkapi Kong dan mengambil kartu pengganti!`, 'claim');
        setPhase('playing_draw');
        return;
      }

      // Normal Bot Discard — only speak on meaningful Tenpai arrival (no routine discard spam!)
      const allDiscards = players.flatMap((p) => p.discards);
      const tileToDiscard = chooseBotDiscard(bot, allDiscards, roundWind);

      const remaining = bot.hand.filter((t) => t.id !== tileToDiscard.id);
      const waits = getWaitingTileKinds(remaining, bot.melds);
      if (waits.length > 0 && Math.random() < 0.45) {
        setBotSpeech(currentTurn, getBotLine(currentTurn, 'tenpai'), 'hype');
      }

      executeDiscard(currentTurn, tileToDiscard);
    }, botDelayMs);

    return () => clearTimeout(timer);
  }, [
    phase,
    currentTurn,
    players,
    roundWind,
    settings.minFaan,
    wall.length,
    justKonged,
    botDelayMs,
    finishWithWin,
    triggerCallout,
    addLog,
    setBotSpeech,
    executeDiscard,
  ]);

  // Derived helpers for Human UI
  const humanPlayer = players[0];

  const humanSelfCapabilities = useMemo(() => {
    if (phase !== 'playing_discard' || currentTurn !== 0) {
      return {
        canZimo: false,
        zimoEval: undefined,
        concealedKongs: [] as TileKind[],
        addedKongs: [] as Array<{ tile: Tile; meldIndex: number }>,
      };
    }
    const lastTile =
      humanPlayer.hand.find((t) => t.id === lastDrawnTileId) ??
      humanPlayer.hand[humanPlayer.hand.length - 1];
    const zimoEval = lastTile
      ? evaluateWinningHand(humanPlayer.hand, humanPlayer.melds, {
          isSelfDraw: true,
          roundWind,
          seatWind: humanPlayer.seatWind,
          isLastTile: wall.length === 0,
          isAfterKong: justKonged,
          winningTileKind: lastTile.kind,
        })
      : undefined;

    const canZimo = Boolean(zimoEval?.canWin && zimoEval.totalFaan >= settings.minFaan);
    const concealedKongs = wall.length > 0 ? getPossibleConcealedKongs(humanPlayer.hand) : [];
    const addedKongs =
      wall.length > 0 ? getPossibleAddedKongs(humanPlayer.hand, humanPlayer.melds) : [];

    return { canZimo, zimoEval, concealedKongs, addedKongs };
  }, [
    phase,
    currentTurn,
    humanPlayer,
    lastDrawnTileId,
    roundWind,
    wall.length,
    justKonged,
    settings.minFaan,
  ]);

  // Current waiting tiles when human has 3n+1 tiles (not currently discarding)
  const currentHumanWaits = useMemo(() => {
    if (!settings.showTenpaiHint || phase === 'menu') return [];
    const needed = (4 - humanPlayer.melds.length) * 3 + 1;
    if (humanPlayer.hand.length !== needed) return [];
    return getWaitingTileKinds(humanPlayer.hand, humanPlayer.melds);
  }, [settings.showTenpaiHint, phase, humanPlayer]);

  // When it's human's turn to discard, map each tile ID -> waiting tiles if that tile is discarded!
  const discardTenpaiMap = useMemo(() => {
    const map = new Map<string, TileKind[]>();
    if (!settings.showTenpaiHint || phase !== 'playing_discard' || currentTurn !== 0) {
      return map;
    }
    const hand = humanPlayer.hand;
    for (let i = 0; i < hand.length; i++) {
      const remaining = hand.filter((_, idx) => idx !== i);
      const waits = getWaitingTileKinds(remaining, humanPlayer.melds);
      if (waits.length > 0) {
        map.set(hand[i].id, waits);
      }
    }
    return map;
  }, [settings.showTenpaiHint, phase, currentTurn, humanPlayer]);

  // Detect if ANY player at the table is in Tenpai (intensifies lo-fi BGM & triggers nervous bot banter!)
  const isAnyPlayerTenpai = useMemo(() => {
    if (phase === 'menu' || phase === 'round_over' || phase === 'match_over') return false;
    return players.some((p) => {
      const needed = (4 - p.melds.length) * 3 + 1;
      if (p.hand.length !== needed) return false;
      return getWaitingTileKinds(p.hand, p.melds).length > 0;
    });
  }, [phase, players]);

  useEffect(() => {
    soundEngine.setMood(isAnyPlayerTenpai ? 'tenpai' : 'chill');
  }, [isAnyPlayerTenpai]);

  // Comedic nervous bot reaction when Human first enters Tenpai!
  useEffect(() => {
    if (currentHumanWaits.length > 0 && !lastTenpaiAnnouncedRef.current) {
      lastTenpaiAnnouncedRef.current = true;
      const nervousBot = ([1, 2, 3] as PlayerId[])[Math.floor(Math.random() * 3)];
      setBotSpeech(nervousBot, getBotLine(nervousBot, 'opponent_tenpai'), 'shock');
    } else if (currentHumanWaits.length === 0) {
      lastTenpaiAnnouncedRef.current = false;
    }
  }, [currentHumanWaits.length, setBotSpeech]);

  // Occasional playful idle banter while the human player is thinking (with cooldown & single-speaker safety)
  useEffect(() => {
    const isPlayerThinking =
      (phase === 'playing_discard' && currentTurn === 0) || phase === 'waiting_claim';
    if (!isPlayerThinking) return;

    let timerId: number | null = null;
    const scheduleNextNudge = (delayMs: number) => {
      timerId = window.setTimeout(() => {
        const now = Date.now();
        const cooldownPassed = now - lastIdleBanterAtRef.current >= 12000;
        if (cooldownPassed && !activeSpeechRef.current) {
          lastIdleBanterAtRef.current = now;
          const randomBot = ([1, 2, 3] as PlayerId[])[Math.floor(Math.random() * 3)];
          const playerNearWin = currentHumanWaits.length > 0 || discardTenpaiMap.size > 0;
          if (playerNearWin && Math.random() < 0.55) {
            setBotSpeech(randomBot, getBotLine(randomBot, 'idle_tenpai_tease'), 'laugh');
          } else {
            setBotSpeech(randomBot, getBotLine(randomBot, 'idle_nudge'), 'nudge');
          }
        }
        // Gently check again later if player is still pondering
        scheduleNextNudge(13000 + Math.floor(Math.random() * 4000));
      }, delayMs);
    };

    // Wait 6–8.5 seconds of player thinking before first cheeky warkop nudge
    scheduleNextNudge(6000 + Math.floor(Math.random() * 2500));

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [phase, currentTurn, currentHumanWaits.length, discardTenpaiMap.size, setBotSpeech]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleAllAudio = useCallback(() => {
    setSettings((prev) => {
      const anyOn = prev.soundEnabled || prev.bgmEnabled;
      return {
        ...prev,
        soundEnabled: !anyOn,
        bgmEnabled: !anyOn,
      };
    });
  }, []);

  return {
    settings,
    updateSettings,
    toggleAllAudio,
    phase,
    setPhase,
    players,
    wallCount: wall.length,
    roundNumber,
    roundWind,
    dealerId,
    currentTurn,
    lastDrawnTileId,
    lastDiscard,
    pendingClaim,
    selectedTileId,
    setSelectedTileId,
    logs,
    callout,
    activeSpeech,
    shakeLevel,
    bestScore,
    isAnyPlayerTenpai,
    roundResult,
    humanSelfCapabilities,
    currentHumanWaits,
    discardTenpaiMap,
    startNewMatch,
    exitToMenu,
    startNextRound,
    humanDiscardTile,
    humanCallZimo,
    humanCallConcealedKong,
    humanCallAddedKong,
    humanClaimHu,
    humanClaimPungOrKong,
    humanClaimChow,
    humanSkipClaim,
    sortHumanHandNow,
  };
}
