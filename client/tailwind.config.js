/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0f1117',
        card: '#1a1f2e',
        border: '#2a3045',
        accent: '#3b82f6',
      },
    },
  },
  plugins: [],
};
