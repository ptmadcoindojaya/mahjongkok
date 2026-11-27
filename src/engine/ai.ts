import {
  canExposedKongTile,
  canPungTile,
  getPossibleAddedKongs,
  getPossibleChows,
  getPossibleConcealedKongs,
  getWaitingTileKinds,
} from './handEvaluator';
import { evaluateWinningHand } from './scoring';
import {
  isHonorKind,
  isNumberSuit,
  makeNumberKind,
  parseTileKind,
} from './tiles';
import {
  BotPersonality,
  ChowOption,
  Meld,
  NumberSuit,
  PlayerState,
  Tile,
  TileKind,
  WindValue,
} from './types';

function countByKind(tiles: Tile[]): Map<TileKind, number> {
  const map = new Map<TileKind, number>();
  for (const t of tiles) {
    map.set(t.kind, (map.get(t.kind) ?? 0) + 1);
  }
  return map;
}

function getDominantSuit(hand: Tile[], melds: Meld[]): { suit: NumberSuit | null; ratio: number } {
  const suitCounts: Record<NumberSuit, number> = { dots: 0, bamboo: 0, char: 0 };
  let totalNum = 0;
  for (const t of hand) {
    if (isNumberSuit(t.suit)) {
      suitCounts[t.suit]++;
      totalNum++;
    }
  }
  for (const m of melds) {
    const s = m.tiles[0].suit;
    if (isNumberSuit(s)) {
      suitCounts[s] += 3;
      totalNum += 3;
    }
  }
  if (totalNum === 0) return { suit: null, ratio: 0 };
  let bestSuit: NumberSuit = 'dots';
  if (suitCounts.bamboo > suitCounts[bestSuit]) bestSuit = 'bamboo';
  if (suitCounts.char > suitCounts[bestSuit]) bestSuit = 'char';
  return { suit: bestSuit, ratio: suitCounts[bestSuit] / Math.max(totalNum, 1) };
}

/**
 * Evaluates how useful a tile is inside the current hand (higher = keep, lower = discard).
 */
function scoreTileKeepValue(
  tile: Tile,
  counts: Map<TileKind, number>,
  player: PlayerState,
  visibleDiscards: Map<TileKind, number>,
  roundWind: WindValue,
  dominantSuit: NumberSuit | null,
  dominantRatio: number
): number {
  const personality: BotPersonality = player.personality ?? 'defensive';
  const c = counts.get(tile.kind) ?? 0;
  const parsed = parseTileKind(tile.kind);
  let value = 0;

  // Triplet / Quad value
  if (c >= 3) {
    value += personality === 'high_faan' ? 44 : 36;
  } else if (c === 2) {
    value += personality === 'high_faan' ? 25 : 20;
  }

  // Value honors (Dragons, Seat Wind, Round Wind)
  if (isHonorKind(tile.kind)) {
    const isDragon = tile.suit === 'dragon';
    const isUsefulWind =
      tile.kind === `wind_${roundWind}` || tile.kind === `wind_${player.seatWind}`;
    if (isDragon || isUsefulWind) {
      if (c >= 3) value += 22;
      else if (c === 2) value += 16;
      else value += personality === 'high_faan' ? 4 : -4;
    } else {
      // Non-scoring wind
      if (c === 1) value -= 14;
      else if (c === 2) value += 2;
    }
  } else if (isNumberSuit(parsed.suit) && typeof parsed.value === 'number') {
    const n = parsed.value;
    // Central tiles (3..7) are more flexible for Chows
    if (n >= 3 && n <= 7) value += 4;
    else if (n === 2 || n === 8) value += 2;
    else value -= 2;

    // Adjacency & Sequence potential
    const m2 = makeNumberKind(parsed.suit, n - 2);
    const m1 = makeNumberKind(parsed.suit, n - 1);
    const p1 = makeNumberKind(parsed.suit, n + 1);
    const p2 = makeNumberKind(parsed.suit, n + 2);

    const hasM2 = m2 ? (counts.get(m2) ?? 0) > 0 : false;
    const hasM1 = m1 ? (counts.get(m1) ?? 0) > 0 : false;
    const hasP1 = p1 ? (counts.get(p1) ?? 0) > 0 : false;
    const hasP2 = p2 ? (counts.get(p2) ?? 0) > 0 : false;

    // Part of complete sequence
    if ((hasM2 && hasM1) || (hasM1 && hasP1) || (hasP1 && hasP2)) {
      value += 28;
    } else {
      // Two-sided wait (ryanmen) or protomeld
      if (hasM1 || hasP1) value += 13;
      if (hasM2 || hasP2) value += 6;
    }

    // Flush preference for Bang Jaka (or when hand naturally leans to 1 suit)
    if (dominantSuit && dominantRatio >= 0.55) {
      const flushWeight = personality === 'high_faan' ? 14 : 6;
      if (parsed.suit === dominantSuit) value += flushWeight;
      else value -= flushWeight;
    }
  }

  // Defensive safety adjustment: tiles already seen in discards are safer to throw away
  const seenCount = visibleDiscards.get(tile.kind) ?? 0;
  if (personality === 'defensive') {
    value -= seenCount * 3.5;
  } else {
    value -= seenCount * 1.2;
  }

  // Slight noise so bots don't look robotic when two tiles tie
  value += Math.random() * 1.5;
  return value;
}

