import React from 'react';
import { getTileNameId, parseTileKind } from '../engine/tiles';
import { TileKind } from '../engine/types';

interface TileSvgProps {
  kind: TileKind;
  showLabel?: boolean;
  className?: string;
}

const C = {
  ink: '#1a120e',
  ivory: '#fdf6e3',
  ivoryHi: '#fffdf7',
  ivoryShade: '#e8d7b0',
  jade: '#257054',
  jadeDark: '#164735',
  red: '#d62828',
  redDark: '#991b1b',
  redHi: '#ff6b6b',
  green: '#15803d',
  greenDark: '#0f5132',
  greenHi: '#4ade80',
  blue: '#1d4ed8',
  blueDark: '#172554',
  blueHi: '#60a5fa',
  gold: '#f4b41a',
  goldDark: '#b47409',
  white: '#ffffff',
};

/** Renders a 2D ASCII pixel-art bitmap onto an SVG group */
function PixelBitmap({
  rows,
  x,
  y,
  color,
  shadowColor,
}: {
  rows: string[];
  x: number;
  y: number;
  color: string;
  shadowColor?: string;
}) {
  const rects: React.ReactNode[] = [];
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] === '#') {
        if (shadowColor) {
          rects.push(
            <rect
              key={`s-${rx}-${ry}`}
              x={x + rx}
              y={y + ry + 1}
              width={1}
              height={1}
              fill={shadowColor}
              opacity={0.28}
            />
          );
        }
        rects.push(
          <rect
            key={`p-${rx}-${ry}`}
            x={x + rx}
            y={y + ry}
            width={1}
            height={1}
            fill={color}
          />
        );
      }
    }
  });
  return <g>{rects}</g>;
}

/** Crisp pixel circle for Dots/Bola */
function PixelDot({
  cx,
  cy,
  r,
  color,
  ringColor,
}: {
  cx: number;
  cy: number;
  r: 'sm' | 'md' | 'lg';
  color: string;
  ringColor?: string;
}) {
  if (r === 'sm') {
    // 5x5 pixel circle
    return (
      <g>
        <rect x={cx - 1} y={cy - 2} width={3} height={5} fill={C.ink} />
        <rect x={cx - 2} y={cy - 1} width={5} height={3} fill={C.ink} />
        <rect x={cx - 1} y={cy - 1} width={3} height={3} fill={color} />
        <rect x={cx} y={cy} width={1} height={1} fill={C.ivoryHi} />
      </g>
    );
  }
  if (r === 'md') {
    // 7x7 pixel circle
    return (
      <g>
        <rect x={cx - 2} y={cy - 3} width={5} height={7} fill={C.ink} />
        <rect x={cx - 3} y={cy - 2} width={7} height={5} fill={C.ink} />
        <rect x={cx - 2} y={cy - 2} width={5} height={5} fill={color} />
        <rect x={cx - 1} y={cy - 1} width={3} height={3} fill={ringColor ?? C.ivory} />
        <rect x={cx} y={cy} width={1} height={1} fill={color} />
      </g>
    );
  }
  // 9x9 pixel circle
  return (
    <g>
      <rect x={cx - 3} y={cy - 4} width={7} height={9} fill={C.ink} />
      <rect x={cx - 4} y={cy - 3} width={9} height={7} fill={C.ink} />
      <rect x={cx - 3} y={cy - 3} width={7} height={7} fill={color} />
      <rect x={cx - 2} y={cy - 2} width={5} height={5} fill={C.ivory} />
      <rect x={cx - 1} y={cy - 1} width={3} height={3} fill={ringColor ?? color} />
      <rect x={cx} y={cy} width={1} height={1} fill={C.ivoryHi} />
    </g>
  );
}

