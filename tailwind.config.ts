import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  safelist: ['btn-primary', 'btn-rose', 'btn-gold', 'btn-ghost', 'btn-prize', 'btn-danger', 'btn-sm'],
  theme: {
    extend: {
      colors: {
        cream: '#FBF7FC',
        beige: '#F3E8F6',
        sand: '#E4D2EC',
        brown: { DEFAULT: '#3E2349', soft: '#6F5880', deep: '#2B1635' },
        rose: { DEFAULT: 'var(--rose)', soft: 'var(--rose-soft)', deep: 'var(--rose-deep)' },
        gold: { DEFAULT: 'var(--gold)', light: 'var(--gold-light)', dark: 'var(--gold-dark)' },
        prize: { DEFAULT: '#25794B', soft: '#DDF0E4' },
        danger: '#A33A3A',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'] },
      boxShadow: {
        card: '0 18px 40px -18px rgba(62,35,73,.45), 0 2px 6px rgba(62,35,73,.12)',
        soft: '0 6px 20px -10px rgba(62,35,73,.35)',
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.3)', opacity: '0' }, '60%': { transform: 'scale(1.18)', opacity: '1' }, '100%': { transform: 'scale(1)' } },
        ring: { '0%': { boxShadow: '0 0 0 0 rgba(37,121,75,.5)' }, '100%': { boxShadow: '0 0 0 14px rgba(37,121,75,0)' } },
        draw: { to: { strokeDashoffset: '0' } },
        rise: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        pop: 'pop .6s cubic-bezier(.2,.9,.3,1.2) both',
        ring: 'ring 1.6s ease-out infinite',
        rise: 'rise .35s ease-out both',
      },
    },
  },
  plugins: [],
};
export default config;
