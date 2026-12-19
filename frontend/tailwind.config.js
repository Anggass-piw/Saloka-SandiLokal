/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          navy: "#16324F",
          light: "#234B75",
          soft: "#EAF0F6",
        },
        clay: {
          DEFAULT: "#B55B34",
          soft: "#FBEDE6",
        },
        gold: {
          DEFAULT: "#C48A2C",
          soft: "#FBF3E2",
        },
        sand: {
          50: "#FBF8F3",
          100: "#F5F0E8",
          200: "#E5DDD0",
          300: "#D3C7B5",
        },
      },
      boxShadow: {
        card: "0 18px 50px -32px rgba(22, 50, 79, 0.35)",
        lift: "0 22px 45px -26px rgba(22, 50, 79, 0.4)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        sheetUp: {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp 0.28s ease-out both",
        sheetUp: "sheetUp 0.26s ease-out both",
      },
    },
  },
  plugins: [],
};
