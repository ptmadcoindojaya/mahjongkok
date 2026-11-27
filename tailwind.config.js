/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        retro: ['"Silkscreen"', 'monospace'],
        vt: ['"VT323"', 'monospace'],
      },
      colors: {
        cafe: {
          woodDark: '#2c170b',
          woodMid: '#4d2914',
          woodLight: '#734122',
          feltDark: '#12332c',
          feltMid: '#1a4a3f',
          feltLight: '#236153',
          ivory: '#fdf6e3',
          ivoryShade: '#ebdcb9',
          jade: '#257054',
          jadeDark: '#174a37',
          crimson: '#d62828',
          emerald: '#1e8e5a',
          cobalt: '#1d4ed8',
          gold: '#f4b41a',
          goldDark: '#b87d0b',
          ink: '#1a120e',
        },
      },
      boxShadow: {
        pixel: '4px 4px 0px #1a120e',
        'pixel-sm': '2px 2px 0px #1a120e',
        'pixel-lg': '6px 6px 0px #1a120e',
        'pixel-gold': '0 0 0 2px #f4b41a, 4px 4px 0px #1a120e',
        tile: '0 4px 0 #174a37, 0 6px 0 #1a120e',
        'tile-hover': '0 8px 0 #174a37, 0 11px 0 rgba(26,18,14,0.85)',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-0.5deg)' },
          '50%': { transform: 'translateY(-4px) rotate(0.5deg)' },
        },
        popStamp: {
          '0%': { transform: 'scale(2.2) rotate(-8deg)', opacity: '0' },
          '60%': { transform: 'scale(0.92) rotate(2deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-2deg)', opacity: '1' },
        },
        tileDrop: {
          '0%': { transform: 'translateY(-14px) scale(1.12)', opacity: '0.7' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 2px #f4b41a, 0 0 12px rgba(244,180,26,0.55)' },
          '50%': { boxShadow: '0 0 0 3px #fde047, 0 0 22px rgba(253,224,71,0.9)' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 3.2s ease-in-out infinite',
        'pop-stamp': 'popStamp 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'tile-drop': 'tileDrop 0.22s ease-out forwards',
        'pulse-glow': 'pulseGlow 1.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
