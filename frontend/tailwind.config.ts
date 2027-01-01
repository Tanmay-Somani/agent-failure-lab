import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./hooks/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#080A0F",
        "bg-secondary": "#0D121B",
        card: "#121925",
        border: "#202B3A",
        blue: "#4C8DFF",
        cyan: "#36D9E6",
        success: "#36D399",
        warning: "#F5B942",
        failure: "#FF5364",
        "text-primary": "#F1F5F9",
        "text-secondary": "#8995A7",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(76,141,255,0.35), 0 0 28px rgba(76,141,255,0.14)",
        "glow-success": "0 0 0 1px rgba(54,211,153,0.35), 0 0 24px rgba(54,211,153,0.12)",
        "glow-failure": "0 0 0 1px rgba(255,83,100,0.4), 0 0 24px rgba(255,83,100,0.14)",
        "glow-warning": "0 0 0 1px rgba(245,185,66,0.38), 0 0 24px rgba(245,185,66,0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
