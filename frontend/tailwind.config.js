/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ECF5EF',
          100: '#D8EBE0',
          200: '#B2D7C1',
          300: '#82BE9C',
          400: '#4EA074',
          500: '#1D824E',
          600: '#14693D',
          700: '#115833',
          800: '#0E4629',
          900: '#0B3721',
        },
        gold: {
          50: '#FAF7EE',
          100: '#F4ECD4',
          200: '#E8D7A4',
          300: '#DABF71',
          400: '#CCA446',
          500: '#B88D2A',
          600: '#9E7220',
        },
        surface: '#F7F8F7',
      }
    },
  },
  plugins: [],
}
