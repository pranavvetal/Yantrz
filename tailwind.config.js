/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#23272e',
        amberAccent: '#e0a82e',
        coolGray: '#d8dce3',
        surface: '#f2f3f5',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['var(--font-source-serif)', 'Source Serif 4', 'Georgia', 'serif'],
      },
      borderRadius: {
        editorial: '3px',
      },
    },
  },
  plugins: [],
};
