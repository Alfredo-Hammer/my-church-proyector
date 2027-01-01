// Biblia en el celular: lista, vista previa, versículos divididos y botones.
import {fireEvent, render, screen, cleanup} from "@testing-library/react";
import VistaBiblia, {versoEnPantalla} from "../../app-gloryview/src/componentes/VistaBiblia";
import libros from "../../app-gloryview/src/data/librosBiblia";

const juan = libros.find((l) => l.id === "juan");
const VERSOS = ["uno", "dos", "tres largo: primera mitad y segunda mitad", "cuatro", "cinco"];
const PARTES_DE_TRES = ["tres largo: primera mitad", "y segunda mitad"];
const UNA = {parte: 1, total: 1, texto: "", textos: []};
const enTv = (verso) => ({tipo: "biblia", origen: "biblia", titulo: "Juan", numero: `1:${verso}`, proyectorAbierto: true});

// La compu: entrega el capítulo y dice cómo dividiría cada versículo
function conectarCompu({divide = true} = {}) {
  globalThis.fetch = vi.fn(async (url, opciones) => {
    if (!String(url).includes("dividir")) return {ok: true, json: async () => ({ok: true, versos: VERSOS})};
    if (!divide) return {ok: false, json: async () => ({})}; // compu sin actualizar
    const {textos} = JSON.parse(opciones.body);
    return {ok: true, json: async () => ({ok: true, partes: textos.map((t) => (t.startsWith("tres") ? PARTES_DE_TRES : [t]))})};
  });
}

function montar(extra = {}) {
  const avisos = {
    onTestamento: vi.fn(), onBusqueda: vi.fn(), onIr: vi.fn(), onElegir: vi.fn(), onProyectar: vi.fn(),
    onAnterior: vi.fn(), onSiguiente: vi.fn(), onFavorito: vi.fn(),
  };
  const props = {
    libros, libro: juan, capitulo: "1", versiculo: "3", testamento: "nuevo", busqueda: "",
    capitulos: [1, 2, 3], capituloUrl: "http://pc/api/biblia/capitulo", dividirUrl: "http://pc/api/proyector/dividir",
    pantalla: null, partes: UNA, enviando: false, aviso: "", tablet: false, favoritos: new Set(),
    ...avisos, ...extra,
  };
  const vista = render(<VistaBiblia {...props} />);
  return {avisos, cambiar: (mas) => vista.rerender(<VistaBiblia {...props} {...mas} />)};
}
const tarjeta = (texto) => screen.getByText(texto, {exact: false}).closest("button");
const boton = (nombre) => screen.getByRole("button", {name: nombre});

afterEach(cleanup);
beforeEach(() => conectarCompu());

test("en la lista, tocar un versículo abre la vista previa sin proyectarlo", async () => {
  const {avisos} = montar({versiculo: ""});
  fireEvent.click(await screen.findByText("dos"));
  expect(avisos.onElegir).toHaveBeenCalledWith(2);
  expect(avisos.onProyectar).not.toHaveBeenCalled();
});

test("la vista previa marca anterior, actual y siguiente, y trae el resto del capítulo", async () => {
  montar({versiculo: "2"});
  await screen.findByText("parte 1 de 2");
  expect(tarjeta("uno")).toHaveTextContent("Anterior");
  expect(tarjeta("dos")).toHaveTextContent("Actual");
  expect(tarjeta("primera mitad")).toHaveTextContent("Siguiente");
  expect(tarjeta("cinco")).toBeInTheDocument();
  expect(screen.queryByRole("button", {name: "Proyectar"})).not.toBeInTheDocument();
});

test("un versículo dividido es una tarjeta por parte, y tocar la segunda proyecta la segunda", async () => {
  const {avisos} = montar();
  await screen.findByText("parte 2 de 2");
  fireEvent.click(tarjeta("y segunda mitad"));
  expect(avisos.onProyectar).toHaveBeenCalledWith(3, 2, PARTES_DE_TRES);
});

test("tocar cualquier versículo del capítulo lo proyecta", async () => {
  const {avisos} = montar();
  await screen.findByText("parte 2 de 2");
  fireEvent.click(tarjeta("cinco"));
  expect(avisos.onProyectar).toHaveBeenCalledWith(5, 1, ["cinco"]);
});

test("con una compu sin actualizar los versículos se ven enteros y se proyectan igual", async () => {
  conectarCompu({divide: false});
  const {avisos} = montar();
  fireEvent.click((await screen.findByText("tres largo: primera mitad y segunda mitad")).closest("button"));
  expect(screen.queryByText(/parte \d de \d/)).not.toBeInTheDocument();
  expect(avisos.onProyectar).toHaveBeenCalledWith(3, 1, [VERSOS[2]]);
});

test("en pantalla se marca solo la parte visible, y los botones se llaman como en la compu", async () => {
  montar({pantalla: enTv(3), partes: {parte: 1, total: 2, texto: PARTES_DE_TRES[0], textos: PARTES_DE_TRES}});
  await screen.findByText("parte 2 de 2");
  expect(tarjeta("primera mitad")).toHaveTextContent("En pantalla");
  expect(tarjeta("y segunda mitad")).not.toHaveTextContent("En pantalla");
  expect(screen.getByText("Siguiente muestra la parte 2")).toBeInTheDocument();
  expect(boton("Siguiente")).toBeEnabled();
  expect(screen.queryByRole("button", {name: /^Parte$/})).not.toBeInTheDocument();
});

test("si la compu cambia de versículo, la vista previa la sigue", async () => {
  const {avisos, cambiar} = montar({pantalla: enTv(3)});
  await screen.findByText("parte 1 de 2");
  cambiar({pantalla: enTv(4)});
  expect(avisos.onElegir).toHaveBeenCalledWith(4);
});

test("en el último versículo no se puede seguir, y en el primero no se puede retroceder", async () => {
  montar({versiculo: "5"});
  await screen.findByText("cinco");
  expect(boton("Siguiente")).toBeDisabled();
  expect(boton("Anterior")).toBeEnabled();
  cleanup();
  montar({versiculo: "1"});
  await screen.findByText("uno");
  expect(boton("Anterior")).toBeDisabled();
});

test("escribir una cita ofrece ir directo a ella", () => {
  const {avisos} = montar({libro: null, capitulo: "", versiculo: "", busqueda: "juan 3 16"});
  fireEvent.click(boton("Ir a Juan 3:16"));
  expect(avisos.onIr).toHaveBeenCalledWith(juan, 3, 16);
});

test("lo que proyecta otro libro, otro capítulo o un anuncio no se marca aquí", () => {
  expect(versoEnPantalla(enTv(4), juan, "1")).toBe(4);
  expect(versoEnPantalla(enTv(4), juan, "2")).toBe(0);
  expect(versoEnPantalla({...enTv(4), titulo: "Mateo"}, juan, "1")).toBe(0);
  expect(versoEnPantalla({tipo: "anuncio"}, juan, "1")).toBe(0);
});
