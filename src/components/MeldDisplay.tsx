import React from 'react';
import { getTileNameId } from '../engine/tiles';
import { Meld, TileSizePreset } from '../engine/types';
import { TileBackSvg, TileSvg } from './TileSvg';

interface MeldDisplayProps {
  melds: Meld[];
  showLabels: boolean;
  compact?: boolean;
  sizePreset?: TileSizePreset;
}

const MELD_PRESET_CLASSES: Record<TileSizePreset, string> = {
  normal: 'w-9 h-[3.1rem] sm:w-10 sm:h-[3.4rem] lg:w-[2.95rem] lg:h-[4rem]',
  large: 'w-10 h-[3.4rem] sm:w-[2.9rem] sm:h-[3.95rem] md:w-[3.2rem] md:h-[4.35rem] lg:w-[3.5rem] lg:h-[4.75rem]',
  jumbo: 'w-11 h-[3.75rem] sm:w-[3.2rem] sm:h-[4.35rem] md:w-[3.6rem] md:h-[4.9rem] lg:w-[3.95rem] lg:h-[5.35rem]',
};

export const MeldDisplay: React.FC<MeldDisplayProps> = ({
  melds,
  showLabels,
  compact = false,
  sizePreset = 'large',
}) => {
  if (melds.length === 0) return null;

  const tileSize = compact
    ? 'w-7 h-9 sm:w-8 sm:h-11'
    : MELD_PRESET_CLASSES[sizePreset];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {melds.map((meld, mIdx) => {
        const badge =
          meld.type === 'chow'
            ? 'CHOW'
            : meld.type === 'pung'
            ? 'PUNG'
            : 'KONG';
        return (
          <div
            key={mIdx}
            className="relative flex items-end gap-[1px] bg-black/35 border-2 border-cafe-ink p-1 rounded-[2px]"
            title={`${badge}: ${meld.tiles.map((t) => getTileNameId(t.kind)).join(', ')}`}
          >
            {meld.tiles.map((t, tIdx) => {
              const showBack = meld.type === 'kong_concealed' && (tIdx === 0 || tIdx === 3);
              return (
                <div
                  key={t.id}
                  className={`${tileSize} ${
                    t.id === meld.claimedTileId ? 'ring-1 ring-cafe-gold' : ''
                  }`}
                >
                  {showBack ? (
                    <TileBackSvg />
                  ) : (
                    <TileSvg kind={t.kind} showLabel={showLabels} />
                  )}
                </div>
              );
            })}
            <span className="absolute -top-2 left-1 bg-cafe-ink text-cafe-gold font-pixel text-[6px] px-1 leading-tight">
              {badge}
            </span>
          </div>
        );
      })}
    </div>
  );
};
