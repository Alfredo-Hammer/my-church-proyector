// Proyectar elementos del Orden de Servicio desde la app móvil.
const test = require("node:test");
const assert = require("node:assert/strict");
const registrar = require("../servidor/rutas/ordenesServicio.js");

const ITEMS = [
  {tipo: "multimedia", url: "/fondos/anuncio.mp4", tipoMedia: "video", nombre: "Anuncio"},
  {tipo: "versiculo", libroNombre: "Juan", capitulo: 3, versiculo: 16, texto: "Porque de tal manera…"},
  {tipo: "himno", tituloHimno: "Santo", numeroHimno: 1, parrafos: ["Uno", "Dos"]},
  {tipo: "multimedia", nombre: "Sin archivo"},
];

function montar() {
  let ruta;
  const app = {get() {}, put() {}, delete() {}, post: (r, fn) => r.endsWith("proyectar-item") && (ruta = fn)};
  const enviados = [];
  const obs = [];
  registrar(app, {
    proyectorWindow: {isDestroyed: () => false, webContents: {send: (c, p) => enviados.push([c, p])}},
    obtenerOrdenServicioPorId: async () => ({items: ITEMS}),
    actualizarObs: (tipo, datos) => obs.push([tipo, datos]),
    toLocalhostUrl: (u) => (!u ? "" : /^https?:/.test(u) ? u : `http://localhost:3001${u}`),
  });
  const proyectar = async (itemIdx, parrafoIdx) => {
    let salida, codigo = 200;
    const res = {status: (c) => ((codigo = c), res), json: (j) => ((salida = j), res)};
    await ruta({body: {ordenId: 1, itemIdx, parrafoIdx}}, res);
    return {codigo, ...salida};
  };
  return {proyectar, enviados, obs};
}

test("un video del orden se proyecta como video, con dirección completa, y llega a OBS", async () => {
  const {proyectar, enviados, obs} = montar();
  assert.equal((await proyectar(0)).ok, true);
  assert.deepEqual(enviados[0], ["mostrar-multimedia", {tipo: "video", url: "http://localhost:3001/fondos/anuncio.mp4", nombre: "Anuncio"}]);
  assert.equal(obs[0][0], "multimedia");
  assert.equal(obs[0][1].media.url, "http://localhost:3001/fondos/anuncio.mp4");
});

test("versículos y estrofas del orden también actualizan OBS", async () => {
  const {proyectar, enviados, obs} = montar();
  await proyectar(1);
  await proyectar(2, 1);
  assert.equal(enviados[0][0], "mostrar-versiculo");
  assert.equal(obs[0][0], "biblia");
  assert.equal(obs[0][1].numero, "3:16");
  assert.equal(enviados[1][0], "mostrar-himno");
  assert.deepEqual([obs[1][0], obs[1][1].parrafo], ["himno", "Dos"]);
});

test("un elemento multimedia sin archivo avisa y no cambia la pantalla", async () => {
  const {proyectar, enviados, obs} = montar();
  const r = await proyectar(3);
  assert.equal(r.codigo, 400);
  assert.match(r.error, /no tiene archivo/);
  assert.equal(enviados.length + obs.length, 0);
});
