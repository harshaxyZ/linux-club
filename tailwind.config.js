/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--bg-main)',
        surface: 'var(--bg-surface)',
        subsurface: 'rgb(var(--bg-subsurface-rgb) / <alpha-value>)',
        border: 'var(--border-color)',
        borderHover: 'var(--border-hover)',
        ink: {
          DEFAULT: 'var(--text-ink)',
          muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
          dark: 'rgb(var(--text-subtle-rgb) / <alpha-value>)',
        },
        accent: {
          // Channel form so opacity modifiers like bg-accent/10 work.
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hover: 'var(--accent-hover)',
          glow: 'var(--accent-glow)',
          contrast: 'var(--accent-contrast)',
          // Solid fills (buttons, blocks). Separate from DEFAULT, which is the text shade.
          fill: 'rgb(var(--accent-fill-rgb) / <alpha-value>)',
          'fill-hover': 'var(--accent-fill-hover)',
          terminal: '#10B981',
        },
        success: 'rgb(var(--success-rgb) / <alpha-value>)',
      },
      // Variables are set by next/font in app/layout.tsx.
      fontFamily: {
        heading: ['var(--font-display)', 'var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      maxWidth: {
        content: '72rem',
      },
    },
  },
  plugins: [],
}
