import React, { useState } from 'react';
import { getTileNameId } from '../engine/tiles';
import { Tile } from '../engine/types';
import { TileSvg } from './TileSvg';

interface TileButtonProps {
  tile: Tile;
  size?: 'xs' | 'sm' | 'md' | 'lg';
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
  xs: 'w-7 h-9',
  sm: 'w-8 h-11 sm:w-9 sm:h-12',
  md: 'w-11 h-[3.75rem] sm:w-12 sm:h-[4.1rem] md:w-[3.25rem] md:h-[4.4rem]',
  lg: 'w-14 h-[4.8rem] sm:w-16 sm:h-[5.4rem]',
};

export const TileButton: React.FC<TileButtonProps> = ({
  tile,
  size = 'md',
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

  const baseClass = `relative inline-block select-none ${SIZE_CLASSES[size]}`;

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
          isNewDraw ? 'ml-2 sm:ml-3 animate-tile-drop' : ''
        }`}
      >
        <TileSvg kind={tile.kind} showLabel={showLabel} />
        {isNewDraw && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-cafe-gold text-cafe-ink font-pixel text-[7px] px-1 py-0.5 border border-cafe-ink leading-none whitespace-nowrap shadow-pixel-sm">
            BARU
          </span>
        )}
        {hasTenpaiHint && (
          <span
            title="Buang kartu ini untuk masuk kondisi Menunggu (Tenpai)!"
            className="absolute -top-2 -right-1 w-3.5 h-3.5 bg-cafe-crimson text-cafe-gold border border-cafe-ink flex items-center justify-center font-pixel text-[8px] leading-none"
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