/** Crisp pixel bamboo stalk */
function PixelBambooStalk({
  x,
  y,
  h,
  color,
  hi,
}: {
  x: number;
  y: number;
  h: number;
  color: string;
  hi: string;
}) {
  const mid = Math.floor(h / 2);
  return (
    <g>
      {/* dark outline */}
      <rect x={x - 1} y={y} width={5} height={h} fill={C.ink} />
      {/* stalk body */}
      <rect x={x} y={y + 1} width={3} height={h - 2} fill={color} />
      {/* top & bottom caps */}
      <rect x={x} y={y + 1} width={3} height={1} fill={hi} />
      {/* bamboo middle joint */}
      <rect x={x - 1} y={y + mid} width={5} height={1} fill={C.ink} />
      <rect x={x} y={y + mid - 1} width={3} height={1} fill={C.ivory} />
      {/* vertical gleam */}
      <rect x={x} y={y + 2} width={1} height={Math.max(1, mid - 3)} fill={hi} />
      <rect x={x} y={y + mid + 1} width={1} height={Math.max(1, h - mid - 3)} fill={hi} />
    </g>
  );
}

// Crisp pixel bitmaps for Chinese Numerals 1-9 (11 wide x 8 tall)
const NUMERAL_BITMAPS: Record<number, string[]> = {
  1: [
    '...........',
    '...........',
    '...........',
    '.#########.',
    '...........',
    '...........',
    '...........',
  ],
  2: [
    '...........',
    '..#######..',
    '...........',
    '...........',
    '.#########.',
    '...........',
    '...........',
  ],
  3: [
    '..#######..',
    '...........',
    '...#####...',
    '...........',
    '.#########.',
    '...........',
    '...........',
  ],
  4: [
    '.#########.',
    '.#..#.#..#.',
    '.#..#.#..#.',
    '.#.#...#.#.',
    '.#.......#.',
    '.#########.',
    '...........',
  ],
  5: [
    '..#######..',
    '.....#.....',
    '..######...',
    '....#..#...',
    '....#..#...',
    '.#########.',
    '...........',
  ],
  6: [
    '.....#.....',
    '.#########.',
    '...........',
    '...#...#...',
    '..#.....#..',
    '.#.......#.',
    '...........',
  ],
  7: [
    '....#......',
    '....#......',
    '.#########.',
    '....#......',
    '....#....#.',
    '.....####..',
    '...........',
  ],
  8: [
    '...........',
    '...#...#...',
    '...#...#...',
    '..#.....#..',
    '.#.......#.',
    '#.........#',
    '...........',
  ],
  9: [
    '....#......',
    '.#######...',
    '....#..#...',
    '...#...#...',
    '..#....#.#.',
    '.#......##.',
    '...........',
  ],
};

// Crisp pixel bitmap for 萬 (Wan) (13 wide x 12 tall)
const WAN_BITMAP: string[] = [
  '...#.....#...',
  '.###########.',
  '...#.....#...',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '.#....#....#.',
  '.#..#####..#.',
  '.#....#..#.#.',
  '.#......###..',
];

// Winds bitmaps (15 wide x 17 tall)
const WIND_BITMAPS: Record<string, string[]> = {
  // 東 (East / Timur)
  east: [
    '.......#.......',
    '..###########..',
    '.......#.......',
    '...#########...',
    '...#...#...#...',
    '...#########...',
    '...#...#...#...',
    '...#########...',
    '.......#.......',
    '.....#.#.#.....',
    '....#..#..#....',
    '...#...#...#...',
    '..#....#....#..',
    '.#.....#.....#.',
    '.......#.......',
  ],
  // 南 (South / Selatan)
  south: [
    '.......#.......',
    '.#############.',
    '.......#.......',
    '..###########..',
    '..#.........#..',
    '..#..#...#..#..',
    '..#...#.#...#..',
    '..#.#######.#..',
    '..#....#....#..',
    '..#.#######.#..',
    '..#....#....#..',
    '..#....#....#..',
    '..#....#...##..',
    '..#.........#..',
    '...............',
  ],
  // 西 (West / Barat)
  west: [
    '.#############.',
    '.....#...#.....',
    '.....#...#.....',
    '..###########..',
    '..#..#...#..#..',
    '..#..#...#..#..',
    '..#.#.....#.#..',
    '..#.#.....###..',
    '..#.........#..',
    '..#.........#..',
    '..###########..',
    '..#.........#..',
    '...............',
  ],
  // 北 (North / Utara)
  north: [
    '....#....#.....',
    '....#....#.....',
    '....#....#..#..',
    '.####....#.#...',
    '....#....##....',
    '....#....#.....',
    '....#....#.....',
    '...##....#.....',
    '.##.#....#...#.',
    '....#....#...#.',
    '....#.....####.',
    '....#..........',
  ],
};

