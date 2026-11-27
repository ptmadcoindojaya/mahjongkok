import { findAllWinningDecompositions } from './handEvaluator';
import { getWindNameId, isHonorKind, isNumberSuit, parseTileKind } from './tiles';
import {
  FaanItem,
  HandDecomposition,
  Meld,
  NumberSuit,
  Tile,
  TileKind,
  WinContext,
  WinEvaluation,
} from './types';

export const FAAN_POINT_TABLE: Record<number, number> = {
  0: 20,
  1: 40,
  2: 80,
  3: 160,
  4: 320,
  5: 480,
  6: 640,
  7: 960,
  8: 1280,
  9: 1280,
  10: 1280,
  11: 1280,
  12: 1280,
  13: 1600,
};

export function faanToPoints(totalFaan: number): number {
  const capped = Math.min(Math.max(totalFaan, 0), 13);
  return FAAN_POINT_TABLE[capped] ?? 1280;
}

function scoreDecomposition(
  decomp: HandDecomposition,
  allKinds: TileKind[],
  exposedMelds: Meld[],
  ctx: WinContext
): { faanItems: FaanItem[]; totalFaan: number; isLimit: boolean } {
  const items: FaanItem[] = [];

  // Limit Hand: Thirteen Orphans (Shi San Yao)
  if (decomp.kind === 'thirteen_orphans') {
    items.push({
      id: 'thirteen_orphans',
      nameId: 'Tiga Belas Yatim',
      nameEn: 'Shi San Yao / Thirteen Orphans',
      faan: 13,
      description: '13 kartu ujung & kehormatan berbeda + 1 pasang di antaranya (Limit Maksimal!).',
    });
    return { faanItems: items, totalFaan: 13, isLimit: true };
  }

  const hasOpenMeld = exposedMelds.some((m) => m.type !== 'kong_concealed');

  // Determine suit composition
  const numberSuitsPresent = new Set<NumberSuit>();
  let hasHonors = false;
  for (const k of allKinds) {
    const p = parseTileKind(k);
    if (isNumberSuit(p.suit)) numberSuitsPresent.add(p.suit);
    else hasHonors = true;
  }

  const isAllHonors = numberSuitsPresent.size === 0 && hasHonors;
  const isFullFlush = numberSuitsPresent.size === 1 && !hasHonors;
  const isHalfFlush = numberSuitsPresent.size === 1 && hasHonors;

  if (decomp.kind === 'seven_pairs') {
    items.push({
      id: 'seven_pairs',
      nameId: 'Tujuh Pasang',
      nameEn: 'Qi Dui / Seven Pairs',
      faan: 4,
      description: '7 pasang kartu kembar di tangan tertutup.',
    });
  } else {
    // Standard 4 melds + 1 pair
    const melds = decomp.melds;
    const allChows = melds.every((m) => m.type === 'chow');
    const allPungs = melds.every((m) => m.type === 'pung' || m.type === 'kong');

    // Dragons check
    const dragonPungs = melds.filter(
      (m) => (m.type === 'pung' || m.type === 'kong') && m.kinds[0].startsWith('dragon_')
    );
    const pairIsDragon = decomp.pair?.startsWith('dragon_') ?? false;

    // Winds check
    const windPungs = melds.filter(
      (m) => (m.type === 'pung' || m.type === 'kong') && m.kinds[0].startsWith('wind_')
    );
    const pairIsWind = decomp.pair?.startsWith('wind_') ?? false;

    // Big Four Winds (Limit 13)
    if (windPungs.length === 4) {
      items.push({
        id: 'big_four_winds',
        nameId: 'Empat Angin Besar',
        nameEn: 'Da Si Xi / Big Four Winds',
        faan: 13,
        description: 'Memiliki Pung/Kong keempat Angin (Timur, Selatan, Barat, Utara).',
      });
      return { faanItems: items, totalFaan: 13, isLimit: true };
    }

    // Small Four Winds (6 Faan)
    if (windPungs.length === 3 && pairIsWind) {
      items.push({
        id: 'small_four_winds',
        nameId: 'Empat Angin Kecil',
        nameEn: 'Xiao Si Xi / Small Four Winds',
        faan: 6,
        description: '3 Pung/Kong Angin + 1 pasang Angin keempat.',
      });
    }

    // Big Three Dragons (8 Faan)
    if (dragonPungs.length === 3) {
      items.push({
        id: 'big_three_dragons',
        nameId: 'Tiga Naga Besar',
        nameEn: 'Da San Yuan / Big Three Dragons',
        faan: 8,
        description: 'Memiliki Pung/Kong ketiga Naga (Merah, Hijau, Putih).',
      });
    } else if (dragonPungs.length === 2 && pairIsDragon) {
      items.push({
        id: 'small_three_dragons',
        nameId: 'Tiga Naga Kecil',
        nameEn: 'Xiao San Yuan / Small Three Dragons',
        faan: 5,
        description: '2 Pung/Kong Naga + 1 pasang Naga ketiga.',
      });
    } else {
      // Individual Dragon Pungs (+1 Faan each)
      for (const dp of dragonPungs) {
        const k = dp.kinds[0];
        const label =
          k === 'dragon_red'
            ? 'Naga Merah (Zhong)'
            : k === 'dragon_green'
            ? 'Naga Hijau (Fa)'
            : 'Naga Putih (Bai)';
        items.push({
          id: `dragon_${k}`,
          nameId: `Set ${label}`,
          nameEn: 'Dragon Pung',
          faan: 1,
          description: `Pung/Kong kartu ${label}.`,
        });
      }
    }

    // Seat Wind & Round Wind (skip if Four Winds already awarded)
    if (windPungs.length < 3 || !pairIsWind) {
      const roundWindKind = `wind_${ctx.roundWind}` as TileKind;
      const seatWindKind = `wind_${ctx.seatWind}` as TileKind;

      if (windPungs.some((m) => m.kinds[0] === roundWindKind)) {
        items.push({
          id: 'round_wind',
          nameId: `Angin Ronde (${getWindNameId(ctx.roundWind)})`,
          nameEn: 'Prevalent Wind',
          faan: 1,
          description: `Pung/Kong Angin yang sesuai Angin Ronde saat ini.`,
        });
      }
      if (windPungs.some((m) => m.kinds[0] === seatWindKind)) {
        items.push({
          id: 'seat_wind',
          nameId: `Angin Kursi (${getWindNameId(ctx.seatWind)})`,
          nameEn: 'Seat Wind',
          faan: 1,
          description: `Pung/Kong Angin yang sesuai kursi pemain.`,
        });
      }
    }

    // All Chows (Ping Hu) — +1 Faan (pair cannot be dragon or seat/round wind in strict HK; we allow any non-honor pair)
    if (allChows && decomp.pair && !isHonorKind(decomp.pair)) {
      items.push({
        id: 'ping_hu',
        nameId: 'Semua Urutan',
        nameEn: 'Ping Hu / All Chows',
        faan: 1,
        description: 'Keempat set berupa Chow (berurutan) dengan pasang kartu angka.',
      });
    }

    // All Pungs (Dui Dui Hu) — +3 Faan
    if (allPungs && !isAllHonors) {
      items.push({
        id: 'all_pungs',
        nameId: 'Semua Kembar',
        nameEn: 'Dui Dui Hu / All Pungs',
        faan: 3,
        description: 'Keempat set berupa Pung atau Kong (kartu kembar).',
      });
    }
  }

  // Suit Bonuses
  if (isAllHonors) {
    items.push({
      id: 'all_honors',
      nameId: 'Semua Kehormatan',
      nameEn: 'Zi Yi Se / All Honors',
      faan: 10,
      description: 'Seluruh tangan hanya terdiri dari kartu Angin dan Naga!',
    });
  } else if (isFullFlush) {
    items.push({
      id: 'full_flush',
      nameId: 'Satu Jenis Penuh',
      nameEn: 'Qing Yi Se / Full Flush',
      faan: 7,
      description: 'Seluruh 14 kartu berasal dari 1 jenis angka saja tanpa Angin/Naga.',
    });
  } else if (isHalfFlush) {
    items.push({
      id: 'half_flush',
      nameId: 'Setengah Satu Jenis',
      nameEn: 'Hun Yi Se / Half Flush',
      faan: 3,
      description: '1 jenis angka saja dikombinasikan dengan kartu Angin atau Naga.',
    });
  }

  // Concealed Hand (Men Qing) — +1 Faan
  if (!hasOpenMeld && decomp.kind === 'standard') {
    items.push({
      id: 'concealed_hand',
      nameId: 'Tangan Tertutup',
      nameEn: 'Men Qing / Fully Concealed',
      faan: 1,
      description: 'Menang tanpa membuka Pung, Chow, atau Kong dari buangan lawan.',
    });
  }

  // Self-Draw (Zimo) — +1 Faan
  if (ctx.isSelfDraw) {
    items.push({
      id: 'self_draw',
      nameId: 'Ambil Sendiri',
      nameEn: 'Zimo / Self-Draw',
      faan: 1,
      description: 'Menang langsung dari kartu yang diambil sendiri dari dinding.',
    });
  }

  // Last Tile of Wall (Hai Di Lao Yue) — +1 Faan
  if (ctx.isLastTile) {
    items.push({
      id: 'last_tile',
      nameId: 'Kartu Terakhir Dinding',
      nameEn: 'Hai Di Lao Yue',
      faan: 1,
      description: 'Menang tepat di kartu terakhir sebelum dinding habis!',
    });
  }

  // Win on Kong Replacement Tile (Gang Shang Kai Hua) — +1 Faan
  if (ctx.isAfterKong && ctx.isSelfDraw) {
    items.push({
      id: 'kong_bloom',
      nameId: 'Mekar di Atas Kong',
      nameEn: 'Gang Shang Kai Hua',
      faan: 1,
      description: 'Menang langsung dari kartu pengganti setelah memanggil Kong.',
    });
  }

  // Chicken Hand fallback (0 Faan) — informative tag when valid win has 0 Faan
  const rawTotal = items.reduce((acc, item) => acc + item.faan, 0);
  if (rawTotal === 0) {
    items.push({
      id: 'chicken_hand',
      nameId: 'Tangan Bebas (Dasar)',
      nameEn: 'Ji Hu / Chicken Hand',
      faan: 0,
      description: 'Tangan menang standar (4 set + 1 pasang) tanpa bonus Faan khusus.',
    });
  }

  const totalFaan = Math.min(rawTotal, 13);
  return {
    faanItems: items,
    totalFaan,
    isLimit: totalFaan >= 8,
  };
}

export function evaluateWinningHand(
  concealedTiles: Tile[],
  exposedMelds: Meld[],
  ctx: WinContext
): WinEvaluation {
  const concealedKinds = concealedTiles.map((t) => t.kind);
  const decomps = findAllWinningDecompositions(concealedKinds, exposedMelds);

  if (decomps.length === 0) {
    return {
      canWin: false,
      faanItems: [],
      totalFaan: 0,
      basePoints: 0,
      isLimit: false,
    };
  }

  const allKinds: TileKind[] = [
    ...concealedKinds,
    ...exposedMelds.flatMap((m) => m.tiles.map((t) => t.kind)),
  ];

  let best: WinEvaluation | null = null;

  for (const decomp of decomps) {
    const scored = scoreDecomposition(decomp, allKinds, exposedMelds, ctx);
    const candidate: WinEvaluation = {
      canWin: true,
      faanItems: scored.faanItems,
      totalFaan: scored.totalFaan,
      basePoints: faanToPoints(scored.totalFaan),
      isLimit: scored.isLimit,
      decomposition: decomp,
    };
    if (!best || candidate.totalFaan > best.totalFaan) {
      best = candidate;
    }
  }

  return best!;
}
