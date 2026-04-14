/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0B2A6B',
          light: '#1A3D8A',
          dark: '#071C4A',
        },
        rail: {
          red: '#E8003D',
          'red-light': '#FF1A54',
          'red-bg': '#FFF0F3',
        },
        surface: '#F7F8FC',
        muted: '#8B95A8',
      },
      fontFamily: {
        sans: [
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}