// Dragon bitmaps
const DRAGON_RED_BITMAP: string[] = [
  '......###......',
  '......###......',
  '..###########..',
  '..##..###..##..',
  '..##..###..##..',
  '..##..###..##..',
  '..###########..',
  '......###......',
  '......###......',
  '......###......',
  '......###......',
  '......###......',
  '......###......',
  '.......#.......',
];

// 發 (Green Dragon)
const DRAGON_GREEN_BITMAP: string[] = [
  '..####...#..#..',
  '.....#..#.#....',
  '....#....#..#..',
  '...#.#..#.#....',
  '..#...##...#...',
  '.#..######..#..',
  '.....#..#......',
  '..##########...',
  '.....#..#......',
  '...###..###....',
  '...#.#..#.#..#.',
  '..#..#..#..##..',
  '.#.......###...',
  '...............',
];

function renderDotsArt(val: number) {
  switch (val) {
    case 1:
      // Iconic ornate 1-Bola floral pixel medallion
      return (
        <g>
          {/* Outer dark border */}
          <rect x={8} y={8} width={12} height={18} fill={C.ink} />
          <rect x={6} y={10} width={16} height={14} fill={C.ink} />
          <rect x={5} y={12} width={18} height={10} fill={C.ink} />
          {/* Cobalt flower body */}
          <rect x={8} y={9} width={12} height={16} fill={C.blue} />
          <rect x={6} y={11} width={16} height={12} fill={C.blue} />
          {/* Emerald ring */}
          <rect x={9} y={11} width={10} height={12} fill={C.ivory} />
          <rect x={8} y={12} width={12} height={10} fill={C.ivory} />
          <rect x={9} y={12} width={10} height={10} fill={C.green} />
          {/* Crimson center */}
          <rect x={11} y={14} width={6} height={6} fill={C.red} />
          {/* Gold petals & core spark */}
          <rect x={13} y={10} width={2} height={1} fill={C.gold} />
          <rect x={13} y={23} width={2} height={1} fill={C.gold} />
          <rect x={7} y={16} width={1} height={2} fill={C.gold} />
          <rect x={20} y={16} width={1} height={2} fill={C.gold} />
          <rect x={13} y={16} width={2} height={2} fill={C.gold} />
          <rect x={13} y={16} width={1} height={1} fill={C.ivoryHi} />
        </g>
      );
    case 2:
      return (
        <g>
          <PixelDot cx={14} cy={11} r="lg" color={C.green} ringColor={C.greenHi} />
          <PixelDot cx={14} cy={23} r="lg" color={C.blue} ringColor={C.blueHi} />
        </g>
      );
    case 3:
      return (
        <g>
          <PixelDot cx={9} cy={9} r="md" color={C.blue} />
          <PixelDot cx={14} cy={17} r="md" color={C.red} />
          <PixelDot cx={19} cy={25} r="md" color={C.green} />
        </g>
      );
    case 4:
      return (
        <g>
          <PixelDot cx={9} cy={11} r="md" color={C.blue} />
          <PixelDot cx={19} cy={11} r="md" color={C.green} />
          <PixelDot cx={9} cy={23} r="md" color={C.green} />
          <PixelDot cx={19} cy={23} r="md" color={C.blue} />
        </g>
      );
    case 5:
      return (
        <g>
          <PixelDot cx={9} cy={9} r="md" color={C.blue} />
          <PixelDot cx={19} cy={9} r="md" color={C.green} />
          <PixelDot cx={14} cy={17} r="md" color={C.red} />
          <PixelDot cx={9} cy={25} r="md" color={C.green} />
          <PixelDot cx={19} cy={25} r="md" color={C.blue} />
        </g>
      );
    case 6:
      return (
        <g>
          <PixelDot cx={9} cy={9} r="sm" color={C.green} />
          <PixelDot cx={19} cy={9} r="sm" color={C.green} />
          <PixelDot cx={9} cy={18} r="sm" color={C.red} />
          <PixelDot cx={19} cy={18} r="sm" color={C.red} />
          <PixelDot cx={9} cy={25} r="sm" color={C.red} />
          <PixelDot cx={19} cy={25} r="sm" color={C.red} />
        </g>
      );
    case 7:
      return (
        <g>
          <PixelDot cx={8} cy={8} r="sm" color={C.green} />
          <PixelDot cx={14} cy={10} r="sm" color={C.green} />
          <PixelDot cx={20} cy={12} r="sm" color={C.green} />
          <PixelDot cx={9} cy={19} r="sm" color={C.red} />
          <PixelDot cx={19} cy={19} r="sm" color={C.red} />
          <PixelDot cx={9} cy={26} r="sm" color={C.red} />
          <PixelDot cx={19} cy={26} r="sm" color={C.red} />
        </g>
      );
    case 8:
      return (
        <g>
          <PixelDot cx={9} cy={8} r="sm" color={C.blue} />
          <PixelDot cx={19} cy={8} r="sm" color={C.blue} />
          <PixelDot cx={9} cy={14} r="sm" color={C.blue} />
          <PixelDot cx={19} cy={14} r="sm" color={C.blue} />
          <PixelDot cx={9} cy={20} r="sm" color={C.blue} />
          <PixelDot cx={19} cy={20} r="sm" color={C.blue} />
          <PixelDot cx={9} cy={26} r="sm" color={C.blue} />
          <PixelDot cx={19} cy={26} r="sm" color={C.blue} />
        </g>
      );
    case 9:
    default:
      return (
        <g>
          <PixelDot cx={8} cy={9} r="sm" color={C.blue} />
          <PixelDot cx={14} cy={9} r="sm" color={C.blue} />
          <PixelDot cx={20} cy={9} r="sm" color={C.blue} />
          <PixelDot cx={8} cy={17} r="sm" color={C.red} />
          <PixelDot cx={14} cy={17} r="sm" color={C.red} />
          <PixelDot cx={20} cy={17} r="sm" color={C.red} />
          <PixelDot cx={8} cy={25} r="sm" color={C.green} />
          <PixelDot cx={14} cy={25} r="sm" color={C.green} />
          <PixelDot cx={20} cy={25} r="sm" color={C.green} />
        </g>
      );
  }
}

