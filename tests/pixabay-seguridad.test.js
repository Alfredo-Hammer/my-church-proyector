// El proxy/descarga de Pixabay solo debe aceptar https://pixabay.com y subdominios (anti SSRF).
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const {esUrlPixabay} = require(path.join(__dirname, "..", "servidor/rutas/fondos.js"));

test("esUrlPixabay acepta Pixabay por https", () => {
  assert.equal(esUrlPixabay("https://pixabay.com/images/download/x.jpg"), true);
  assert.equal(esUrlPixabay("https://cdn.pixabay.com/video/a.mp4?x=1"), true);
});

test("esUrlPixabay rechaza otros destinos", () => {
  for (const u of [
    "http://pixabay.com/x.jpg",
    "https://evil.com/x.jpg",
    "https://pixabay.com.evil.com/x.jpg",
    "https://evilpixabay.com/x.jpg",
    "http://192.168.1.1/admin",
    "http://localhost:3001/api/movil/pin",
    "file:///etc/passwd",
    "not a url",
    "",
  ]) assert.equal(esUrlPixabay(u), false, u);
});
