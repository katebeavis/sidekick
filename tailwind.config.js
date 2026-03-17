/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        nord: {
          'polar-0': '#2e3440',
          'polar-1': '#3b4252',
          'polar-2': '#434c5e',
          'polar-3': '#4c566a',
          red:       '#bf616a',
          orange:    '#d08770',
          yellow:    '#ebcb8b',
          'yellow-dark': '#e4b860',
          green:     '#a3be8c',
          purple:    '#b48ead',
          'sea-green': '#8fbcbb',
          cyan:      '#88c0d0',
          frost:     '#81a1c1',
          blue:      '#5e81ac',
          salmon:    '#FC6E68',
        },
      },
    },
  },
  plugins: [],
}
