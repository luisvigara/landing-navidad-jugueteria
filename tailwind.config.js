/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        crema: '#FFF8EE',
        pino: { DEFAULT: '#1F4D3A', claro: '#2F6B52', oscuro: '#163829' },
        frutilla: { DEFAULT: '#B3261E', claro: '#D94A3A' },
        madera: { DEFAULT: '#A86B3C', claro: '#E9D3B8' },
      },
      fontFamily: {
        titulo: ['"Fraunces"', 'Georgia', 'serif'],
        cuerpo: ['"Nunito"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