function renderBambooArt(val: number) {
  switch (val) {
    case 1:
      // Iconic pixel-art 1-Bamboo Sparrow / Peacock (Burung Pipit)
      return (
        <g>
          {/* Bamboo perch twig */}
          <rect x={6} y={26} width={16} height={2} fill={C.greenDark} />
          <rect x={7} y={26} width={14} height={1} fill={C.greenHi} />
          {/* Tail feathers (cobalt + green) */}
          <rect x={8} y={21} width={4} height={5} fill={C.blue} />
          <rect x={12} y={22} width={4} height={5} fill={C.green} />
          <rect x={16} y={21} width={4} height={5} fill={C.blue} />
          <rect x={9} y={24} width={2} height={1} fill={C.gold} />
          <rect x={17} y={24} width={2} height={1} fill={C.gold} />
          {/* Bird plump body */}
          <rect x={9} y={13} width={10} height={9} fill={C.ink} />
          <rect x={10} y={14} width={8} height={7} fill={C.green} />
          {/* Red breast / wing */}
          <rect x={10} y={15} width={5} height={5} fill={C.red} />
          <rect x={11} y={16} width={3} height={2} fill={C.redHi} />
          <rect x={15} y={16} width={3} height={4} fill={C.greenHi} />
          {/* Head & crest */}
          <rect x={11} y={8} width={7} height={6} fill={C.ink} />
          <rect x={12} y={9} width={5} height={4} fill={C.green} />
          <rect x={13} y={7} width={3} height={2} fill={C.red} />
          {/* Eye & Golden Beak */}
          <rect x={15} y={10} width={1} height={1} fill={C.white} />
          <rect x={18} y={10} width={3} height={2} fill={C.gold} />
          <rect x={18} y={11} width={2} height={1} fill={C.goldDark} />
        </g>
      );
    case 2:
      return (
        <g>
          <PixelBambooStalk x={12} y={6} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={12} y={18} h={10} color={C.green} hi={C.greenHi} />
        </g>
      );
    case 3:
      return (
        <g>
          <PixelBambooStalk x={12} y={6} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={7} y={18} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={17} y={18} h={10} color={C.green} hi={C.greenHi} />
        </g>
      );
    case 4:
      return (
        <g>
          <PixelBambooStalk x={7} y={6} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={17} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={7} y={18} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={17} y={18} h={10} color={C.blue} hi={C.blueHi} />
        </g>
      );
    case 5:
      return (
        <g>
          <PixelBambooStalk x={6} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={18} y={6} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={12} y={12} h={10} color={C.red} hi={C.redHi} />
          <PixelBambooStalk x={6} y={18} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={18} y={18} h={10} color={C.green} hi={C.greenHi} />
        </g>
      );
    case 6:
      return (
        <g>
          <PixelBambooStalk x={6} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={12} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={18} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={6} y={18} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={12} y={18} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={18} y={18} h={10} color={C.blue} hi={C.blueHi} />
        </g>
      );
    case 7:
      return (
        <g>
          <PixelBambooStalk x={12} y={5} h={7} color={C.red} hi={C.redHi} />
          <PixelBambooStalk x={6} y={13} h={7} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={12} y={13} h={7} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={18} y={13} h={7} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={6} y={21} h={7} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={12} y={21} h={7} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={18} y={21} h={7} color={C.green} hi={C.greenHi} />
        </g>
      );
    case 8:
      return (
        <g>
          {/* Classic 8-Bamboo M/W symmetry */}
          <PixelBambooStalk x={6} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={18} y={6} h={10} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={6} y={18} h={10} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={18} y={18} h={10} color={C.blue} hi={C.blueHi} />
          {/* Inner M/W angled pixel strokes */}
          <rect x={10} y={8} width={2} height={3} fill={C.green} />
          <rect x={12} y={11} width={2} height={4} fill={C.green} />
          <rect x={14} y={11} width={2} height={4} fill={C.green} />
          <rect x={16} y={8} width={2} height={3} fill={C.green} />
          <rect x={10} y={23} width={2} height={3} fill={C.blue} />
          <rect x={12} y={19} width={2} height={4} fill={C.blue} />
          <rect x={14} y={19} width={2} height={4} fill={C.blue} />
          <rect x={16} y={23} width={2} height={3} fill={C.blue} />
        </g>
      );
    case 9:
    default:
      return (
        <g>
          <PixelBambooStalk x={6} y={5} h={7} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={12} y={5} h={7} color={C.red} hi={C.redHi} />
          <PixelBambooStalk x={18} y={5} h={7} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={6} y={13} h={7} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={12} y={13} h={7} color={C.red} hi={C.redHi} />
          <PixelBambooStalk x={18} y={13} h={7} color={C.blue} hi={C.blueHi} />
          <PixelBambooStalk x={6} y={21} h={7} color={C.green} hi={C.greenHi} />
          <PixelBambooStalk x={12} y={21} h={7} color={C.red} hi={C.redHi} />
          <PixelBambooStalk x={18} y={21} h={7} color={C.blue} hi={C.blueHi} />
        </g>
      );
  }
}

