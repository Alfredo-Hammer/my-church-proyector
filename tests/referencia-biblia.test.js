// App móvil: escribir la referencia completa lleva directo al versículo.
const test = require("node:test");
const assert = require("node:assert/strict");
const {leerReferencia, buscarLibros} = require("../app-gloryview/src/utils/referencia.js");
const libros = require("../app-gloryview/src/data/librosBiblia.js").default;

const ref = (t) => {
  const r = leerReferencia(libros, t);
  return r && [r.libro.id, r.capitulo, r.versiculo];
};

test("reconoce referencias escritas de varias formas", () => {
  assert.deepEqual(ref("Juan 3 16"), ["juan", 3, 16]);
  assert.deepEqual(ref("jn 3:16"), ["juan", 3, 16]);
  assert.deepEqual(ref("génesis 1.1"), ["genesis", 1, 1]);
  assert.deepEqual(ref("sal 23"), ["salmos", 23, null]);
  assert.deepEqual(ref("1 cor 13"), ["1_corintios", 13, null]);
  assert.deepEqual(ref("ro 8,38"), ["romanos", 8, 38]);
});

test("un nombre suelto o algo que no es un libro no es una referencia", () => {
  assert.equal(ref("juan"), null);
  assert.equal(ref("zzz 3 16"), null);
  assert.equal(ref("1"), null);
});

test("buscar un libro mira los dos testamentos", () => {
  assert.equal(buscarLibros(libros, "juan")[0].id, "juan");
  assert.equal(buscarLibros(libros, "Éxo")[0].id, "exodo");
});
