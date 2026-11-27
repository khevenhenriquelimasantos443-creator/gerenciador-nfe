/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ECFDF3',
          100: '#D1FADF',
          500: '#16A34A',
          600: '#15803D',
          700: '#166534',
        },
        ink: {
          DEFAULT: '#0F172A',
          muted: '#64748B',
          faint: '#94A3B8',
        },
        surface: '#F8FAFC',
        prot: '#3B82F6',
        carb: '#F59E0B',
        gord: '#EC4899',
        water: '#0EA5E9',
      },
    },
  },
  plugins: [],
};
