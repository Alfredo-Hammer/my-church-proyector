// Dos guardias sobre TODAS las rutas del servidor (puerto 3001):
//  1. Desde la red, sin PIN, solo se alcanza lo que está en la lista de abajo.
//     Una ruta nueva queda protegida; abrirla obliga a anotarla aquí.
//  2. Nada que use la app móvil (la actual o un APK ya instalado) desaparece.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {crearSeguridadServidor} = require("../ipc/shared/seguridadServidor");

const raiz = path.join(__dirname, "..");
const carpetaRutas = path.join(raiz, "servidor", "rutas");

// Registra cada módulo de rutas con un servidor falso y anota lo que declara
function rutasDelServidor() {
  const rutas = [];
  const app = {use() {}};
  for (const metodo of ["get", "post", "put", "patch", "delete"]) {
    app[metodo] = (ruta) => rutas.push({metodo: metodo.toUpperCase(), ruta});
  }
  const temporal = fs.mkdtempSync(path.join(os.tmpdir(), "gv-rutas-"));
  const reales = {path, fs, buildDir: temporal, pistasDir: temporal, uploadsDir: temporal, multimediaDir: temporal, fondosDir: temporal};
  const ctx = new Proxy(reales, {get: (t, k) => (k in t ? t[k] : () => temporal)});
  for (const f of fs.readdirSync(carpetaRutas).filter((n) => n.endsWith(".js"))) {
    require(path.join(carpetaRutas, f))(app, ctx);
  }
  return rutas;
}
const rutas = rutasDelServidor();

const ABIERTAS_EN_LA_RED = [
  // Overlays de OBS: solo lectura
  "GET /obs",
  "GET /obs/tercio-inferior",
  "GET /api/ping",
  "GET /api/proyector/estado",
  "GET /api/tercio-inferior/estado",
  "GET /api/control/multimedia/status",
  "GET /api/multimedia/:id/thumbnail",
  // Fuera de /api, como los archivos estáticos: la página de la app y el
  // respaldo de multimedia que usa la compu cuando falla la dirección normal
  // (exige el nombre completo: tests/multimedia-respaldo.test.js).
  "GET /",
  "GET /multimedia-fixed/:filename",
];

test("las rutas del servidor se pudieron leer", () => {
  assert.ok(rutas.length > 50, `solo ${rutas.length}`);
  assert.ok(rutas.every((r) => typeof r.ruta === "string"), "hay una ruta que esta prueba no sabe revisar");
});

test("desde la red y sin PIN solo se alcanzan las rutas de solo lectura previstas", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gv-pin-"));
  const seguridad = crearSeguridadServidor({rutaArchivoPin: path.join(dir, "pin.json")});
  const pasa = ({metodo, ruta}) => {
    let paso = false;
    const req = {method: metodo, path: ruta.replace(/:[A-Za-z]+/g, "1"), socket: {remoteAddress: "192.168.1.50"}, get: () => undefined};
    seguridad.middleware(req, {status: () => ({json() {}})}, () => { paso = true; });
    return paso;
  };
  const abiertas = rutas.filter(pasa).map((r) => `${r.metodo} ${r.ruta}`);
  assert.deepEqual([...new Set(abiertas)].sort(), [...ABIERTAS_EN_LA_RED].sort());
});

// ¿Alguna ruta del servidor atiende esta dirección de la app? (":x" = parte variable)
const existe = (usada) => {
  const partes = usada.split("/");
  return rutas.some(({ruta}) => {
    const r = ruta.split("/");
    return r.length >= partes.length &&
      partes.every((p, i) => p === r[i] || r[i].startsWith(":") || p === ":x") &&
      r.slice(partes.length).every((s) => s.startsWith(":"));
  });
};

test("todo lo que pide la app móvil de hoy existe en el servidor", () => {
  const carpeta = path.join(raiz, "app-gloryview");
  const archivos = ["App.js", ...fs.readdirSync(path.join(carpeta, "src", "componentes")).map((f) => `src/componentes/${f}`)];
  const usadas = new Set();
  for (const f of archivos) {
    const texto = fs.readFileSync(path.join(carpeta, f), "utf8");
    for (const m of texto.match(/\/api\/(?:[A-Za-z0-9_/-]|\$\{[^}]*\})+/g) || []) {
      usadas.add(m.replace(/\$\{[^}]*\}/g, ":x").replace(/\/$/, ""));
    }
  }
  assert.ok(usadas.size > 30, `solo ${usadas.size}`);
  assert.deepEqual([...usadas].filter((u) => !existe(u)), []);
});

// Congelada: es lo que piden los APK ya instalados. No quitar líneas.
const USADAS_POR_APK_INSTALADOS = `
  /api/anuncios /api/biblia/:x/favorito /api/biblia/capitulo /api/biblia/capitulo/:x/:x
  /api/biblia/estructura/:x /api/biblia/favoritos /api/control/anuncios/limpiar /api/control/anuncios/proyectar
  /api/control/biblia/preview /api/control/biblia/proyectar /api/control/multimedia/control
  /api/control/multimedia/proyectar /api/control/multimedia/solo-audio/control
  /api/control/multimedia/solo-audio/play /api/control/multimedia/status
  /api/control/ordenes-servicio/proyectar-item /api/control/parte /api/control/plantillas/activar
  /api/control/plantillas/desactivar /api/control/presentaciones/limpiar /api/control/presentaciones/navegar
  /api/control/presentaciones/proyectar /api/fondos /api/fondos/activo /api/himnos /api/himnos/:x/favorito
  /api/himnos/favoritos /api/himnos/personal /api/multimedia /api/multimedia/:x/favorito
  /api/multimedia/:x/thumbnail /api/ordenes-servicio /api/ping /api/plantillas /api/presentaciones
  /api/presentaciones/activa /api/proyector/himno /api/proyector/limpiar
`.trim().split(/\s+/);

test("no desapareció ninguna ruta que usen los APK ya instalados", () => {
  assert.deepEqual(USADAS_POR_APK_INSTALADOS.filter((u) => !existe(u)), []);
});
