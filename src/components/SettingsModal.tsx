import React from 'react';
import { Home, Monitor, Music, RotateCcw, Settings, Volume2, X } from 'lucide-react';
import { GameSettings } from '../engine/types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onNewMatch: () => void;
  onRequestExitToMenu: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdate,
  onNewMatch,
  onRequestExitToMenu,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="pixel-panel w-full max-w-lg max-h-[90vh] flex flex-col bg-[#2b180e] text-cafe-ivory overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-cafe-woodMid border-b-4 border-cafe-ink shrink-0">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-cafe-gold" />
            <h2 className="font-pixel text-xs text-cafe-gold">PENGATURAN MEJA</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-cafe-crimson text-cafe-ivory p-1"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 font-vt text-xl overflow-y-auto pixel-scroll">
          {/* Min Faan */}
          <div>
            <label className="font-pixel text-[10px] text-cafe-gold block mb-1.5">
              SYARAT MINIMAL FAAN (MENANG)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([0, 1, 3] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdate({ minFaan: val })}
                  className={`pixel-btn py-1.5 font-pixel text-[9px] ${
                    settings.minFaan === val
                      ? 'bg-cafe-gold text-cafe-ink'
                      : 'bg-cafe-woodMid text-cafe-ivory/80'
                  }`}
                >
                  {val === 0 ? '0 (Santai)' : val === 1 ? '1 Faan' : '3 (Pro HK)'}
                </button>
              ))}
            </div>
          </div>

          {/* Tile Size Selector */}
          <div>
            <label className="font-pixel text-[10px] text-cafe-gold block mb-1.5">
              UKURAN KARTU DI TANGAN & MELD
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['normal', 'Normal'],
                  ['large', 'Besar'],
                  ['jumbo', 'Jumbo'],
                ] as const
              ).map(([sz, label]) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onUpdate({ tileSize: sz })}
                  className={`pixel-btn py-1.5 font-pixel text-[9px] ${
                    settings.tileSize === sz
                      ? 'bg-cafe-gold text-cafe-ink'
                      : 'bg-cafe-woodMid text-cafe-ivory/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-base text-cafe-ivory/70 mt-1 leading-tight">
              Default &quot;Besar&quot; nyaman dibaca di layar laptop; pilih &quot;Jumbo&quot; untuk kartu ekstra lega!
            </p>
          </div>

          {/* Bot Speed */}
          <div>
            <label className="font-pixel text-[10px] text-cafe-gold block mb-1.5">
              KECEPATAN AI BOT
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['slow', 'Santai'],
                  ['normal', 'Normal'],
                  ['fast', 'Cepat'],
                ] as const
              ).map(([spd, label]) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onUpdate({ botSpeed: spd })}
                  className={`pixel-btn py-1.5 font-pixel text-[9px] ${
                    settings.botSpeed === spd
                      ? 'bg-cafe-gold text-cafe-ink'
                      : 'bg-cafe-woodMid text-cafe-ivory/80'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Separate BGM & SFX Audio Controls */}
          <div className="space-y-2 border-t-2 border-cafe-ink pt-3">
            <div className="font-pixel text-[10px] text-cafe-gold">AUDIO KAFE LO-FI & SFX</div>

            {/* BGM Toggle + Volume */}
            <div className="bg-[#1f120b] border border-cafe-ink px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-cafe-gold shrink-0" />
                  <div>
                    <div className="text-lg leading-none text-cafe-ivory">Musik Latar (BGM)</div>
                    <div className="text-sm text-cafe-ivory/65 leading-tight">
                      Lo-fi bossa-nova warkop (makin seru saat Tenpai!)
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.bgmEnabled}
                  onChange={(e) => onUpdate({ bgmEnabled: e.target.checked })}
                  className="w-5 h-5 accent-cafe-gold cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2.5 pt-0.5">
                <span className="font-pixel text-[8px] text-cafe-ivory/70 w-10">VOL</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.bgmVolume * 100)}
                  disabled={!settings.bgmEnabled}
                  onChange={(e) => onUpdate({ bgmVolume: Number(e.target.value) / 100 })}
                  className="flex-1 accent-cafe-gold cursor-pointer disabled:opacity-40"
                />
                <span className="font-pixel text-[8px] text-cafe-gold w-9 text-right">
                  {Math.round(settings.bgmVolume * 100)}%
                </span>
              </div>
            </div>

            {/* SFX Toggle + Volume */}
            <div className="bg-[#1f120b] border border-cafe-ink px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-lg leading-none text-cafe-ivory">Efek Suara (SFX)</div>
                    <div className="text-sm text-cafe-ivory/65 leading-tight">
                      Suara klak kartu kayu, teriakan Pung/Chow, & skor tally
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
                  className="w-5 h-5 accent-cafe-gold cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2.5 pt-0.5">
                <span className="font-pixel text-[8px] text-cafe-ivory/70 w-10">VOL</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  disabled={!settings.soundEnabled}
                  onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) / 100 })}
                  className="flex-1 accent-emerald-400 cursor-pointer disabled:opacity-40"
                />
                <span className="font-pixel text-[8px] text-emerald-400 w-9 text-right">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Visual & Helper Toggles */}
          <div className="space-y-2 border-t-2 border-cafe-ink pt-3">
            <label className="flex items-center justify-between gap-3 bg-[#1f120b] border border-cafe-ink px-3 py-2 cursor-pointer">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-amber-300 shrink-0" />
                <div>
                  <div className="text-lg leading-none text-cafe-ivory">Efek Layar CRT</div>
                  <div className="text-sm text-cafe-ivory/65 leading-tight">
                    Garis scanline tipis, vinyet hangat & nuansa TV tabung retro
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.crtEnabled}
                onChange={(e) => onUpdate({ crtEnabled: e.target.checked })}
                className="w-5 h-5 accent-cafe-gold cursor-pointer"
              />
            </label>

            {[
              {
                key: 'showLabels' as const,
                label: 'Label Angka & Huruf di Kartu',
                desc: 'Tampilkan angka 1-9 / T-S-B-U di pojok kartu',
              },
              {
                key: 'showTenpaiHint' as const,
                label: 'Bantuan Kartu Tunggu (Tenpai ★)',
                desc: 'Tampilkan kartu apa saja yang ditunggu untuk menang',
              },
              {
                key: 'autoSort' as const,
                label: 'Sortir Kartu Otomatis',
                desc: 'Rapikan tanganmu otomatis setiap selesai giliran',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 bg-[#1f120b] border border-cafe-ink px-3 py-2 cursor-pointer"
              >
                <div>
                  <div className="text-lg leading-none text-cafe-ivory">{item.label}</div>
                  <div className="text-sm text-cafe-ivory/65 leading-tight">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => onUpdate({ [item.key]: e.target.checked })}
                  className="w-5 h-5 accent-cafe-gold cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t-2 border-cafe-ink">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onNewMatch();
                  onClose();
                }}
                className="pixel-btn bg-cafe-crimson text-cafe-ivory px-3 py-2 font-pixel text-[9px] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Mulai Match Baru
              </button>
              <button
                type="button"
                onClick={onRequestExitToMenu}
                className="pixel-btn bg-cafe-woodLight text-cafe-ivory px-3 py-2 font-pixel text-[9px] flex items-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5 text-cafe-gold" />
                Keluar ke Menu Utama
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-cafe-emerald text-cafe-ivory px-4 py-2 font-pixel text-[10px]"
            >
              Simpan & Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
