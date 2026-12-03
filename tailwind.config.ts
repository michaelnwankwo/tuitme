import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          50: "#FBF5F6",
          100: "#F9EFF1",
          200: "#EFD6DC",
          300: "#DDA7B5",
          400: "#B85C73",
          500: "#93344B",
          600: "#800020",
          700: "#6B1D2F",
          800: "#551525",
          900: "#3D101B"
        },
        ink: "#1E1B1C",
        stonewarm: "#766E70",
        canvas: "#FAF8F8",
        line: "#E7E2E2"
      },
      boxShadow: {
        soft: "0 10px 35px rgba(61, 16, 27, 0.06)",
        card: "0 1px 2px rgba(61, 16, 27, 0.03), 0 8px 24px rgba(61, 16, 27, 0.04)"
      },
      borderRadius: {
        xl2: "1.125rem"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        editorial: ["Georgia", "Times New Roman", "serif"]
      }
    }
  },
  plugins: []
};

export default config;