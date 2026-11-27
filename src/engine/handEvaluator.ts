import {
  ALL_TILE_KINDS,
  TERMINAL_AND_HONOR_KINDS,
  isNumberSuit,
  makeNumberKind,
  parseTileKind,
} from './tiles';
import {
  ChowOption,
  DecomposedMeld,
  HandDecomposition,
  Meld,
  Tile,
  TileKind,
} from './types';

function buildCountMap(kinds: TileKind[]): Map<TileKind, number> {
  const map = new Map<TileKind, number>();
  for (const k of kinds) {
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}

function getFirstAvailableKind(counts: Map<TileKind, number>): TileKind | null {
  for (const k of ALL_TILE_KINDS) {
    if ((counts.get(k) ?? 0) > 0) return k;
  }
  return null;
}

function extractMelds(
  counts: Map<TileKind, number>,
  neededMelds: number,
  current: DecomposedMeld[],
  results: DecomposedMeld[][]
): void {
  if (neededMelds === 0) {
    // Ensure no tiles remain
    for (const v of counts.values()) {
      if (v !== 0) return;
    }
    results.push([...current]);
    return;
  }

  const first = getFirstAvailableKind(counts);
  if (!first) return;
  const count = counts.get(first) ?? 0;

  // Option 1: Pung (3 of a kind)
  if (count >= 3) {
    counts.set(first, count - 3);
    current.push({ type: 'pung', kinds: [first, first, first], concealed: true });
    extractMelds(counts, neededMelds - 1, current, results);
    current.pop();
    counts.set(first, count);
  }

  // Option 2: Chow (sequence of 3 in a number suit)
  const parsed = parseTileKind(first);
  if (isNumberSuit(parsed.suit) && typeof parsed.value === 'number' && parsed.value <= 7) {
    const k2 = makeNumberKind(parsed.suit, parsed.value + 1);
    const k3 = makeNumberKind(parsed.suit, parsed.value + 2);
    if (k2 && k3 && (counts.get(k2) ?? 0) > 0 && (counts.get(k3) ?? 0) > 0) {
      counts.set(first, count - 1);
      counts.set(k2, (counts.get(k2) ?? 0) - 1);
      counts.set(k3, (counts.get(k3) ?? 0) - 1);
      current.push({ type: 'chow', kinds: [first, k2, k3], concealed: true });
      extractMelds(counts, neededMelds - 1, current, results);
      current.pop();
      counts.set(first, count);
      counts.set(k2, (counts.get(k2) ?? 0) + 1);
      counts.set(k3, (counts.get(k3) ?? 0) + 1);
    }
  }
}

export function findAllWinningDecompositions(
  concealedKinds: TileKind[],
  exposedMelds: Meld[]
): HandDecomposition[] {
  const neededConcealedMelds = 4 - exposedMelds.length;
  const expectedConcealedCount = neededConcealedMelds * 3 + 2;

  if (concealedKinds.length !== expectedConcealedCount) {
    return [];
  }

  const decompositions: HandDecomposition[] = [];
  const exposedDecomposed: DecomposedMeld[] = exposedMelds.map((m) => ({
    type: m.type === 'chow' ? 'chow' : m.type === 'pung' ? 'pung' : 'kong',
    kinds: m.tiles.map((t) => t.kind),
    concealed: m.type === 'kong_concealed',
  }));

  const counts = buildCountMap(concealedKinds);

  // Check special hands when fully concealed (0 exposed melds)
  if (exposedMelds.length === 0 && concealedKinds.length === 14) {
    // 1. Thirteen Orphans (Shi San Yao)
    let hasAll13 = true;
    let hasPair = false;
    for (const k of TERMINAL_AND_HONOR_KINDS) {
      const c = counts.get(k) ?? 0;
      if (c === 0) {
        hasAll13 = false;
        break;
      }
      if (c === 2) hasPair = true;
    }
    if (hasAll13 && hasPair) {
      decompositions.push({
        kind: 'thirteen_orphans',
        melds: [],
      });
    }

    // 2. Seven Pairs (Qi Dui)
    let pairCount = 0;
    let allEven = true;
    for (const c of counts.values()) {
      if (c === 2) pairCount += 1;
      else if (c === 4) pairCount += 2;
      else if (c !== 0) {
        allEven = false;
        break;
      }
    }
    if (allEven && pairCount === 7) {
      decompositions.push({
        kind: 'seven_pairs',
        melds: [],
      });
    }
  }

  // 3. Standard 4 Melds + 1 Pair
  const seenSignatures = new Set<string>();
  for (const candidatePair of ALL_TILE_KINDS) {
    const c = counts.get(candidatePair) ?? 0;
    if (c < 2) continue;

    counts.set(candidatePair, c - 2);
    const meldCombos: DecomposedMeld[][] = [];
    extractMelds(counts, neededConcealedMelds, [], meldCombos);
    counts.set(candidatePair, c);

    for (const combo of meldCombos) {
      const allMelds = [...exposedDecomposed, ...combo];
      const sig =
        candidatePair +
        '|' +
        allMelds
          .map((m) => `${m.type}:${m.concealed ? 'c' : 'o'}:${m.kinds.join(',')}`)
          .sort()
          .join(';');
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        decompositions.push({
          kind: 'standard',
          melds: allMelds,
          pair: candidatePair,
        });
      }
    }
  }

  return decompositions;
}