export function chooseBotDiscard(
  player: PlayerState,
  allVisibleDiscards: Tile[],
  roundWind: WindValue
): Tile {
  const hand = player.hand;
  if (hand.length <= 1) return hand[0];

  // First check if discarding any tile immediately puts the bot into Tenpai (waiting)!
  let bestTenpaiTile: Tile | null = null;
  let bestWaitCount = 0;

  for (let i = 0; i < hand.length; i++) {
    const remaining = hand.filter((_, idx) => idx !== i);
    const waits = getWaitingTileKinds(remaining, player.melds);
    if (waits.length > bestWaitCount) {
      bestWaitCount = waits.length;
      bestTenpaiTile = hand[i];
    }
  }
  if (bestTenpaiTile && bestWaitCount > 0) {
    return bestTenpaiTile;
  }

  const counts = countByKind(hand);
  const visibleMap = countByKind(allVisibleDiscards);
  const { suit: dominantSuit, ratio: dominantRatio } = getDominantSuit(hand, player.melds);

  let worstTile = hand[0];
  let worstScore = Infinity;

  for (const tile of hand) {
    const score = scoreTileKeepValue(
      tile,
      counts,
      player,
      visibleMap,
      roundWind,
      dominantSuit,
      dominantRatio
    );
    if (score < worstScore) {
      worstScore = score;
      worstTile = tile;
    }
  }

  return worstTile;
}

export type BotClaimDecision =
  | { action: 'hu' }
  | { action: 'kong' }
  | { action: 'pung' }
  | { action: 'chow'; option: ChowOption }
  | { action: 'skip' };

export function chooseBotClaim(
  player: PlayerState,
  discardedTile: Tile,
  isNextInTurn: boolean,
  roundWind: WindValue,
  minFaan: number,
  isLastTile: boolean
): BotClaimDecision {
  const personality = player.personality ?? 'defensive';

  // 1. Always Hu if valid and meets minFaan!
  const winEval = evaluateWinningHand([...player.hand, discardedTile], player.melds, {
    isSelfDraw: false,
    roundWind,
    seatWind: player.seatWind,
    isLastTile,
    winningTileKind: discardedTile.kind,
  });
  if (winEval.canWin && winEval.totalFaan >= minFaan) {
    return { action: 'hu' };
  }

  const { suit: dominantSuit, ratio: dominantRatio } = getDominantSuit(player.hand, player.melds);

  // 2. Exposed Kong
  if (canExposedKongTile(player.hand, discardedTile)) {
    const isValuableHonor =
      discardedTile.suit === 'dragon' ||
      discardedTile.kind === `wind_${roundWind}` ||
      discardedTile.kind === `wind_${player.seatWind}`;
    if (isValuableHonor || personality !== 'defensive') {
      return { action: 'kong' };
    }
  }

  // 3. Pung
  if (canPungTile(player.hand, discardedTile)) {
    const isDragon = discardedTile.suit === 'dragon';
    const isUsefulWind =
      discardedTile.kind === `wind_${roundWind}` ||
      discardedTile.kind === `wind_${player.seatWind}`;

    if (isDragon || isUsefulWind) {
      return { action: 'pung' };
    }
    if (personality === 'aggressive') {
      return { action: 'pung' };
    }
    if (personality === 'high_faan') {
      // Pung if it matches dominant suit or builds All Pungs
      const hasOnlyPungs = player.melds.every((m) => m.type !== 'chow');
      if (hasOnlyPungs || (dominantSuit && discardedTile.suit === dominantSuit)) {
        return { action: 'pung' };
      }
    }
    if (personality === 'defensive' && minFaan === 0 && player.melds.length >= 1) {
      return { action: 'pung' };
    }
  }

  // 4. Chow (only next player in counter-clockwise order)
  if (isNextInTurn) {
    const chowOptions = getPossibleChows(player.hand, discardedTile);
    if (chowOptions.length > 0) {
      if (personality === 'aggressive') {
        return { action: 'chow', option: chowOptions[0] };
      }
      if (personality === 'high_faan') {
        // Only chow if strongly going for Flush in dominant suit and hasn't committed to All Pungs
        if (dominantSuit && dominantRatio >= 0.65 && discardedTile.suit === dominantSuit) {
          return { action: 'chow', option: chowOptions[0] };
        }
      }
      if (personality === 'defensive' && minFaan === 0 && player.melds.length >= 1) {
        return { action: 'chow', option: chowOptions[0] };
      }
    }
  }

  return { action: 'skip' };
}

