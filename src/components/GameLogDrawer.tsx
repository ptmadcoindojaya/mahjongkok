import React from 'react';
import { ScrollText, X } from 'lucide-react';
import { LogEntry } from '../engine/types';

interface GameLogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  logs: LogEntry[];
}

export const GameLogDrawer: React.FC<GameLogDrawerProps> = ({ isOpen, onClose, logs }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-80 max-w-[90vw] bg-[#21120a] border-l-4 border-cafe-ink shadow-pixel-lg flex flex-col">
      <div className="flex items-center justify-between px-3 py-2.5 bg-cafe-woodMid border-b-4 border-cafe-ink">
        <div className="flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-cafe-gold" />
          <span className="font-pixel text-[10px] text-cafe-gold">CATATAN PERMAINAN</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="pixel-btn bg-cafe-crimson text-cafe-ivory p-1"
          aria-label="Tutup Catatan"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto pixel-scroll p-3 space-y-1.5 font-vt text-lg">
        {logs.length === 0 ? (
          <div className="text-cafe-ivory/50 text-center mt-8">Belum ada catatan langkah.</div>
        ) : (
          logs.map((entry) => {
            const colorClass =
              entry.type === 'win'
                ? 'bg-cafe-gold/20 border-cafe-gold text-cafe-gold'
                : entry.type === 'claim'
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                : entry.type === 'system'
                ? 'bg-cafe-woodMid/70 border-cafe-gold/40 text-amber-200'
                : 'bg-[#170c07] border-cafe-ink text-cafe-ivory/90';
            return (
              <div
                key={entry.id}
                className={`border px-2.5 py-1.5 leading-snug ${colorClass}`}
              >
                {entry.text}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
