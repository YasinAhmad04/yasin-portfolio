import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#03050a',
          900: '#060a14',
          800: '#0a1020',
          700: '#101932',
        },
        starlight: {
          100: '#f4f7ff',
          200: '#dce7ff',
          300: '#b8d0ff',
          400: '#7aa2ff',
          500: '#5482f6',
        },
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'sans-serif'],
        sans: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      boxShadow: {
        celestial: '0 0 40px -10px rgba(122, 162, 255, 0.28)',
        'celestial-lg': '0 24px 80px -16px rgba(3, 5, 10, 0.88), 0 0 48px -12px rgba(122, 162, 255, 0.2)',
      },
      animation: {
        'pulse-slow': 'pulseSlow 4.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        pulseSlow: {
          '0%, 100%': { opacity: '0.45', transform: 'scale(0.98)' },
          '50%': { opacity: '0.95', transform: 'scale(1.04)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
