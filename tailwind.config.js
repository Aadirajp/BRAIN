/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFCF9',
          100: '#FBF9F5', // Canvas Alabaster
          200: '#F4EFE6', // Soft Parchment cards
          300: '#EBE4D5',
          400: '#E6DEC8', // Warm Sand hairline border
          500: '#D5C9B0',
        },
        espresso: {
          DEFAULT: '#1C1917', // Deep Espresso Charcoal
          soft: '#292524',
          muted: '#44403C',
          darker: '#141211',
          black: '#0D0C0B',
        },
        stone: {
          DEFAULT: '#78716C', // Warm Stone muted
          light: '#A8A29E',
          faint: '#E7E5E4',
          dark: '#2A2724',
          darkborder: '#38342F',
        },
        terracotta: {
          DEFAULT: '#C2593F', // Terracotta Clay primary
          hover: '#AB4D36',
          faint: '#FBF1EE',
          border: '#F0D4CB',
          glow: '#E06D50',
        },
        sage: {
          DEFAULT: '#2D6A4F', // Botanical Sage
          hover: '#24553F',
          faint: '#EEF6F2',
          border: '#C2DECFA',
        },
        ochre: {
          DEFAULT: '#B45309', // Warm Ochre
          hover: '#9A4608',
          faint: '#FEF7EE',
          border: '#F6D9B4',
        }
      },
      fontFamily: {
        serif: ['"Instrument Serif"', '"Fraunces"', 'Georgia', 'serif'],
        display: ['"Fraunces"', '"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'editorial': '0 8px 30px -12px rgba(28, 25, 23, 0.08)',
        'editorial-hover': '0 12px 36px -12px rgba(28, 25, 23, 0.12)',
        'editorial-sm': '0 2px 8px -2px rgba(28, 25, 23, 0.05)',
        'editorial-inner': 'inset 0 2px 4px 0 rgba(28, 25, 23, 0.04)',
        'dark-editorial': '0 8px 30px -12px rgba(0, 0, 0, 0.5)',
      }
    },
  },
  plugins: [],
}
