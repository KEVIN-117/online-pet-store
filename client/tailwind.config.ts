import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0F766E",
        "primary-dark": "#115E59",
        "primary-light": "#CCFBF1",
        accent: "#C2410C",
        "accent-light": "#FFEDD5",
        ink: "#1C1917",
        muted: "#57534E",
        background: "#FFFBF5",
        foreground: "#1C1917",
        surface: "#FFFFFF",
        sand: "#F5EEE4",
        border: "#E7E1D8",
      },
      fontFamily: {
        sans: [
          "var(--font-plus-jakarta-sans)",
          '"Plus Jakarta Sans"',
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        display: ["56px", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        h1: ["36px", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        h2: ["28px", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        h3: ["20px", { lineHeight: "1.25" }],
        body: ["16px", { lineHeight: "1.5" }],
        small: ["14px", { lineHeight: "1.4" }],
        label: ["12px", { lineHeight: "1.2", letterSpacing: "0.06em" }],
      },
      borderRadius: {
        sm: "12px",
        md: "14px",
        lg: "16px",
        card: "20px",
        block: "24px",
        hero: "32px",
        pill: "999px",
      },
      spacing: {
        touch: "44px",
        input: "48px",
        button: "52px",
      },
      minHeight: {
        touch: "44px",
      },
      minWidth: {
        touch: "44px",
      },
      maxWidth: {
        container: "1240px",
      },
    },
  },
  plugins: [],
} satisfies Config;
