import {act, cleanup, renderHook} from "@testing-library/react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {MediaPlayerProvider, useMediaPlayer} from "./MediaPlayerContext";

const pista = (id, extra = {}) => ({id, nombre: `Pista ${id}`, tipo: "audio", url: `http://localhost:3001/multimedia/${id}.mp3`, ...extra});
const LISTA = [pista(1), pista(2), pista(3)];

let manejadores;

beforeEach(() => {
  manejadores = {};
  localStorage.clear();
  // jsdom no reproduce audio de verdad
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  window.electron = {
    // Igual que el preload: guarda el manejador y devuelve cómo desuscribirse
    on: (canal, fn) => {
      manejadores[canal] = fn;
      return () => delete manejadores[canal];
    },
    send: vi.fn(),
    proyectorControlMultimedia: vi.fn(),
  };
});

afterEach(() => {
  cleanup(); // desmonta antes de quitar los mocks (al desmontar se pausa el audio)
  vi.restoreAllMocks();
  delete window.electron;
});

function montar() {
  const motor = {reproducir: vi.fn(), proyectar: vi.fn()};
  const hook = renderHook(() => useMediaPlayer(), {wrapper: MediaPlayerProvider});
  act(() => {
    hook.result.current.setLista(LISTA);
    hook.result.current.registrarMotor(motor);
  });
  return {...hook, motor};
}

const terminarAudio = (result) =>
  act(() => {
    result.current.audioRef.current.dispatchEvent(new Event("ended"));
  });

describe("reproducción automática", () => {
  it("al terminar una pista, reproduce la siguiente de la lista", () => {
    const {result, motor} = montar();
    act(() => {
      result.current.setAutoAvanzar(true);
      result.current.playMedia(LISTA[0]);
    });
    terminarAudio(result);
    expect(motor.reproducir).toHaveBeenCalledTimes(1);
    expect(motor.reproducir).toHaveBeenCalledWith(LISTA[1]);
  });

  it("apagada por defecto: no avanza", () => {
    const {result, motor} = montar();
    expect(result.current.autoAvanzar).toBe(false);
    act(() => result.current.playMedia(LISTA[0]));
    terminarAudio(result);
    expect(motor.reproducir).not.toHaveBeenCalled();
  });

  it("recuerda la opción entre sesiones", () => {
    const primera = montar();
    act(() => primera.result.current.setAutoAvanzar(true));
    primera.unmount();
    const segunda = montar();
    expect(segunda.result.current.autoAvanzar).toBe(true);
  });

  it("al final de la lista se detiene, salvo que 'repetir' esté activo", () => {
    const {result, motor} = montar();
    act(() => {
      result.current.setAutoAvanzar(true);
      result.current.playMedia(LISTA[2]);
    });
    terminarAudio(result);
    expect(motor.reproducir).not.toHaveBeenCalled();

    act(() => {
      result.current.setRepetirLista(true);
      result.current.playMedia(LISTA[2]);
    });
    terminarAudio(result);
    expect(motor.reproducir).toHaveBeenCalledWith(LISTA[0]);
  });

  it("si lo que terminó estaba proyectado, la siguiente también se proyecta", () => {
    const {result, motor} = montar();
    act(() => {
      result.current.setAutoAvanzar(true);
      result.current.playMedia(LISTA[0]);
      result.current.setProyectingMedia(LISTA[0]);
    });
    terminarAudio(result);
    expect(motor.proyectar).toHaveBeenCalledWith(LISTA[1]);
    expect(motor.reproducir).not.toHaveBeenCalled();
  });

  it("sin la página de Multimedia abierta, igual sigue con la siguiente", () => {
    const hook = renderHook(() => useMediaPlayer(), {wrapper: MediaPlayerProvider});
    act(() => {
      hook.result.current.setLista(LISTA);
      hook.result.current.setAutoAvanzar(true);
      hook.result.current.playMedia(LISTA[0]);
    });
    terminarAudio(hook.result);
    expect(hook.result.current.currentMedia?.id).toBe(2);
  });
});

describe("compatibilidad con la app móvil", () => {
  it("un audio lanzado desde el celular (solo audio) no salta a otra pista", () => {
    const {result, motor} = montar();
    act(() => {
      result.current.setAutoAvanzar(true);
      // La app móvil lo manda por IPC con 'solo-audio-play'
      manejadores["solo-audio-play"]({}, {id: 1, tipo: "audio", url: LISTA[0].url, nombre: "Pista 1"});
    });
    expect(result.current.currentMedia?.soloAudio).toBe(true);
    terminarAudio(result);
    expect(motor.reproducir).not.toHaveBeenCalled();
    expect(motor.proyectar).not.toHaveBeenCalled();
  });

  it("los controles del celular (pausa/play/stop) siguen funcionando", () => {
    const {result} = montar();
    act(() => manejadores["solo-audio-play"]({}, {id: 1, tipo: "audio", url: LISTA[0].url, nombre: "Pista 1"}));
    expect(result.current.isPlaying).toBe(true);
    act(() => manejadores["solo-audio-control"]({}, {action: "pause"}));
    expect(result.current.isPlaying).toBe(false);
    act(() => manejadores["solo-audio-control"]({}, {action: "play"}));
    expect(result.current.isPlaying).toBe(true);
  });
});

describe("anterior y siguiente manuales", () => {
  it("avanzan por la lista y no pasan del borde", () => {
    const {result, motor} = montar();
    act(() => result.current.playMedia(LISTA[1]));
    act(() => result.current.avanzar(1));
    expect(motor.reproducir).toHaveBeenLastCalledWith(LISTA[2]);
    act(() => result.current.avanzar(-1));
    expect(motor.reproducir).toHaveBeenLastCalledWith(LISTA[0]);

    act(() => result.current.playMedia(LISTA[0]));
    motor.reproducir.mockClear();
    let cambio;
    act(() => {
      cambio = result.current.avanzar(-1);
    });
    expect(cambio).toBe(false);
    expect(motor.reproducir).not.toHaveBeenCalled();
  });
});
