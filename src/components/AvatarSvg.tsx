import React from 'react';
import { PlayerId } from '../engine/types';

interface AvatarSvgProps {
  playerId: PlayerId;
  className?: string;
}

/** Cozy Dave-the-Diver-inspired pixel-art cafe regular portraits (16x16 grid) */
export const AvatarSvg: React.FC<AvatarSvgProps> = React.memo(({ playerId, className = 'w-11 h-11' }) => {
  if (playerId === 0) {
    // Kamu (Player) — Cozy headband + warm cafe hoodie
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect width={16} height={16} fill="#1d4ed8" />
        <rect x={1} y={1} width={14} height={14} fill="#2563eb" />
        {/* Hair */}
        <rect x={4} y={2} width={8} height={3} fill="#1f140e" />
        <rect x={3} y={3} width={10} height={3} fill="#1f140e" />
        {/* Golden bandana */}
        <rect x={3} y={4} width={10} height={2} fill="#f4b41a" />
        <rect x={12} y={5} width={2} height={1} fill="#d97706" />
        {/* Face */}
        <rect x={4} y={6} width={8} height={5} fill="#f3c69f" />
        {/* Eyes & smile */}
        <rect x={5} y={7} width={2} height={2} fill="#1a120e" />
        <rect x={9} y={7} width={2} height={2} fill="#1a120e" />
        <rect x={6} y={7} width={1} height={1} fill="#ffffff" />
        <rect x={10} y={7} width={1} height={1} fill="#ffffff" />
        <rect x={7} y={10} width={2} height={1} fill="#b95c48" />
        {/* Cozy green jacket */}
        <rect x={3} y={11} width={10} height={5} fill="#15803d" />
        <rect x={6} y={11} width={4} height={5} fill="#fdf6e3" />
      </svg>
    );
  }

  if (playerId === 1) {
    // Pak Budi — Friendly uncle with glasses, mustache, and batik shirt
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect width={16} height={16} fill="#78350f" />
        <rect x={1} y={1} width={14} height={14} fill="#92400e" />
        {/* Salt-and-pepper hair */}
        <rect x={4} y={2} width={8} height={3} fill="#4b5563" />
        <rect x={3} y={3} width={2} height={3} fill="#9ca3af" />
        <rect x={11} y={3} width={2} height={3} fill="#9ca3af" />
        {/* Face */}
        <rect x={4} y={5} width={8} height={6} fill="#e8b489" />
        {/* Glasses */}
        <rect x={4} y={6} width={3} height={3} fill="#1a120e" />
        <rect x={9} y={6} width={3} height={3} fill="#1a120e" />
        <rect x={7} y={7} width={2} height={1} fill="#1a120e" />
        <rect x={5} y={7} width={1} height={1} fill="#bae6fd" />
        <rect x={10} y={7} width={1} height={1} fill="#bae6fd" />
        {/* Mustache */}
        <rect x={6} y={9} width={4} height={1} fill="#374151" />
        {/* Batik shirt */}
        <rect x={2} y={11} width={12} height={5} fill="#b45309" />
        <rect x={4} y={12} width={2} height={2} fill="#f4b41a" />
        <rect x={10} y={12} width={2} height={2} fill="#f4b41a" />
        <rect x={7} y={13} width={2} height={2} fill="#fef3c7" />
      </svg>
    );
  }

  if (playerId === 2) {
    // Teh Sari — Cheerful barista/cafe regular with hair bun & red apron
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect width={16} height={16} fill="#9f1239" />
        <rect x={1} y={1} width={14} height={14} fill="#be123c" />
        {/* Hair bun */}
        <rect x={6} y={1} width={4} height={2} fill="#29150e" />
        <rect x={5} y={2} width={6} height={1} fill="#f4b41a" />
        {/* Hair */}
        <rect x={3} y={3} width={10} height={5} fill="#29150e" />
        {/* Face */}
        <rect x={4} y={5} width={8} height={6} fill="#f7cfb0" />
        {/* Rosy cheeks & sparkling eyes */}
        <rect x={5} y={7} width={2} height={2} fill="#1a120e" />
        <rect x={9} y={7} width={2} height={2} fill="#1a120e" />
        <rect x={5} y={7} width={1} height={1} fill="#ffffff" />
        <rect x={9} y={7} width={1} height={1} fill="#ffffff" />
        <rect x={4} y={9} width={1} height={1} fill="#fb7185" />
        <rect x={11} y={9} width={1} height={1} fill="#fb7185" />
        <rect x={7} y={9} width={2} height={1} fill="#be123c" />
        {/* Cream top + crimson apron */}
        <rect x={3} y={11} width={10} height={5} fill="#fdf6e3" />
        <rect x={5} y={12} width={6} height={4} fill="#d62828" />
      </svg>
    );
  }

  // Bang Jaka — Cool sunglasses, slick hair, emerald dragon jacket
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect width={16} height={16} fill="#064e3b" />
      <rect x={1} y={1} width={14} height={14} fill="#065f46" />
      {/* Spiky pompadour */}
      <rect x={3} y={2} width={10} height={3} fill="#111827" />
      <rect x={5} y={1} width={7} height={2} fill="#1f2937" />
      {/* Face */}
      <rect x={4} y={5} width={8} height={6} fill="#e5b38a" />
      {/* Cool dark shades with gold glint */}
      <rect x={3} y={6} width={10} height={3} fill="#111827" />
      <rect x={4} y={7} width={2} height={1} fill="#f4b41a" />
      <rect x={9} y={7} width={2} height={1} fill="#f4b41a" />
      {/* Smirk */}
      <rect x={7} y={10} width={3} height={1} fill="#7c2d12" />
      {/* Jade dragon jacket */}
      <rect x={2} y={11} width={12} height={5} fill="#111827" />
      <rect x={4} y={11} width={8} height={5} fill="#15803d" />
      <rect x={7} y={12} width={2} height={3} fill="#f4b41a" />
    </svg>
  );
});

AvatarSvg.displayName = 'AvatarSvg';
