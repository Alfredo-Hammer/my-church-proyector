// Pruebas de las pantallas de la app móvil (tests/movil/). No necesitan las
// dependencias de app-gloryview: react-native se sustituye por uno mínimo.
import {fileURLToPath} from "node:url";
import {defineConfig, normalizePath, transformWithOxc} from "vite";

const ruta = (p) => fileURLToPath(new URL(p, import.meta.url));
const movil = normalizePath(ruta("./app-gloryview/src/"));

export default defineConfig({
  plugins: [{
    // En la app móvil el JSX va en archivos .js
    name: "jsx-en-js",
    enforce: "pre",
    transform(code, id) {
      if (!id.startsWith(movil) || !id.endsWith(".js")) return null;
      return transformWithOxc(code, id, {lang: "jsx", jsx: {runtime: "automatic"}});
    },
  }],
  resolve: {
    alias: {
      "react-native": ruta("./tests/movil/react-native.jsx"),
      "@expo/vector-icons": ruta("./tests/movil/iconos.jsx"),
    },
    dedupe: ["react", "react-dom"],
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/movil/**/*.test.jsx"],
    setupFiles: ["src/setupTests.js"],
  },
});
