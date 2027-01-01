// GET /multimedia-fixed/:filename queda abierto en la red sin PIN: solo entrega
// un archivo si se pide por su nombre completo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gv-multi-"));
const ACENTO = "Canción de gozo.mp3";
fs.writeFileSync(path.join(dir, "culto domingo.mp4"), "x");
fs.writeFileSync(path.join(dir, ACENTO.normalize("NFD")), "x"); // como lo deja macOS

let responder;
const app = {use() {}, post() {}, get: (ruta, fn) => { if (ruta === "/multimedia-fixed/:filename") responder = fn; }};
for (const m of ["put", "patch", "delete"]) app[m] = () => {};
require("../servidor/rutas/multimedia")(app, {fs, path, multimediaDir: dir, buildMultimediaDir: path.join(dir, "no-existe")});

// Nombre del archivo entregado, o el código de error
function pedir(filename) {
  let salida;
  const res = {
    setHeader() {},
    sendFile: (p) => { salida = path.basename(p).normalize("NFC"); },
    status(c) { salida = c; return this; },
    json() { return this; },
  };
  responder({params: {filename}}, res);
  return salida;
}

test("con el nombre completo entrega el archivo, también con acentos", () => {
  assert.equal(pedir("culto domingo.mp4"), "culto domingo.mp4");
  assert.equal(pedir(ACENTO.normalize("NFC")), ACENTO);
  assert.equal(pedir(ACENTO.normalize("NFD")), ACENTO);
});

test("con el comienzo del nombre, o sin la extensión, no entrega nada", () => {
  for (const intento of ["c", "culto", "culto domingo", "culto domingo.mp", "", "..", "../culto domingo.mp4"]) {
    assert.equal(pedir(intento), 404, JSON.stringify(intento));
  }
});
