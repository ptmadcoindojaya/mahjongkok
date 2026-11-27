import { describe, expect, it } from 'vitest';
import {
  findAllWinningDecompositions,
  getPossibleChows,
  getWaitingTileKinds,
  isWinningHand,
} from '../handEvaluator';
import { evaluateWinningHand } from '../scoring';
import { createDeck, parseTileKind } from '../tiles';
import { Meld, Tile, TileKind } from '../types';

function makeTiles(kinds: TileKind[]): Tile[] {
  return kinds.map((kind, i) => {
    const parsed = parseTileKind(kind);
    return {
      id: `${kind}_t${i}`,
      kind,
      suit: parsed.suit,
      value: parsed.value,
      sortOrder: parsed.sortOrder,
    };
  });
}

describe('Hong Kong Mahjong Deck & Hand Evaluator', () => {
  it('generates exactly 136 tiles across 34 unique tile kinds (4 copies each)', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(136);
    const counts = new Map<TileKind, number>();
    for (const tile of deck) {
      counts.set(tile.kind, (counts.get(tile.kind) ?? 0) + 1);
    }
    expect(counts.size).toBe(34);
    for (const count of counts.values()) {
      expect(count).toBe(4);
    }
  });

  it('recognizes a standard Ping Hu (All Chows) concealed winning hand', () => {
    const hand = makeTiles([
      'dots_1', 'dots_2', 'dots_3',
      'bamboo_4', 'bamboo_5', 'bamboo_6',
      'char_7', 'char_8', 'char_9',
      'dots_5', 'dots_6', 'dots_7',
      'bamboo_2', 'bamboo_2',
    ]);
    expect(isWinningHand(hand, [])).toBe(true);

    const evalRes = evaluateWinningHand(hand, [], {
      isSelfDraw: true,
      roundWind: 'east',
      seatWind: 'east',
      winningTileKind: 'bamboo_2',
    });
    expect(evalRes.canWin).toBe(true);
    // Ping Hu (1) + Concealed (1) + Self Draw (1) = 3 Faan
    expect(evalRes.totalFaan).toBe(3);
  });

  it('recognizes Full Flush (Qing Yi Se) + All Pungs (Dui Dui Hu) scoring properly', () => {
    const hand = makeTiles([
      'bamboo_1', 'bamboo_1', 'bamboo_1',
      'bamboo_3', 'bamboo_3', 'bamboo_3',
      'bamboo_5', 'bamboo_5', 'bamboo_5',
      'bamboo_9', 'bamboo_9',
    ]);
    const exposed: Meld[] = [
      {
        type: 'pung',
        tiles: makeTiles(['bamboo_7', 'bamboo_7', 'bamboo_7']),
        fromPlayer: 1,
      },
    ];
    const evalRes = evaluateWinningHand(hand, exposed, {
      isSelfDraw: false,
      roundWind: 'east',
      seatWind: 'south',
      winningTileKind: 'bamboo_9',
    });
    expect(evalRes.canWin).toBe(true);
    // Full Flush (7) + All Pungs (3) = 10 Faan (Limit)
    expect(evalRes.totalFaan).toBe(10);
    expect(evalRes.isLimit).toBe(true);
  });

  it('recognizes Thirteen Orphans (Shi San Yao) as 13 Faan Limit', () => {
    const hand = makeTiles([
      'dots_1', 'dots_9',
      'bamboo_1', 'bamboo_9',
      'char_1', 'char_9',
      'wind_east', 'wind_south', 'wind_west', 'wind_north',
      'dragon_red', 'dragon_green', 'dragon_white',
      'dragon_red',
    ]);
    const evalRes = evaluateWinningHand(hand, [], {
      isSelfDraw: false,
      roundWind: 'east',
      seatWind: 'east',
      winningTileKind: 'dragon_red',
    });
    expect(evalRes.canWin).toBe(true);
    expect(evalRes.totalFaan).toBe(13);
    expect(evalRes.isLimit).toBe(true);
  });

  it('recognizes Seven Pairs (Qi Dui)', () => {
    const hand = makeTiles([
      'dots_1', 'dots_1',
      'dots_4', 'dots_4',
      'bamboo_2', 'bamboo_2',
      'bamboo_8', 'bamboo_8',
      'char_5', 'char_5',
      'wind_east', 'wind_east',
      'dragon_green', 'dragon_green',
    ]);
    const decomps = findAllWinningDecompositions(hand.map((t) => t.kind), []);
    expect(decomps.some((d) => d.kind === 'seven_pairs')).toBe(true);
  });

  it('computes waiting tiles (Tenpai / Kartu Tunggu) accurately', () => {
    const hand13 = makeTiles([
      'dots_1', 'dots_2', 'dots_3',
      'bamboo_2', 'bamboo_3', 'bamboo_4',
      'char_6', 'char_7', 'char_8',
      'dragon_red', 'dragon_red',
      'dots_4', 'dots_5',
    ]);
    const waits = getWaitingTileKinds(hand13, []);
    expect(waits).toEqual(['dots_3', 'dots_6']);
  });

  it('finds all possible Chow combinations for a discarded tile', () => {
    const hand = makeTiles(['dots_2', 'dots_3', 'dots_5', 'dots_6', 'wind_east']);
    const discarded = makeTiles(['dots_4'])[0];
    const chows = getPossibleChows(hand, discarded);
    // 2-3-4, 3-4-5, 4-5-6
    expect(chows).toHaveLength(3);
  });
});
