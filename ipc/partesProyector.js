// "Modo lejos": cuando un texto (versículo) no entra en la pantalla con la
// letra mínima configurada, el PROYECTOR lo divide en partes (ver
// dividirTextoEnPartes en src/utils/pantallaScale.js) y avisa acá cuántas hay.
// El que controla (flechas de Biblia.jsx, app móvil vía Express) pregunta
// primero si hay otra parte antes de pasar al siguiente versículo.
//
// Flujo:
//   proyector  --'proyector-partes' {parte,total}-->  main  --'proyector-partes'-->  ventana principal
//   ventana principal --invoke 'proyector-cambiar-parte' (±1)--> main --'cambiar-parte'--> proyector
const { ipcMain } = require("electron");

// texto y referencia: lo que se ve ahora en pantalla; textos: todas las partes
// (la app móvil las muestra para que el operador sepa en qué parte va).
const ESTADO_INICIAL = { parte: 1, total: 1, texto: "", referencia: "", textos: [] };
let estado = { ...ESTADO_INICIAL };
let getProyectorWindowRef = () => null;
let getMainWindowRef = () => null;

const vivo = (w) => w && !w.isDestroyed();

function notificarVentanaPrincipal() {
  const mw = getMainWindowRef();
  if (vivo(mw)) mw.webContents.send("proyector-partes", estado);
}

// Al proyectar algo nuevo, se vuelve a 1/1 de inmediato: así una flecha
// presionada antes de que el proyector termine de medir no mueve partes del
// texto anterior. El proyector reporta el valor real enseguida.
function reiniciarPartes() {
  estado = { ...ESTADO_INICIAL };
  notificarVentanaPrincipal();
}

const recortar = (v) => (typeof v === "string" ? v.slice(0, 2000) : "");

// Lo que reporta el proyector después de medir o cambiar de parte.
function fijarPartes(info) {
  const total = Math.max(1, Math.floor(Number(info?.total) || 1));
  const parte = Math.min(total, Math.max(1, Math.floor(Number(info?.parte) || 1)));
  const textos = Array.isArray(info?.textos) ? info.textos.slice(0, 12).map(recortar) : [];
  estado = { parte, total, texto: recortar(info?.texto), referencia: recortar(info?.referencia), textos };
  notificarVentanaPrincipal();
}

function obtenerPartes() {
  return { ...estado };
}

// direccion: +1 / -1. Devuelve true si cambió de parte (el que llama NO debe
// pasar al versículo siguiente/anterior), false si ya estaba en el borde.
function cambiarParte(direccion) {
  const d = Number(direccion) > 0 ? 1 : -1;
  const nueva = estado.parte + d;
  if (nueva < 1 || nueva > estado.total) return false;
  const pw = getProyectorWindowRef();
  if (!vivo(pw)) return false;
  estado = { ...estado, parte: nueva, texto: "" }; // optimista; el proyector confirma y manda el texto
  pw.webContents.send("cambiar-parte", d);
  notificarVentanaPrincipal();
  return true;
}

// Pregunta al proyector en cuántas partes se verían unos textos (lo mide con su
// propia pantalla). null si está cerrado o no contesta.
const consultas = new Map();
let ultimaConsulta = 0;
function dividirTextos(textos) {
  const pw = getProyectorWindowRef();
  if (!vivo(pw)) return Promise.resolve(null);
  const id = ++ultimaConsulta;
  return new Promise((resolve) => {
    const terminar = (partes) => {
      clearTimeout(espera);
      consultas.delete(id);
      resolve(partes);
    };
    const espera = setTimeout(() => terminar(null), 2000);
    consultas.set(id, terminar);
    pw.webContents.send("dividir-textos", { id, textos });
  });
}

function recibirDivision(respuesta) {
  const partes = respuesta?.partes;
  consultas.get(respuesta?.id)?.(Array.isArray(partes) ? partes : null);
}

function registrar({ getProyectorWindow, getMainWindow }) {
  getProyectorWindowRef = getProyectorWindow;
  getMainWindowRef = getMainWindow;

  ipcMain.on("proyector-partes", (_event, info) => fijarPartes(info));
  ipcMain.on("proyector-division", (_event, respuesta) => recibirDivision(respuesta));

  // removeHandler primero: ipcMain.handle lanza si el canal ya tiene handler.
  ipcMain.removeHandler("proyector-cambiar-parte");
  ipcMain.removeHandler("proyector-obtener-partes");
  ipcMain.handle("proyector-cambiar-parte", (_event, direccion) => cambiarParte(direccion));
  ipcMain.handle("proyector-obtener-partes", () => obtenerPartes());

  // Listeners adicionales (los principales viven en ipc/proyectorControl.js):
  // cualquier proyección nueva o limpieza reinicia el contador.
  ipcMain.on("proyectar-versiculo", reiniciarPartes);
  ipcMain.on("proyectar-himno", reiniciarPartes);
  ipcMain.on("proyector-limpiar", reiniciarPartes);
}

module.exports = { registrar, cambiarParte, obtenerPartes, reiniciarPartes, fijarPartes, dividirTextos, recibirDivision };
