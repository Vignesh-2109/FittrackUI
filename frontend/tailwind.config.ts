import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        ink: {
          DEFAULT: "#09090b",
          card: "#0c0c0f",
          raised: "#12121a",
        },
        accent: {
          DEFAULT: "#2ee6a8",
          muted: "rgba(46, 230, 168, 0.15)",
          foreground: "#051210",
        },
        danger: {
          DEFAULT: "#fb7185",
          muted: "rgba(251, 113, 133, 0.12)",
        },
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 4px 28px -6px rgba(0, 0, 0, 0.55)",
        glow: "0 0 48px -12px rgba(46, 230, 168, 0.28)",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.35s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