export type BotSelfAction =
  | { action: 'zimo' }
  | { action: 'kong_concealed'; kind: TileKind }
  | { action: 'kong_added'; tile: Tile; meldIndex: number }
  | { action: 'discard' };

export function chooseBotSelfAction(
  player: PlayerState,
  roundWind: WindValue,
  minFaan: number,
  isLastTile: boolean,
  isAfterKong: boolean
): BotSelfAction {
  // Check Zimo
  const lastTile = player.hand[player.hand.length - 1];
  const winEval = evaluateWinningHand(player.hand, player.melds, {
    isSelfDraw: true,
    roundWind,
    seatWind: player.seatWind,
    isLastTile,
    isAfterKong,
    winningTileKind: lastTile?.kind ?? 'dots_1',
  });
  if (winEval.canWin && winEval.totalFaan >= minFaan) {
    return { action: 'zimo' };
  }

  // Check Concealed Kong
  const concealedKongs = getPossibleConcealedKongs(player.hand);
  if (concealedKongs.length > 0) {
    return { action: 'kong_concealed', kind: concealedKongs[0] };
  }

  // Check Added Kong
  const addedKongs = getPossibleAddedKongs(player.hand, player.melds);
  if (addedKongs.length > 0) {
    return { action: 'kong_added', ...addedKongs[0] };
  }

  return { action: 'discard' };
}

export type BotSpeechEvent =
  | 'discard'
  | 'pung'
  | 'chow'
  | 'kong'
  | 'hu'
  | 'tenpai'
  | 'stolen'
  | 'opponent_tenpai'
  | 'idle_nudge'
  | 'idle_tenpai_tease'
  | 'greeting';

