import React from 'react';
import { getTileNameId } from '../engine/tiles';
import { Meld } from '../engine/types';
import { TileBackSvg, TileSvg } from './TileSvg';

interface MeldDisplayProps {
  melds: Meld[];
  showLabels: boolean;
  compact?: boolean;
}

export const MeldDisplay: React.FC<MeldDisplayProps> = ({
  melds,
  showLabels,
  compact = false,
}) => {
  if (melds.length === 0) return null;

  const tileSize = compact ? 'w-6 h-8' : 'w-8 h-11 sm:w-9 sm:h-12';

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
