// Restaurar un respaldo no debe poder escribir fuera de las carpetas de datos (zip slip).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const JSZip = require("jszip");
const {extraerDirectorioDelZip} = require(path.join(__dirname, "..", "ipc/backup.js"));

test("extraerDirectorioDelZip ignora entradas con ../ y extrae las normales", async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "gv-zipslip-"));
  const destino = path.join(base, "datos", "fondos");
  const zip = new JSZip();
  zip.file("fondos/bueno.png", "ok");
  zip.file("fondos/sub/otro.png", "ok2");
  zip.file("fondos/../../escapado.txt", "malo");
  zip.file("fondos/../../../escapado2.txt", "malo");

  await extraerDirectorioDelZip(zip, "fondos", destino);

  assert.equal(fs.readFileSync(path.join(destino, "bueno.png"), "utf8"), "ok");
  assert.equal(fs.readFileSync(path.join(destino, "sub", "otro.png"), "utf8"), "ok2");
  assert.equal(fs.existsSync(path.join(base, "datos", "escapado.txt")), false);
  assert.equal(fs.existsSync(path.join(base, "escapado2.txt")), false);
  fs.rmSync(base, {recursive: true, force: true});
});
