// Reglas del servidor Express: loopback con Host propio, anti DNS rebinding y CSRF, y PIN desde la red.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {crearSeguridadServidor} = require(path.join(__dirname, "..", "ipc/shared/seguridadServidor.js"));

function nuevaSeguridad() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gv-seg-"));
  return crearSeguridadServidor({rutaArchivoPin: path.join(dir, "pin.json")});
}

// Pasa una petición falsa por el middleware y devuelve el código HTTP (200 = dejó pasar).
function probar(seguridad, {ip = "127.0.0.1", metodo = "GET", ruta = "/api/algo", cabeceras = {}}) {
  const h = Object.fromEntries(Object.entries(cabeceras).map(([k, v]) => [k.toLowerCase(), v]));
  const req = {
    method: metodo,
    path: ruta,
    socket: {remoteAddress: ip},
    get: (n) => h[String(n).toLowerCase()],
  };
  let codigo = 200;
  const res = {status: (c) => ({json: () => { codigo = c; }})};
  seguridad.middleware(req, res, () => {});
  return codigo;
}

test("desde la propia PC con Host local pasa", () => {
  const s = nuevaSeguridad();
  // 10.0.2.2 es como el emulador de Android ve a la PC; las IP directas no son DNS rebinding
  for (const host of ["localhost:3001", "127.0.0.1:3001", "[::1]:3001", "10.0.2.2:3001", "localhost", undefined]) {
    assert.equal(probar(s, {cabeceras: host ? {Host: host} : {}}), 200, String(host));
  }
});

test("DNS rebinding: loopback con un Host ajeno se rechaza", () => {
  const s = nuevaSeguridad();
  assert.equal(probar(s, {ruta: "/api/movil/pin", cabeceras: {Host: "evil.example.com:3001"}}), 403);
  assert.equal(probar(s, {cabeceras: {Host: "mi-iglesia.duckdns.org:3001"}}), 403);
  assert.equal(probar(s, {cabeceras: {Host: "localhost.evil.com"}}), 403);
});

test("CSRF: escritura desde loopback con Origin ajeno se rechaza", () => {
  const s = nuevaSeguridad();
  assert.equal(probar(s, {metodo: "POST", cabeceras: {Host: "localhost:3001", Origin: "https://evil.example.com"}}), 403);
  assert.equal(probar(s, {metodo: "POST", cabeceras: {Host: "localhost:3001", Origin: "http://localhost:3000"}}), 200);
});

test("desde la red: sin PIN 401, con PIN correcto pasa, rutas solo-locales 403", () => {
  const s = nuevaSeguridad();
  const red = {ip: "192.168.1.20", cabeceras: {Host: "192.168.1.10:3001"}};
  assert.equal(probar(s, {...red, ruta: "/api/himnos"}), 401);
  assert.equal(probar(s, {...red, ruta: "/api/himnos", cabeceras: {...red.cabeceras, "X-GloryView-Pin": s.obtenerPin()}}), 200);
  assert.equal(probar(s, {...red, ruta: "/api/movil/pin", cabeceras: {...red.cabeceras, "X-GloryView-Pin": s.obtenerPin()}}), 403);
  assert.equal(probar(s, {...red, ruta: "/api/proyector/estado"}), 200); // pública para OBS
});
