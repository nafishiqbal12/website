/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // The values are in src/index.css. "brand" has a fixed value so that opacity works.
      colors: {
        paper: 'var(--hx-paper)',
        sheet: 'var(--hx-sheet)',
        panel: 'var(--hx-panel)',
        ink: 'var(--hx-ink)',
        soft: 'var(--hx-soft)',
        line: 'var(--hx-line)',
        hover: 'var(--hx-hover)',
        calm: 'var(--hx-calm)',
        accent: 'var(--hx-accent)',
        brand: '#1c6b47',
        button: 'var(--hx-button)',
        risk: 'var(--hx-risk-ink)',
      },
    },
  },
  plugins: [],
};
