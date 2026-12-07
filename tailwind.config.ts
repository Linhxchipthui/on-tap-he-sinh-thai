import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#fdecef",
          100: "#fbd5db",
          200: "#f5aab6",
          300: "#ee7a8d",
          400: "#e54a63",
          500: "#d92540",
          600: "#c8102e",
          700: "#a50d26",
          800: "#850a1f",
          900: "#6b0819",
        },
        navy: {
          400: "#4d6bff",
          500: "#2448f0",
          600: "#1736d8",
          700: "#1129b0",
          800: "#0c1d86",
          900: "#0a1676",
          950: "#050b3a",
        },
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pop: {
          "0%": { transform: "scale(0.96)" },
          "60%": { transform: "scale(1.03)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        pop: "pop 0.2s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
