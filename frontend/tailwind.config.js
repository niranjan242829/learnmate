/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        chalkboard: {
          dark: '#1e382b',
          wood: '#6d4c41'
        }
      }
    },
  },
  plugins: [],
}
