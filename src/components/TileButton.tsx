import React, { useState } from 'react';
import { getTileNameId } from '../engine/tiles';
import { Tile, TileSizePreset } from '../engine/types';
import { TileSvg } from './TileSvg';

interface TileButtonProps {
  tile: Tile;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  handPreset?: TileSizePreset;
  showLabel?: boolean;
  interactive?: boolean;
  selected?: boolean;
  isNewDraw?: boolean;
  isLatestDiscard?: boolean;
  hasTenpaiHint?: boolean;
  idleIndex?: number;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

const SIZE_CLASSES: Record<NonNullable<TileButtonProps['size']>, string> = {
  xs: 'w-8 h-11 sm:w-9 sm:h-[3.1rem] lg:w-10 lg:h-[3.4rem]',
  sm: 'w-10 h-[3.4rem] sm:w-11 sm:h-[3.75rem]',
  md: 'w-[3.2rem] h-[4.35rem] sm:w-[3.7rem] sm:h-[5rem] md:w-[4.15rem] md:h-[5.65rem] lg:w-[4.6rem] lg:h-[6.25rem]',
  lg: 'w-16 h-[5.4rem] sm:w-[4.5rem] sm:h-[6.1rem]',
};

export const HAND_TILE_PRESET_CLASSES: Record<TileSizePreset, string> = {
  normal:
    'w-11 h-[3.75rem] sm:w-[3.25rem] sm:h-[4.4rem] md:w-[3.45rem] md:h-[4.7rem] lg:w-[3.75rem] lg:h-[5.1rem]',
  large:
    'w-[3.2rem] h-[4.35rem] sm:w-[3.7rem] sm:h-[5rem] md:w-[4.15rem] md:h-[5.65rem] lg:w-[4.6rem] lg:h-[6.25rem]',
  jumbo:
    'w-[3.45rem] h-[4.7rem] sm:w-[4.05rem] sm:h-[5.5rem] md:w-[4.6rem] md:h-[6.25rem] lg:w-[5.15rem] lg:h-[7rem]',
};

export const TileButton: React.FC<TileButtonProps> = ({
  tile,
  size = 'md',
  handPreset,
  showLabel = true,
  interactive = false,
  selected = false,
  isNewDraw = false,
  isLatestDiscard = false,
  hasTenpaiHint = false,
  idleIndex,
  onClick,
  onDoubleClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const titleText = getTileNameId(tile.kind);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; hovering: boolean }>({
    rx: 0,
    ry: 0,
    hovering: false,
  });

  const resolvedSizeClass = handPreset ? HAND_TILE_PRESET_CLASSES[handPreset] : SIZE_CLASSES[size];
  const baseClass = `relative inline-block shrink-0 select-none ${resolvedSizeClass}`;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5; // -0.5 .. 0.5
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    setTilt({
      rx: Math.round(-ny * 22),
      ry: Math.round(nx * 24),
      hovering: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, hovering: false });
    onMouseLeave?.();
  };

  if (interactive) {
    // Dynamic Balatro-style 3D lift + spring scale + cursor tilt
    const dynamicTransform = selected
      ? `perspective(420px) translateY(-18px) scale(1.09) rotateX(${tilt.rx * 0.5}deg) rotateY(${tilt.ry * 0.5}deg)`
      : tilt.hovering
      ? `perspective(420px) translateY(-13px) scale(1.08) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
      : undefined;

    const shouldBreathe = idleIndex !== undefined && !selected && !tilt.hovering && !isNewDraw;

    return (
      <button
        type="button"
        title={`${titleText}${selected ? ' (Klik lagi untuk Buang)' : ''}`}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => {
          setTilt((prev) => ({ ...prev, hovering: true }));
          onMouseEnter?.();
        }}
        onMouseLeave={handleLeave}
        style={{
          transform: dynamicTransform,
          transition:
            'transform 150ms cubic-bezier(0.22, 1.35, 0.36, 1), filter 120ms ease',
          animationDelay: shouldBreathe ? `${(idleIndex ?? 0) * 110}ms` : undefined,
        }}
        className={`${baseClass} cursor-pointer focus:outline-none ${
          selected
            ? 'z-30 ring-2 ring-cafe-gold rounded-[2px] drop-shadow-[0_12px_0_rgba(26,18,14,0.9)]'
            : tilt.hovering
            ? 'z-20 drop-shadow-[0_10px_0_rgba(26,18,14,0.85)]'
            : 'drop-shadow-[0_4px_0_rgba(26,18,14,0.75)]'
        } ${shouldBreathe ? 'animate-tile-breathe' : ''} ${
          isNewDraw ? 'ml-3 sm:ml-4 animate-tile-drop' : ''
        }`}
      >
        <TileSvg kind={tile.kind} showLabel={showLabel} />
        {isNewDraw && (
          <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-cafe-gold text-cafe-ink font-pixel text-[8px] px-1.5 py-0.5 border-2 border-cafe-ink leading-none whitespace-nowrap shadow-pixel-sm">
            BARU
          </span>
        )}
        {hasTenpaiHint && (
          <span
            title="Buang kartu ini untuk masuk kondisi Menunggu (Tenpai)!"
            className="absolute -top-2 -right-1 w-4 h-4 bg-cafe-crimson text-cafe-gold border border-cafe-ink flex items-center justify-center font-pixel text-[9px] leading-none"
          >
            ★
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      title={titleText}
      style={{
        animationDelay: idleIndex !== undefined ? `${idleIndex * 110}ms` : undefined,
      }}
      className={`${baseClass} drop-shadow-[0_2px_0_rgba(26,18,14,0.65)] ${
        isLatestDiscard ? 'animate-pulse-glow rounded-[2px] animate-tile-drop' : ''
      } ${idleIndex !== undefined ? 'animate-tile-breathe' : ''}`}
    >
      <TileSvg kind={tile.kind} showLabel={showLabel} />
    </div>
  );
};
