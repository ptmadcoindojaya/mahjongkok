import React from 'react';
import { CalloutBanner } from '../engine/types';

/** Subtle, readable CRT scanlines + warm cafe phosphor vignette overlay */
export const CrtOverlay: React.FC<{ enabled: boolean }> = React.memo(({ enabled }) => {
  if (!enabled) return null;
  return <div className="crt-overlay" aria-hidden="true" />;
});
CrtOverlay.displayName = 'CrtOverlay';

const BURST_PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 85 + (i % 3) * 42;
  const dx = Math.round(Math.cos(angle) * dist);
  const dy = Math.round(Math.sin(angle) * dist);
  const colors = ['#f4b41a', '#fde047', '#d62828', '#1e8e5a', '#38bdf8', '#fdf6e3'];
  return {
    id: i,
    dx,
    dy,
    size: 7 + (i % 3) * 4,
    color: colors[i % colors.length],
  };
});

/** Balatro-style punchy callout stamp + pixel particle burst + floating chip popup */
export const CalloutJuiceOverlay: React.FC<{ callout: CalloutBanner | null }> = ({ callout }) => {
  if (!callout) return null;

  const colorClasses =
    callout.color === 'gold'
      ? 'bg-cafe-gold text-cafe-ink'
      : callout.color === 'crimson'
      ? 'bg-cafe-crimson text-cafe-ivory'
      : callout.color === 'emerald'
      ? 'bg-cafe-emerald text-cafe-ivory'
      : 'bg-cafe-cobalt text-cafe-ivory';

  return (
    <div
      key={callout.id}
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      {/* Radial Pixel Particle Burst */}
      <div className="relative flex items-center justify-center">
        {BURST_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="pixel-burst-particle"
            style={
              {
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                '--dx': `${p.dx}px`,
                '--dy': `${p.dy}px`,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Floating Juicy Score / Bonus Chip */}
        {callout.chipText && (
          <div className="animate-float-score-up absolute -top-14 left-1/2 -translate-x-1/2 bg-cafe-ink text-cafe-gold border-2 border-cafe-gold px-3 py-1 font-pixel text-xs sm:text-sm whitespace-nowrap shadow-pixel">
            {callout.chipText}
          </div>
        )}

        {/* Main Bouncy Pixel Stamp */}
        <div
          className={`animate-pop-stamp px-6 py-4 border-4 border-cafe-ink shadow-pixel-lg text-center ${colorClasses}`}
        >
          <div
            className={`font-pixel tracking-wider drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)] ${
              callout.intensity === 'big' ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl'
            }`}
          >
            {callout.text}
          </div>
          <div className="font-vt text-2xl mt-1 font-bold">{callout.subtext}</div>
        </div>
      </div>
    </div>
  );
};
