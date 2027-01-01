// Himno abierto en el celular: párrafos divididos, estrofa en pantalla y botones.
import {fireEvent, render, screen, cleanup} from "@testing-library/react";
import VistaHimno, {contarParrafos, estrofaEnPantalla} from "../../app-gloryview/src/componentes/VistaHimno";

const himno = {
  id: "base:moravo:7", numero: 7, titulo: "Santo",
  parrafos: ["primera", "coro parte A", "coro parte B", "última"],
  diapositivas: [
    {parrafo: 1, parte: 1, total: 1}, {parrafo: 2, parte: 1, total: 2},
    {parrafo: 2, parte: 2, total: 2}, {parrafo: 3, parte: 1, total: 1},
  ],
};

function montar(actual) {
  const onProyectar = vi.fn();
  render(<VistaHimno
    himno={himno} actual={actual} enviando={false} aviso="" puedeFavorito
    onFavorito={vi.fn()} onVolver={vi.fn()} onProyectar={onProyectar}
  />);
  return onProyectar;
}
const boton = (nombre) => screen.getByRole("button", {name: nombre});

afterEach(cleanup);

test("las partes de un párrafo se rotulan como en la compu", () => {
  montar(-1);
  expect(screen.getByText("parte 1 de 2")).toBeInTheDocument();
  expect(screen.getByText("parte 2 de 2")).toBeInTheDocument();
  expect(screen.getByText("3 párrafos")).toBeInTheDocument();
  expect(contarParrafos(himno)).toBe(3);
});

test("tocar una estrofa la proyecta", () => {
  const onProyectar = montar(-1);
  fireEvent.click(screen.getByText("coro parte B").closest("button"));
  expect(onProyectar).toHaveBeenCalledWith(2);
});

test("sin nada en pantalla el botón dice Empezar y no hay Anterior", () => {
  const onProyectar = montar(-1);
  expect(boton("Anterior")).toBeDisabled();
  fireEvent.click(boton("Empezar"));
  expect(onProyectar).toHaveBeenCalledWith(0);
});

test("en la primera parte avisa que Siguiente muestra la segunda", () => {
  const onProyectar = montar(1);
  expect(screen.getByText("Siguiente muestra la parte 2")).toBeInTheDocument();
  fireEvent.click(boton("Siguiente"));
  fireEvent.click(boton("Anterior"));
  expect(onProyectar.mock.calls).toEqual([[2], [0]]);
});

test("en la última estrofa no hay Siguiente", () => {
  montar(3);
  expect(boton("Siguiente")).toBeDisabled();
});

test("encuentra la estrofa que está en pantalla, aunque la haya puesto la compu o el coro se repita", () => {
  const conCoro = {titulo: "Santo", parrafos: ["coro", "estrofa", "coro"]};
  const enTv = (parrafo) => ({tipo: "himno", titulo: "Santo", parrafo});
  expect(estrofaEnPantalla(conCoro, enTv("estrofa"))).toBe(1);
  expect(estrofaEnPantalla(conCoro, enTv("coro"), 2)).toBe(2);
  expect(estrofaEnPantalla(conCoro, {tipo: "himno", titulo: "Otro", parrafo: "coro"})).toBe(-1);
  expect(estrofaEnPantalla(conCoro, {tipo: "vacio"}, 1)).toBe(-1);
});
