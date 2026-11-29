import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

// Same palette as the portfolio so the two sites feel like one brand:
// beige surfaces, dark grey text, burnt-orange accent.
const warm = {
  50: '#EEE6E0', 100: '#E6DBD3', 200: '#DDD0C8', 300: '#C9BAB0', 400: '#A8998F',
  500: '#8A7C73', 600: '#6B5F58', 700: '#4F4743', 800: '#323232', 900: '#262626', 950: '#1F1F1F',
};
const accent = {
  50: '#EFE6DF', 100: '#EADBCF', 200: '#FDC3A0', 300: '#F99D6B', 400: '#EA7A3F',
  500: '#D95F22', 600: '#C2410C', 700: '#9A3412', 800: '#7C2D12', 900: '#5E2410', 950: '#431407',
};
const earth = {
  50: '#F6EEE9', 100: '#EBDDD3', 200: '#D9C2B1', 300: '#C2A28B', 400: '#A9826A',
  500: '#8F664F', 600: '#744F3C', 700: '#5C3F31', 800: '#463026', 900: '#33231C', 950: '#231813',
};

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        white: '#F3ECE6',
        slate: warm, gray: warm, zinc: warm,
        blue: accent, sky: accent, cyan: accent,
        indigo: earth, purple: earth, violet: earth,
      },
    },
  },
  plugins: [typography],
} satisfies Config;
