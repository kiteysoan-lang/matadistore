/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eef5ff', 100: '#d9e9ff', 600: '#1768b2', 700: '#164e86', 900: '#113c72' },
        emerald: { 600: '#07966f' }
      },
      boxShadow: { card: '0 10px 30px rgba(17, 60, 114, .08)' }
    }
  },
  plugins: []
};
