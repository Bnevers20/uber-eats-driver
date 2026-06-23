import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // CSS variables live on <html> in layout.tsx; expose them as
      // first-class Tailwind colours so utility classes work too.
      colors: {
        primary: "var(--store-primary)",
        accent:  "var(--store-accent)",
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)",
      },
    },
  },
  plugins: [],
};
export default config;
