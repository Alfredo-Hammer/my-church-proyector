// La app móvil y OBS llegan por la IP de la red local (no por loopback): esto prueba, con un socket
// real, que sigue pasando lo que ellos usan y que el servidor sigue protegido.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const cors = require("cors");
const {crearSeguridadServidor} = require(path.join(__dirname, "..", "ipc/shared/seguridadServidor.js"));

const ipLan = Object.values(os.networkInterfaces())
  .flat()
  .find((i) => i && i.family === "IPv4" && !i.internal)?.address;

test("por la IP de la red local: PIN, rutas públicas de OBS y límite de cuerpo", {skip: !ipLan && "sin interfaz de red local"}, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gv-lan-"));
  const seguridad = crearSeguridadServidor({rutaArchivoPin: path.join(dir, "pin.json")});
  const app = express();
  app.use(cors(seguridad.opcionesCors));
  app.use(seguridad.middleware);
  // Mismos límites que main.js
  app.use(express.json({limit: "10mb"}));
  app.use(express.urlencoded({extended: true, limit: "10mb"}));
  app.get("/api/ping", (_q, r) => r.json({ok: true}));
  app.get("/api/proyector/estado", (_q, r) => r.json({ok: true, tipo: "vacio"}));
  app.get("/api/himnos", (_q, r) => r.json({ok: true, himnos: []}));
  app.post("/api/control/anuncios/limpiar", (q, r) => r.json({ok: true, recibido: Object.keys(q.body || {}).length}));
  app.get("/api/movil/pin", (_q, r) => r.json({ok: true, pin: seguridad.obtenerPin()}));
  const servidor = await new Promise((resolve) => {
    const s = app.listen(0, "0.0.0.0", () => resolve(s));
  });
  const base = `http://${ipLan}:${servidor.address().port}`;
  const pin = {"X-GloryView-Pin": seguridad.obtenerPin()};
  const json = {"Content-Type": "application/json"};

  try {
    // OBS: lectura pública sin PIN
    assert.equal((await fetch(`${base}/api/proyector/estado`)).status, 200);
    // La app móvil con su PIN
    assert.equal((await fetch(`${base}/api/himnos`, {headers: pin})).status, 200);
    assert.equal((await fetch(`${base}/api/control/anuncios/limpiar`, {method: "POST", headers: {...pin, ...json}, body: "{}"})).status, 200);
    // Sin PIN o con PIN equivocado: no pasa
    assert.equal((await fetch(`${base}/api/himnos`)).status, 401);
    const pinMalo = pin["X-GloryView-Pin"] === "000000" ? "111111" : "000000";
    assert.equal((await fetch(`${base}/api/himnos`, {headers: {"X-GloryView-Pin": pinMalo}})).status, 401);
    // El PIN y el QR nunca se entregan por la red, ni con PIN
    assert.equal((await fetch(`${base}/api/movil/pin`, {headers: pin})).status, 403);
    // Un cuerpo normal pasa; uno enorme se rechaza (antes el límite era de 500 MB)
    const medio = JSON.stringify({texto: "a".repeat(5 * 1024 * 1024)});
    assert.equal((await fetch(`${base}/api/control/anuncios/limpiar`, {method: "POST", headers: {...pin, ...json}, body: medio})).status, 200);
    const grande = JSON.stringify({texto: "a".repeat(12 * 1024 * 1024)});
    assert.equal((await fetch(`${base}/api/control/anuncios/limpiar`, {method: "POST", headers: {...pin, ...json}, body: grande})).status, 413);
  } finally {
    servidor.close();
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
