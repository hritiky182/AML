/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f9',
          100: '#dce5f2',
          200: '#b9cce5',
          300: '#8baad2',
          400: '#5b82ba',
          500: '#39629f',
          600: '#294b82',
          700: '#203b69',
          800: '#162b4d',
          900: '#0d1b33',
          950: '#071021',
        },
        teal: {
          50: '#eefcfb',
          100: '#d5f5f3',
          200: '#afeae7',
          300: '#78d8d4',
          400: '#3bbdbb',
          500: '#1e9e9d',
          600: '#177e80',
          700: '#166568',
          800: '#165154',
          900: '#164346',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(13, 27, 51, 0.05)',
        card: '0 1px 3px 0 rgba(13, 27, 51, 0.06), 0 1px 2px -1px rgba(13, 27, 51, 0.04)',
      },
    },
  },
  plugins: [],
}
