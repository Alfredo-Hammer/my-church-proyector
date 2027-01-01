// Las rutas HTTP de Pixabay rechazan cualquier destino que no sea https://pixabay.com (anti SSRF), sin salir a internet.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const express = require("express");
const registrar = require(path.join(__dirname, "..", "servidor/rutas/fondos.js"));

async function conServidor(fn) {
  const app = express();
  app.use(express.json());
  registrar(app, {path, PORT: 0});
  const servidor = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  try {
    await fn(`http://127.0.0.1:${servidor.address().port}`);
  } finally {
    servidor.close();
  }
}

test("/pixabay-proxy rechaza destinos que no son Pixabay", () =>
  conServidor(async (base) => {
    for (const destino of ["http://127.0.0.1:1/secreto", "https://evil.example.com/a.jpg", "file:///etc/passwd"]) {
      const r = await fetch(`${base}/pixabay-proxy?url=${encodeURIComponent(destino)}`);
      assert.equal(r.status, 400, destino);
    }
  }));

test("/api/download-pixabay-image rechaza destinos que no son Pixabay", () =>
  conServidor(async (base) => {
    const r = await fetch(`${base}/api/download-pixabay-image`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({imageUrl: "https://evil.example.com/a.jpg/../../../x", imageId: "../../x"}),
    });
    assert.equal(r.status, 400);
  }));
