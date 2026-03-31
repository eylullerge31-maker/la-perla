import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        rose: {
          DEFAULT: '#E09C9B',
          dark: '#C47878',
          deep: '#A85A5A',
          pale: '#F5E0E0',
        },
        gold: {
          DEFAULT: '#C9A84C',
          light: '#E2C97E',
          pale: '#F0E0B0',
        },
        brown: {
          DEFAULT: '#7A3A3A',
          mid: '#A85A5A',
          dark: '#8C4848',
        },
        cream: '#FDF5F5',
      },
      fontFamily: {
        serif: ['Cormorant Garamond', 'serif'],
        sans: ['Jost', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
