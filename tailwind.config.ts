import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      /* The values change with the paper. See the top of app/globals.css. */
      colors: {
        paper: 'var(--paper)',
        surface: 'var(--surface)',
        mid: 'var(--mid)',
        accent: 'var(--accent)',
        ink: 'var(--ink)',
        soft: 'var(--soft)',
        field: 'var(--field)',
        line: 'var(--line)',
        link: 'var(--link)',
      },
    },
  },
  plugins: [],
}
export default config