export function isWinningHand(concealedTiles: Tile[], exposedMelds: Meld[]): boolean {
  const kinds = concealedTiles.map((t) => t.kind);
  return findAllWinningDecompositions(kinds, exposedMelds).length > 0;
}

export function getWaitingTileKinds(
  concealedTiles: Tile[],
  exposedMelds: Meld[]
): TileKind[] {
  const needed = (4 - exposedMelds.length) * 3 + 1;
  if (concealedTiles.length !== needed) return [];

  const baseKinds = concealedTiles.map((t) => t.kind);
  const waits: TileKind[] = [];

  for (const candidate of ALL_TILE_KINDS) {
    // Cannot wait on a 5th copy if already holding 4 in concealed hand
    const ownCount = baseKinds.filter((k) => k === candidate).length;
    if (ownCount >= 4) continue;

    if (findAllWinningDecompositions([...baseKinds, candidate], exposedMelds).length > 0) {
      waits.push(candidate);
    }
  }
  return waits;
}

export function getPossibleChows(hand: Tile[], discardedTile: Tile): ChowOption[] {
  const parsed = parseTileKind(discardedTile.kind);
  if (!isNumberSuit(parsed.suit) || typeof parsed.value !== 'number') {
    return [];
  }

  const num = parsed.value;
  const suit = parsed.suit;
  const options: ChowOption[] = [];

  const patterns: Array<[number, number, [number, number, number]]> = [
    [num - 2, num - 1, [num - 2, num - 1, num]],
    [num - 1, num + 1, [num - 1, num, num + 1]],
    [num + 1, num + 2, [num, num + 1, num + 2]],
  ];

  for (const [a, b, full] of patterns) {
    const kA = makeNumberKind(suit, a);
    const kB = makeNumberKind(suit, b);
    if (!kA || !kB) continue;

    const tileA = hand.find((t) => t.kind === kA);
    const tileB = hand.find((t) => t.kind === kB);
    if (tileA && tileB) {
      const k1 = makeNumberKind(suit, full[0])!;
      const k2 = makeNumberKind(suit, full[1])!;
      const k3 = makeNumberKind(suit, full[2])!;
      options.push({
        handTiles: [tileA, tileB],
        allKinds: [k1, k2, k3],
      });
    }
  }

  return options;
}

export function canPungTile(hand: Tile[], discardedTile: Tile): boolean {
  let count = 0;
  for (const t of hand) {
    if (t.kind === discardedTile.kind) count++;
  }
  return count >= 2;
}

export function canExposedKongTile(hand: Tile[], discardedTile: Tile): boolean {
  let count = 0;
  for (const t of hand) {
    if (t.kind === discardedTile.kind) count++;
  }
  return count >= 3;
}

export function getPossibleConcealedKongs(hand: Tile[]): TileKind[] {
  const map = new Map<TileKind, number>();
  for (const t of hand) {
    map.set(t.kind, (map.get(t.kind) ?? 0) + 1);
  }
  const result: TileKind[] = [];
  for (const [kind, count] of map.entries()) {
    if (count === 4) result.push(kind);
  }
  return result;
}

export function getPossibleAddedKongs(
  hand: Tile[],
  melds: Meld[]
): Array<{ tile: Tile; meldIndex: number }> {
  const result: Array<{ tile: Tile; meldIndex: number }> = [];
  melds.forEach((meld, meldIndex) => {
    if (meld.type !== 'pung') return;
    const pungKind = meld.tiles[0].kind;
    const matchingTile = hand.find((t) => t.kind === pungKind);
    if (matchingTile) {
      result.push({ tile: matchingTile, meldIndex });
    }
  });
  return result;
}
