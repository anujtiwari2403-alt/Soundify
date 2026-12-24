/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        spotify: {
          green: '#1DB954',
          greenHover: '#1ED760',
          black: '#000000',
          base: '#121212',
          elevated: '#181818',
          highlight: '#282828',
          press: '#1A1A1A',
          card: '#181818',
          cardHover: '#282828',
          text: '#FFFFFF',
          subdued: '#B3B3B3',
          muted: '#727272',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
