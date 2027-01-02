import type { Config } from "tailwindcss";
import tokens from "./design-tokens.json";

// Generated from DESIGN.md via `npx @google/design.md export DESIGN.md --format json-tailwind`.
const { colors, borderRadius, spacing, transitionDuration, transitionTimingFunction } = tokens.theme.extend;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./hooks/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ...colors,
        // Semantic aliases used by existing components.
        bg: colors.background,
        "bg-secondary": colors.surface,
        border: colors.hairline,
        blue: colors.accent,
        cyan: colors.teal,
        "text-primary": colors["on-card"],
        "text-secondary": colors.secondary,
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius,
      spacing,
      transitionDuration,
      transitionTimingFunction,
    },
  },
  plugins: [],
};

export default config;
