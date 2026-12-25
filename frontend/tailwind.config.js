/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(['bg', 'side', 'soft', 'ink', 'muted', 'line', 'danger'].map((n) => [n, token(n)])),
      fontFamily: { sans: ['"Onest Variable"', 'system-ui', 'sans-serif'] },
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
