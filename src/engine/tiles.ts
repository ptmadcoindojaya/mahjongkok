import { DragonValue, NumberSuit, Suit, Tile, TileKind, WindValue } from './types';

export const WIND_ORDER: WindValue[] = ['east', 'south', 'west', 'north'];
export const DRAGON_ORDER: DragonValue[] = ['red', 'green', 'white'];
export const NUMBER_SUITS: NumberSuit[] = ['dots', 'bamboo', 'char'];

export const ALL_TILE_KINDS: TileKind[] = [
  'dots_1', 'dots_2', 'dots_3', 'dots_4', 'dots_5', 'dots_6', 'dots_7', 'dots_8', 'dots_9',
  'bamboo_1', 'bamboo_2', 'bamboo_3', 'bamboo_4', 'bamboo_5', 'bamboo_6', 'bamboo_7', 'bamboo_8', 'bamboo_9',
  'char_1', 'char_2', 'char_3', 'char_4', 'char_5', 'char_6', 'char_7', 'char_8', 'char_9',
  'wind_east', 'wind_south', 'wind_west', 'wind_north',
  'dragon_red', 'dragon_green', 'dragon_white',
];

export const TERMINAL_AND_HONOR_KINDS: TileKind[] = [
  'dots_1', 'dots_9',
  'bamboo_1', 'bamboo_9',
  'char_1', 'char_9',
  'wind_east', 'wind_south', 'wind_west', 'wind_north',
  'dragon_red', 'dragon_green', 'dragon_white',
];

export function parseTileKind(kind: TileKind): {
  suit: Suit;
  value: number | WindValue | DragonValue;
  sortOrder: number;
} {
  const sortOrder = ALL_TILE_KINDS.indexOf(kind);
  const [suitStr, valStr] = kind.split('_');
  const suit = suitStr as Suit;
  if (suit === 'dots' || suit === 'bamboo' || suit === 'char') {
    return { suit, value: Number(valStr), sortOrder };
  }
  if (suit === 'wind') {
    return { suit, value: valStr as WindValue, sortOrder };
  }
  return { suit: 'dragon', value: valStr as DragonValue, sortOrder };
}

export function createDeck(): Tile[] {
  const deck: Tile[] = [];
  for (const kind of ALL_TILE_KINDS) {
    const { suit, value, sortOrder } = parseTileKind(kind);
    for (let copy = 0; copy < 4; copy++) {
      deck.push({
        id: `${kind}_${copy}`,
        kind,
        suit,
        value,
        sortOrder,
      });
    }
  }
  return deck;
}

export function shuffleDeck(deck: Tile[]): Tile[] {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sortTiles(tiles: Tile[]): Tile[] {
  return [...tiles].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.id.localeCompare(b.id);
  });
}

export function sortTileKinds(kinds: TileKind[]): TileKind[] {
  return [...kinds].sort((a, b) => ALL_TILE_KINDS.indexOf(a) - ALL_TILE_KINDS.indexOf(b));
}

export function isNumberSuit(suit: Suit): suit is NumberSuit {
  return suit === 'dots' || suit === 'bamboo' || suit === 'char';
}

export function isHonorKind(kind: TileKind): boolean {
  return kind.startsWith('wind_') || kind.startsWith('dragon_');
}

export function isTerminalKind(kind: TileKind): boolean {
  if (isHonorKind(kind)) return false;
  const num = Number(kind.split('_')[1]);
  return num === 1 || num === 9;
}

export function isSimpleKind(kind: TileKind): boolean {
  return !isHonorKind(kind) && !isTerminalKind(kind);
}

export function makeNumberKind(suit: NumberSuit, num: number): TileKind | null {
  if (num < 1 || num > 9) return null;
  return `${suit}_${num}` as TileKind;
}

export function getWindNameId(wind: WindValue): string {
  switch (wind) {
    case 'east': return 'Timur';
    case 'south': return 'Selatan';
    case 'west': return 'Barat';
    case 'north': return 'Utara';
  }
}

export function getWindChar(wind: WindValue): string {
  switch (wind) {
    case 'east': return '東';
    case 'south': return '南';
    case 'west': return '西';
    case 'north': return '北';
  }
}

export function getSuitNameId(suit: Suit): string {
  switch (suit) {
    case 'dots': return 'Bola (Tong)';
    case 'bamboo': return 'Bambu (Suo)';
    case 'char': return 'Huruf (Wan)';
    case 'wind': return 'Angin';
    case 'dragon': return 'Naga';
  }
}

export function getTileNameId(kind: TileKind): string {
  const { suit, value } = parseTileKind(kind);
  switch (suit) {
    case 'dots': return `${value} Bola`;
    case 'bamboo': return `${value} Bambu`;
    case 'char': return `${value} Wan`;
    case 'wind': return `Angin ${getWindNameId(value as WindValue)}`;
    case 'dragon': {
      const d = value as DragonValue;
      if (d === 'red') return 'Naga Merah (Zhong)';
      if (d === 'green') return 'Naga Hijau (Fa)';
      return 'Naga Putih (Bai)';
    }
  }
}

export function getTileShortBadge(kind: TileKind): string {
  const { suit, value } = parseTileKind(kind);
  switch (suit) {
    case 'dots': return `${value}B`;
    case 'bamboo': return `${value}S`;
    case 'char': return `${value}W`;
    case 'wind': {
      const w = value as WindValue;
      return w === 'east' ? 'T' : w === 'south' ? 'S' : w === 'west' ? 'B' : 'U';
    }
    case 'dragon': {
      const d = value as DragonValue;
      return d === 'red' ? 'M' : d === 'green' ? 'H' : 'P';
    }
  }
}
