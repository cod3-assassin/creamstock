/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: { 50: '#FDFBF7', 100: '#F7F1E8', 200: '#EDE3D3' },
        berry: { 500: '#C2185B', 600: '#9C1148' },
        mint: { 500: '#1E8E7E' },
        mango: { 500: '#E89B1C' },
        chili: { 500: '#C0392B' },
        cocoa: { 900: '#2B1E16', 600: '#5C4636', 400: '#8B7A6B' },
        sky: { 500: '#2D6CDF' },
      },
      fontFamily: {
        display: ['Fraunces', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: { sm: '8px', md: '12px', lg: '20px' },
      boxShadow: { soft: '0 2px 8px rgba(43,30,22,0.06)' },
    },
  },
  plugins: [],
};