function renderCharArt(val: number) {
  const numRows = NUMERAL_BITMAPS[val] ?? NUMERAL_BITMAPS[1];
  return (
    <g>
      <PixelBitmap rows={numRows} x={8} y={6} color={C.blueDark} shadowColor={C.blue} />
      <PixelBitmap rows={WAN_BITMAP} x={7} y={15} color={C.red} shadowColor={C.redDark} />
    </g>
  );
}

function renderWindArt(wind: string) {
  const rows = WIND_BITMAPS[wind] ?? WIND_BITMAPS.east;
  const yOffset = Math.floor((24 - rows.length) / 2) + 5;
  return (
    <PixelBitmap rows={rows} x={6} y={yOffset} color={C.blueDark} shadowColor={C.blue} />
  );
}

function renderDragonArt(dragon: string) {
  if (dragon === 'red') {
    return (
      <PixelBitmap rows={DRAGON_RED_BITMAP} x={6} y={10} color={C.red} shadowColor={C.redDark} />
    );
  }
  if (dragon === 'green') {
    return (
      <PixelBitmap rows={DRAGON_GREEN_BITMAP} x={6} y={10} color={C.green} shadowColor={C.greenDark} />
    );
  }
  // White Dragon (Baak Ban) — Authentic Hong Kong cobalt pixel picture frame
  return (
    <g>
      {/* Outer cobalt frame */}
      <rect x={6} y={7} width={16} height={20} fill={C.blue} />
      <rect x={7} y={8} width={14} height={18} fill={C.ivory} />
      {/* Inner ornate dashed cobalt border */}
      <rect x={8} y={9} width={12} height={16} fill={C.blueDark} />
      <rect x={9} y={10} width={10} height={14} fill={C.ivory} />
      {/* Decorative corner notches */}
      <rect x={7} y={7} width={2} height={2} fill={C.blueHi} />
      <rect x={19} y={7} width={2} height={2} fill={C.blueHi} />
      <rect x={7} y={25} width={2} height={2} fill={C.blueHi} />
      <rect x={19} y={25} width={2} height={2} fill={C.blueHi} />
      {/* Subtle inner sparkle */}
      <rect x={13} y={16} width={2} height={2} fill={C.ivoryShade} />
    </g>
  );
}

