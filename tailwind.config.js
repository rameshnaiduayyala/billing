/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['DM Sans', 'sans-serif'], display: ['Manrope', 'sans-serif'] },
      colors: { ink: '#19231d', moss: '#58725b', leaf: '#86a987', paper: '#fbfcf8', line: '#dfe6dc' },
      boxShadow: { paper: '0 24px 70px rgba(42, 65, 43, .12)' },
    },
  },
  plugins: [],
}
