/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        tapete: {
          DEFAULT: '#1a3a2a',
          deep: '#143022',
        },
        crema: {
          DEFAULT: '#f3ecd5',
          soft: '#efe6c8',
        },
        dorado: {
          DEFAULT: '#d4af37',
          deep: '#b88f2d',
        },
        rojoCubano: {
          DEFAULT: '#c8102e',
          deep: '#9b0b23',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        domino: '0 18px 40px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
}

