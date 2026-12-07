import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx,mdx}",
    "./src/components/**/*.{ts,tsx,mdx}",
    "./src/lib/**/*.{ts,tsx}",
    "./src/hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#090D16",
        surface: {
          DEFAULT: "#111827",
          elevated: "#182235",
          border: "#1E293B",
        },
        healthy: {
          DEFAULT: "#10B981",
          muted: "#064E3B",
          foreground: "#ECFDF5",
        },
        warning: {
          DEFAULT: "#F59E0B",
          muted: "#78350F",
          foreground: "#FFFBEB",
        },
        critical: {
          DEFAULT: "#EF4444",
          muted: "#7F1D1D",
          foreground: "#FEF2F2",
        },
        soroban: {
          DEFAULT: "#06B6D4",
          hover: "#22D3EE",
          muted: "#164E63",
          foreground: "#ECFEFF",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: [
          "var(--font-jetbrains-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
