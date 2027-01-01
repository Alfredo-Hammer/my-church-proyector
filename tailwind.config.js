/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        // Breakpoints Tailwind por defecto: sm 640, md 768, lg 1024, xl 1280, 2xl 1536
        // Agregamos 3xl para monitores 4K / ultrawide
        '3xl': '1920px',
      },
      gridTemplateColumns: {
        // grid-cols-14 para grillas de capítulos/versículos en pantallas grandes
        '14': 'repeat(14, minmax(0, 1fr))',
      },
      fontSize: {
        '10xl': ['10rem',   { lineHeight: '1' }],
        '11xl': ['12.5rem', { lineHeight: '1' }],
      },
      // Tipografía base de la interfaz de control (ver "Sistema de diseño" en
      // CLAUDE.md). El proyector no la usa: sus textos van con las fuentes de
      // cada plantilla.
      fontFamily: {
        ui: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace'],
      },
      // Paleta base: oscura y neutra, con un solo acento. Los valores viven en
      // variables CSS (src/index.css) para cambiarlos en un solo lugar.
      colors: {
        gv: {
          fondo: 'rgb(var(--gv-fondo) / <alpha-value>)',
          panel: 'rgb(var(--gv-panel) / <alpha-value>)',
          elevado: 'rgb(var(--gv-elevado) / <alpha-value>)',
          linea: 'rgb(var(--gv-linea) / <alpha-value>)',
          'linea-fuerte': 'rgb(var(--gv-linea-fuerte) / <alpha-value>)',
          texto: 'rgb(var(--gv-texto) / <alpha-value>)',
          suave: 'rgb(var(--gv-suave) / <alpha-value>)',
          tenue: 'rgb(var(--gv-tenue) / <alpha-value>)',
          acento: 'rgb(var(--gv-acento) / <alpha-value>)',
          'acento-hover': 'rgb(var(--gv-acento-hover) / <alpha-value>)',
          ok: 'rgb(var(--gv-ok) / <alpha-value>)',
          aviso: 'rgb(var(--gv-aviso) / <alpha-value>)',
          error: 'rgb(var(--gv-error) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
}