/** @type {import('tailwindcss').Config} */
export default {
  content: ['./*.html', './src/**/*.js'],
  theme: {
    extend: {
      colors: {
        // Kurumsal palet. Kontrast oranları (WCAG): beyaz/lacivert 10.4, beyaz/bakır-700 4.9
        lacivert: {
          50: '#EEF2FA',
          100: '#D9E1F2',
          200: '#B3C3E5',
          600: '#2A4BA0',
          DEFAULT: '#1E3A8A',
          800: '#18306F',
          900: '#13265A',
        },
        bakir: {
          100: '#F5EDE5',
          200: '#E8D6C4',
          300: '#D4B595',
          DEFAULT: '#B38B6D', // yalnızca dekoratif: ikon, çizgi, kenarlık
          700: '#8A6A4F', // üzerinde beyaz yazı olan butonlar
          800: '#6F543E',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