function getCornerLabel(kind: TileKind): { text: string; color: string } {
  const { suit, value } = parseTileKind(kind);
  if (suit === 'dots') return { text: String(value), color: C.blue };
  if (suit === 'bamboo') return { text: String(value), color: C.green };
  if (suit === 'char') return { text: String(value), color: C.red };
  if (suit === 'wind') {
    const map: Record<string, string> = { east: 'T', south: 'S', west: 'B', north: 'U' };
    return { text: map[String(value)] ?? 'A', color: C.blueDark };
  }
  const dMap: Record<string, { text: string; color: string }> = {
    red: { text: 'M', color: C.red },
    green: { text: 'H', color: C.green },
    white: { text: 'P', color: C.blue },
  };
  return dMap[String(value)] ?? { text: 'N', color: C.ink };
}

export const TileSvg: React.FC<TileSvgProps> = React.memo(
  ({ kind, showLabel = true, className = 'w-full h-full' }) => {
    const { suit, value } = parseTileKind(kind);
    const label = getCornerLabel(kind);

    return (
      <svg
        viewBox="0 0 28 38"
        shapeRendering="crispEdges"
        className={className}
        role="img"
        aria-label={getTileNameId(kind)}
      >
        {/* Outer thick pixel outline */}
        <rect x={1} y={0} width={26} height={38} fill={C.ink} />
        <rect x={0} y={1} width={28} height={36} fill={C.ink} />

        {/* 3D Jade Bottom Tile Thickness */}
        <rect x={1} y={32} width={26} height={5} fill={C.jade} />
        <rect x={1} y={35} width={26} height={2} fill={C.jadeDark} />

        {/* Creamy Ivory Tile Face */}
        <rect x={2} y={2} width={24} height={30} fill={C.ivory} />
        {/* Top-left bright bevel */}
        <rect x={2} y={2} width={24} height={1} fill={C.ivoryHi} />
        <rect x={2} y={2} width={1} height={29} fill={C.ivoryHi} />
        {/* Bottom-right warm shade bevel */}
        <rect x={2} y={31} width={24} height={1} fill={C.ivoryShade} />
        <rect x={25} y={3} width={1} height={29} fill={C.ivoryShade} />

        {/* Center Tile Art */}
        {suit === 'dots' && renderDotsArt(Number(value))}
        {suit === 'bamboo' && renderBambooArt(Number(value))}
        {suit === 'char' && renderCharArt(Number(value))}
        {suit === 'wind' && renderWindArt(String(value))}
        {suit === 'dragon' && renderDragonArt(String(value))}

        {/* Optional Crisp Beginner Corner Index */}
        {showLabel && (
          <g>
            <rect x={2} y={2} width={7} height={7} fill={C.ivoryHi} opacity={0.92} />
            <text
              x={5.5}
              y={7.5}
              textAnchor="middle"
              fill={label.color}
              fontSize="6.5"
              fontWeight="bold"
              fontFamily="'Silkscreen', monospace"
            >
              {label.text}
            </text>
          </g>
        )}
      </svg>
    );
  }
);

