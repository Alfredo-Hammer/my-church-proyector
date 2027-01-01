// El formato de la letra vive aparte (`letra_formato`) y no debe borrarse cuando otra pantalla edita el himno.
const test = require("node:test");
const assert = require("node:assert/strict");
const db = require("../db");

const letra = JSON.stringify(["Santo, santo", "Gloria a Dios"]);
const formato = JSON.stringify(["[b]Santo[/b], santo", null]);

test("guarda y devuelve el formato junto a la letra", () => {
  const id = db.crearHimno({numero: "9001", titulo: "Prueba formato", letra, letra_formato: formato, favorito: 0, fuente: "personal"});
  const h = db.obtenerHimnoPorId(id);
  assert.equal(h.letra, letra); // la letra sigue siendo texto plano
  assert.equal(h.letra_formato, formato);
});

test("un himno sin formato lo devuelve vacío", () => {
  const id = db.crearHimno({numero: "9002", titulo: "Sin formato", letra, favorito: 0, fuente: "personal"});
  assert.equal(db.obtenerHimnoPorId(id).letra_formato, null);
});

test("editar el himno sin mandar formato NO lo borra (ej. cambiar favorito o la letra desde otra pantalla)", () => {
  const id = db.crearHimno({numero: "9003", titulo: "Conserva", letra, letra_formato: formato, favorito: 0, fuente: "personal"});
  assert.ok(db.actualizarHimno(id, {numero: "9003", titulo: "Conserva", letra, favorito: 1, fuente: "personal"}));
  assert.equal(db.obtenerHimnoPorId(id).letra_formato, formato);
});

test("mandar formato null lo quita, y mandar uno nuevo lo reemplaza", () => {
  const id = db.crearHimno({numero: "9004", titulo: "Cambia", letra, letra_formato: formato, favorito: 0, fuente: "personal"});
  assert.ok(db.actualizarHimno(id, {numero: "9004", titulo: "Cambia", letra, letra_formato: null, favorito: 0, fuente: "personal"}));
  assert.equal(db.obtenerHimnoPorId(id).letra_formato, null);

  const nuevo = JSON.stringify([null, "[:l]Gloria a Dios"]);
  assert.ok(db.actualizarHimno(id, {numero: "9004", titulo: "Cambia", letra, letra_formato: nuevo, favorito: 0, fuente: "personal"}));
  assert.equal(db.obtenerHimnoPorId(id).letra_formato, nuevo);
});
