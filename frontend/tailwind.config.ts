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
        ivory: "#F8F5EE",
        sand: {
          DEFAULT: "#D8C3A5",
          light: "#EFE7D8",
          dark: "#BFA582",
        },
        palm: {
          DEFAULT: "#214E3B",
          light: "#2F6850",
          dark: "#173729",
        },
        terracotta: {
          DEFAULT: "#B66A50",
          light: "#CE846B",
          dark: "#96523B",
        },
        charcoal: {
          DEFAULT: "#222B26",
          muted: "#4E5A53",
        },
        gold: {
          DEFAULT: "#C3A36B",
          light: "#DFC89E",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"IBM Plex Sans Arabic"', '"Segoe UI"', '"Tahoma"', "system-ui", "sans-serif"],
        serif: ['"Playfair Display"', '"Amiri"', '"Palatino Linotype"', '"Traditional Arabic"', "Georgia", "serif"],
        arabic: ['"IBM Plex Sans Arabic"', '"Segoe UI"', '"Tahoma"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 8px 30px rgba(34, 43, 38, 0.06)",
        card: "0 2px 14px rgba(34, 43, 38, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