TileSvg.displayName = 'TileSvg';

export const TileBackSvg: React.FC<{
  className?: string;
  orientation?: 'vertical' | 'horizontal';
}> = React.memo(({ className = 'w-full h-full', orientation = 'vertical' }) => {
  if (orientation === 'horizontal') {
    return (
      <svg viewBox="0 0 32 22" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x={1} y={0} width={30} height={22} fill={C.ink} />
        <rect x={0} y={1} width={32} height={20} fill={C.ink} />
        <rect x={2} y={2} width={28} height={14} fill={C.jade} />
        <rect x={2} y={16} width={28} height={4} fill={C.ivoryShade} />
        <rect x={4} y={4} width={24} height={10} fill={C.jadeDark} />
        <rect x={5} y={5} width={22} height={8} fill={C.jade} />
        <rect x={6} y={6} width={2} height={2} fill={C.gold} />
        <rect x={24} y={6} width={2} height={2} fill={C.gold} />
        <rect x={6} y={10} width={2} height={2} fill={C.gold} />
        <rect x={24} y={10} width={2} height={2} fill={C.gold} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 28 38" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect x={1} y={0} width={26} height={38} fill={C.ink} />
      <rect x={0} y={1} width={28} height={36} fill={C.ink} />
      {/* Ivory base edge */}
      <rect x={1} y={32} width={26} height={5} fill={C.ivoryShade} />
      <rect x={1} y={35} width={26} height={2} fill="#cbb994" />
      {/* Jade back face */}
      <rect x={2} y={2} width={24} height={30} fill={C.jade} />
      <rect x={4} y={4} width={20} height={26} fill={C.jadeDark} />
      <rect x={5} y={5} width={18} height={24} fill={C.jade} />
      {/* Cozy pixel gold corners & diamond */}
      <rect x={6} y={6} width={2} height={2} fill={C.gold} />
      <rect x={20} y={6} width={2} height={2} fill={C.gold} />
      <rect x={6} y={26} width={2} height={2} fill={C.gold} />
      <rect x={20} y={26} width={2} height={2} fill={C.gold} />
      <rect x={13} y={14} width={2} height={6} fill={C.gold} opacity={0.85} />
      <rect x={11} y={16} width={6} height={2} fill={C.gold} opacity={0.85} />
    </svg>
  );
});

TileBackSvg.displayName = 'TileBackSvg';
