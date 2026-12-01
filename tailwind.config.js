/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        urdu: ['"Noto Nastaliq Urdu"', 'serif'],
      },
      colors: {
        'emerald-deep': '#071D15',
        'emerald-forest': '#0A2E22',
        'crimson-royal': '#7A1724',
        'crimson-rose': '#962231',
        'gold-soft': '#E8C86E',
        'gold-champagne': '#D8B45A',
        'gold-burnished': '#B88B28',
        'ivory-canvas': '#FAF9F5',
        'ink-emerald': '#10241C',
      },
      spacing: {
        13: '3.25rem',
      },
      opacity: {
        2: '0.02',
        6: '0.06',
        8: '0.08',
        12: '0.12',
        88: '0.88',
      },
    },
  },
  plugins: [],
};
