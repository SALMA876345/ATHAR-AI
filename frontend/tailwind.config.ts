import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF8F4",
        sand: {
          DEFAULT: "#E5DDD0",
          light: "#F5F1E9",
          dark: "#CFC3B0",
        },
        palm: {
          DEFAULT: "#1E4A38",
          light: "#2B634C",
          dark: "#143326",
        },
        terracotta: {
          DEFAULT: "#B66A50",
          light: "#CC8268",
          dark: "#945039",
        },
        charcoal: {
          DEFAULT: "#1C2420",
          muted: "#536058",
        },
        gold: {
          DEFAULT: "#C3A36B",
          light: "#DFC99F",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"IBM Plex Sans Arabic"', '"Segoe UI"', '"Tahoma"', "system-ui", "sans-serif"],
        serif: ['"Playfair Display"', '"Amiri"', '"Palatino Linotype"', '"Traditional Arabic"', "Georgia", "serif"],
        arabic: ['"IBM Plex Sans Arabic"', '"Segoe UI"', '"Tahoma"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 36px rgba(28, 36, 32, 0.055)",
        card: "0 2px 14px rgba(28, 36, 32, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
