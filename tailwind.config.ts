import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#07080b",
          900: "#0c0e13",
          850: "#11141a",
          800: "#161a22",
          700: "#1e232d",
          600: "#2a303c",
          500: "#3a4150",
          400: "#5d6577",
          300: "#8a91a1",
          200: "#b8bdc9",
          100: "#e4e6ec",
        },
        accent: {
          DEFAULT: "#c9a86a",
          soft: "#e7d3a7",
          dim: "#8f774a",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 10px 30px -12px rgba(0,0,0,0.6)",
        glow: "0 0 0 1px rgba(201,168,106,0.25), 0 8px 30px -8px rgba(201,168,106,0.25)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "sheet-up": {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        pop: {
          "0%": { transform: "scale(1)" },
          "40%": { transform: "scale(1.25)" },
          "100%": { transform: "scale(1)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s cubic-bezier(0.2,0.8,0.2,1) both",
        "sheet-up": "sheet-up 0.32s cubic-bezier(0.2,0.8,0.2,1) both",
        "fade-in": "fade-in 0.2s ease-out both",
        "scale-in": "scale-in 0.22s cubic-bezier(0.2,0.8,0.2,1) both",
        pop: "pop 0.3s ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
