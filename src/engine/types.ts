export type NumberSuit = 'dots' | 'bamboo' | 'char';
export type Suit = NumberSuit | 'wind' | 'dragon';

export type WindValue = 'east' | 'south' | 'west' | 'north';
export type DragonValue = 'red' | 'green' | 'white';

export type TileKind =
  | 'dots_1' | 'dots_2' | 'dots_3' | 'dots_4' | 'dots_5' | 'dots_6' | 'dots_7' | 'dots_8' | 'dots_9'
  | 'bamboo_1' | 'bamboo_2' | 'bamboo_3' | 'bamboo_4' | 'bamboo_5' | 'bamboo_6' | 'bamboo_7' | 'bamboo_8' | 'bamboo_9'
  | 'char_1' | 'char_2' | 'char_3' | 'char_4' | 'char_5' | 'char_6' | 'char_7' | 'char_8' | 'char_9'
  | 'wind_east' | 'wind_south' | 'wind_west' | 'wind_north'
  | 'dragon_red' | 'dragon_green' | 'dragon_white';

export interface Tile {
  id: string;
  kind: TileKind;
  suit: Suit;
  value: number | WindValue | DragonValue;
  sortOrder: number;
}

export type MeldType = 'chow' | 'pung' | 'kong_exposed' | 'kong_concealed';

export interface Meld {
  type: MeldType;
  tiles: Tile[];
  fromPlayer?: PlayerId;
  claimedTileId?: string;
}

export type PlayerId = 0 | 1 | 2 | 3;

export type BotPersonality = 'defensive' | 'aggressive' | 'high_faan';

export interface PlayerState {
  id: PlayerId;
  name: string;
  title: string;
  bio: string;
  isHuman: boolean;
  personality?: BotPersonality;
  seatWind: WindValue;
  hand: Tile[];
  melds: Meld[];
  discards: Tile[];
  score: number;
  speech?: string;
  speechKey: number;
}

export interface DecomposedMeld {
  type: 'chow' | 'pung' | 'kong';
  kinds: TileKind[];
  concealed: boolean;
}

export interface HandDecomposition {
  kind: 'standard' | 'seven_pairs' | 'thirteen_orphans';
  melds: DecomposedMeld[];
  pair?: TileKind;
}

export interface FaanItem {
  id: string;
  nameId: string;
  nameEn: string;
  faan: number;
  description: string;
}

export interface WinEvaluation {
  canWin: boolean;
  faanItems: FaanItem[];
  totalFaan: number;
  basePoints: number;
  isLimit: boolean;
  decomposition?: HandDecomposition;
}

export interface WinContext {
  isSelfDraw: boolean;
  roundWind: WindValue;
  seatWind: WindValue;
  isLastTile?: boolean;
  isAfterKong?: boolean;
  winningTileKind: TileKind;
}

export interface ChowOption {
  handTiles: [Tile, Tile];
  allKinds: [TileKind, TileKind, TileKind];
}

export interface PendingHumanClaim {
  discardedTile: Tile;
  discarderId: PlayerId;
  canHu: boolean;
  huEvaluation?: WinEvaluation;
  canKong: boolean;
  canPung: boolean;
  chowOptions: ChowOption[];
}

export type GamePhase =
  | 'menu'
  | 'playing_draw'
  | 'playing_discard'
  | 'waiting_claim'
  | 'round_over'
  | 'match_over';

export type TileSizePreset = 'normal' | 'large' | 'jumbo';

export interface GameSettings {
  minFaan: 0 | 1 | 3;
  tileSize: TileSizePreset;
  showLabels: boolean;
  showTenpaiHint: boolean;
  botSpeed: 'slow' | 'normal' | 'fast';
  soundEnabled: boolean;
  sfxVolume: number;
  bgmEnabled: boolean;
  bgmVolume: number;
  crtEnabled: boolean;
  autoSort: boolean;
}

export interface LogEntry {
  id: number;
  text: string;
  type: 'info' | 'action' | 'claim' | 'win' | 'system';
}

export interface CalloutBanner {
  id: number;
  text: string;
  subtext: string;
  chipText?: string;
  color: 'gold' | 'crimson' | 'emerald' | 'cobalt';
  intensity: 'normal' | 'big';
}

export interface ActiveSpeech {
  id: number;
  playerId: PlayerId;
  text: string;
  fading: boolean;
}

export interface RoundResult {
  type: 'zimo' | 'ron' | 'draw';
  winnerId?: PlayerId;
  loserId?: PlayerId;
  winningTile?: Tile;
  evaluation?: WinEvaluation;
  scoreDeltas: Record<PlayerId, number>;
  winnerHandSnapshot?: Tile[];
  winnerMeldsSnapshot?: Meld[];
}
