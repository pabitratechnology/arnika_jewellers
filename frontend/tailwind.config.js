/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emeraldDeep: '#092522',
        tealPrimary: '#0D5759',
        tealSecondary: '#135E60',
        ivory: '#FBF8F2',
        antiqueGold: '#B99A62',
        sage: '#D8E6DF',
        textPrimary: '#252D2A',
        textSecondary: '#75817C',
        borderWarm: '#E8E7DF',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