export function getBotLine(botId: number, event: BotSpeechEvent): string {
  const lines: Record<number, Record<BotSpeechEvent, string[]>> = {
    1: {
      // Pak Budi (defensive, polite uncle who loves kopi hitam & complains about kesemutan)
      greeting: [
        'Sruput kopi hitam dulu ah, baru kita jongkok santai!',
        'Aduh dingkliknya agak miring nih, tapi Bapak siap main!',
      ],
      discard: [
        'Buang yang aman aja deh sambil ngemil bakwan.',
        'Bentar, kaki Bapak agak kesemutan... buang ini dulu.',
        'Santai bos, sruput kopi dulu baru buang ini.',
      ],
      pung: [
        'Nah pas banget! PUNG dulu ya, mumpung hangat kayak tahu isi!',
        'Sikat! Pung dulu, kesemutan langsung ilang nih!',
      ],
      chow: [
        'Lumayan buat ngurutin kartu, CHOW dulu ya!',
        'Asik dapet urutan! Ikut ambil CHOW sambil ngopi!',
      ],
      kong: [
        'Wih empat kembar! KONG! Pesan es teh manis satu lagi!',
        'Rezeki dingklik nih, KONG dulu bos!',
      ],
      hu: [
        'Alhamdulillah, MAHJONG! Besok Bapak traktir gorengan sepiring!',
        'Nah kena kan! Meski dengkul bunyi krek, Bapak tetap menang!',
      ],
      tenpai: [
        'Ehem... kaki udah pegel, tinggal nunggu 1 kartu nih!',
        'Jangan kaget ya, Bapak udah siap panen dari dingklik!',
      ],
      stolen: [
        'Loh loh, baru naruh kartu udah disikat aja?!',
        'Aduh dicolong! Padahal baru mau sruput kopi hitam...',
        'Waduh kartu Bapak diambil! Dengkul langsung lemes nih!',
      ],
      opponent_tenpai: [
        'Waduh aura Tenpai... jangan sampai salah buang ah!',
        'Gawat, ada yang udah siap Hu! Sruput kopi dulu biar tenang...',
      ],
      idle_nudge: [
        'Buruan buang dong, kopi Bapak keburu dingin nih!',
        'Kelamaan mikir, kaki Bapak udah kesemutan nih!',
        'Ayo tong, dingklik udah mulai bunyi krek-krek!',
      ],
      idle_tenpai_tease: [
        'Waduh serius amat, lagi Tenpai ya?! Hehehe!',
        'Kok senyum-senyum sendiri? Udah siap Hu ya kamu?!',
      ],
    },
    2: {
      // Teh Sari (aggressive, cheerful fast warkop queen)
      greeting: [
        'Gaspol! Gorengan masih panas, jangan kelamaan mikir ya!',
        'Ayo main! Siapa kalah bayarin kopi susu gula aren!',
      ],
      discard: [
        'Lanjut terus, buang ini! Nggak pakai lama!',
        'Nggak cocok, lempar aja! Eh cabe rawitku mana ya?',
        'Cepat-cepat, keburu betis kesemutan kalau jongkok lama!',
      ],
      pung: [
        'SIKAT! Pung bos! Kecepetan kan tanganku?',
        'Haha dapet lagi, PUNG! Dingklik langsung goyang!',
      ],
      chow: [
        'Mantap, CHOW langsung! Lari kenceng menuju menang!',
        'Makasih ya kartunya, aku CHOW dulu nih!',
      ],
      kong: [
        'BOM! Empat kembar, KONG! Warkop auto rame!',
        'Waduh hoki banget hari ini, KONG dulu dong!',
      ],
      hu: [
        'YESSS! MAHJONG! Traktir bakwan sama kopi ya semua!',
        'Menang lagi dong! Ratu Angkringan nggak ada lawan!',
      ],
      tenpai: [
        'Siap-siap ya, tinggal 1 kartu lagi nih! Jantung deg-degan!',
        'Udah Tenpai dong! Kalian ati-ati buang kartu ya!',
      ],
      stolen: [
        'Eeeh?! Kartu cakepku main ambil aja nih!',
        'Waduh kecolongan! Panik dikit, makan pisang goreng dulu!',
        'Ih tega banget kartuku di-Pung/Chow!',
      ],
      opponent_tenpai: [
        'Hiii serem, ada yang udah Tenpai nih! Auto waspada!',
        'Waduh jangan-jangan kartuku bahaya semua nih?!',
      ],
      idle_nudge: [
        'Cepetan tong, mau boker nih!',
        'Hayo mikir apa sih, gorengan keburu abis lho!',
        'Jangan bengong dong, keburu malem nih warkopnya!',
      ],
      idle_tenpai_tease: [
        'Cieee udah Tenpai nih yeee! Cepetan buang dong!',
        'Duh deg-degan nih! Mau boker jadi ketahan gara-gara kamu!',
      ],
    },
    3: {
      // Bang Jaka (high-faan hunter, cool & dramatic warkop legend)
      greeting: [
        'Jongkok boleh di dingklik, tapi Faan harus kelas sultan.',
        'Naga sama Satu Warna... itu jalan ninja angkringanku.',
      ],
      discard: [
        'Kartu receh, buang. Nggak level sama kombo besarku.',
        'Silakan ambil kalau berani... kopi hitam masih penuh.',
        'Biar kaki kesemutan, gaya main tetap harus elegan.',
      ],
      pung: [
        'Nah ini baru berkelas! PUNG! Kombo Faan makin wangi!',
        'Pas sama skenario! PUNG dulu bos!',
      ],
      chow: [
        'Biar rapi satu warna, CHOW!',
        'Masuk barisan! CHOW kelas suhu warkop!',
      ],
      kong: [
        'KONG! Poin makin meledak, gorengan langsung habis!',
        'Empat kartu sakti! KONG — siap-siap bayar mahal!',
      ],
      hu: [
        'MAHJONG! Rasakan Faan tinggiku, Sang Suhu Angkringan!',
        'Selesai sudah! Tangan emas dari kursi plastik!',
      ],
      tenpai: [
        'Hati-hati buang kartu... aku udah masuk mode panen besar.',
        'Sisa satu kartu... awas kesemutan mendadak ya kalian.',
      ],
      stolen: [
        'Ck, diambil juga kartuku... santai, rencana B jalan!',
        'Wah berani juga nyolong kartu Bang Jaka!',
        'Duh, pas lagi nyomot gorengan malah disikat kartunya!',
      ],
      opponent_tenpai: [
        'Hmm, hawa meja mulai panas... ada yang udah Tenpai.',
        'Tenang, suhu warkop nggak gampang panik!',
      ],
      idle_nudge: [
        'Kelamaan mikir, kaki udah kesemutan nih!',
        'Buruan buang bro, kopi hitamku sampai adem!',
        'Lama amat mikirnya... bisa kram betis jongkok terus nih!',
      ],
      idle_tenpai_tease: [
        'Heh, lagi ngincer kartu menang ya? Nggak usah sok misterius!',
        'Aura Tenpai-nya kerasa banget, tapi buang dulu dong!',
      ],
    },
  };

  const pool = lines[botId]?.[event] ?? ['...'];
  return pool[Math.floor(Math.random() * pool.length)];
}
