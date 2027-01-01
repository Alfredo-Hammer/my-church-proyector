import {useCallback, useEffect, useRef, useState} from "react";
import {
  FaAlignCenter,
  FaAlignJustify,
  FaAlignLeft,
  FaAlignRight,
  FaBold,
  FaEraser,
  FaFont,
  FaItalic,
  FaRedo,
  FaUnderline,
  FaUndo,
} from "react-icons/fa";
import {COLORES_TEXTO, htmlAMarcado, marcadoAHtml} from "../utils/textoRico";

// Color normal del texto dentro del editor. Se usa como "sin color": al
// guardar, un tramo con este color vuelve a tomar el color del proyector.
const COLOR_BASE = "#f1f5f9";

function Boton({activo, onClick, titulo, children, disabled}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      aria-pressed={activo}
      disabled={disabled}
      // mousedown no debe quitarle el foco (y la selección) al texto
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex size-8 items-center justify-center rounded-lg text-sm transition-colors disabled:opacity-30 ${
        activo ? "bg-white/15 text-white" : "text-slate-400 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

const Separador = () => <span className="mx-1 h-5 w-px bg-white/10" aria-hidden="true" />;

/**
 * Editor de texto con formato, con una barra de herramientas como la de Word:
 * negrita, cursiva, subrayado, color, alineación por línea, deshacer/rehacer y
 * limpiar formato. Entrega el texto como "marcado" (ver utils/textoRico.js).
 *
 * No es controlado: carga `marcadoInicial` al montarse. Para cambiar el
 * contenido desde afuera, cambia su `key`.
 */
export default function EditorTextoRico({marcadoInicial, onChange, onGuardar, onCancelar}) {
  const editorRef = useRef(null);
  const [activos, setActivos] = useState({});
  const [paletaAbierta, setPaletaAbierta] = useState(false);

  const emitir = useCallback(() => {
    if (editorRef.current) onChange?.(htmlAMarcado(editorRef.current, {colorBase: COLOR_BASE}));
  }, [onChange]);

  const leerEstado = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel?.anchorNode || !el.contains(sel.anchorNode)) return;
    const q = (c) => {
      try {
        return document.queryCommandState(c);
      } catch {
        return false;
      }
    };
    setActivos({
      b: q("bold"),
      i: q("italic"),
      u: q("underline"),
      l: q("justifyLeft"),
      c: q("justifyCenter"),
      r: q("justifyRight"),
      j: q("justifyFull"),
    });
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    el.innerHTML = marcadoAHtml(marcadoInicial);
    // El formato sale como estilos en línea (más fácil de leer al guardar)
    try {
      document.execCommand("styleWithCSS", false, true);
      document.execCommand("defaultParagraphSeparator", false, "div");
    } catch {
      /* navegadores sin execCommand: el editor igual funciona con teclado */
    }
    el.focus();
    // cursor al final
    const rango = document.createRange();
    rango.selectNodeContents(el);
    rango.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(rango);
    emitir();
    document.addEventListener("selectionchange", leerEstado);
    return () => document.removeEventListener("selectionchange", leerEstado);
    // solo al montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const comando = (nombre, valor) => {
    editorRef.current?.focus();
    document.execCommand(nombre, false, valor);
    emitir();
    leerEstado();
  };

  const limpiarFormato = () => {
    editorRef.current?.focus();
    document.execCommand("removeFormat");
    document.execCommand("foreColor", false, COLOR_BASE);
    document.execCommand("justifyCenter");
    emitir();
    leerEstado();
  };

  const aplicarColor = (valor) => {
    comando("foreColor", valor || COLOR_BASE);
    setPaletaAbierta(false);
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Barra de herramientas */}
      <div className="relative flex flex-wrap items-center gap-0.5 rounded-xl border border-white/10 bg-slate-900/80 px-1.5 py-1">
        <Boton titulo="Deshacer (Ctrl+Z)" onClick={() => comando("undo")}>
          <FaUndo className="text-xs" />
        </Boton>
        <Boton titulo="Rehacer (Ctrl+Y)" onClick={() => comando("redo")}>
          <FaRedo className="text-xs" />
        </Boton>
        <Separador />
        <Boton titulo="Negrita (Ctrl+B)" activo={activos.b} onClick={() => comando("bold")}>
          <FaBold />
        </Boton>
        <Boton titulo="Cursiva (Ctrl+I)" activo={activos.i} onClick={() => comando("italic")}>
          <FaItalic />
        </Boton>
        <Boton titulo="Subrayado (Ctrl+U)" activo={activos.u} onClick={() => comando("underline")}>
          <FaUnderline />
        </Boton>
        <Boton titulo="Color del texto" activo={paletaAbierta} onClick={() => setPaletaAbierta((v) => !v)}>
          <FaFont />
        </Boton>
        <Separador />
        <Boton titulo="Alinear a la izquierda" activo={activos.l} onClick={() => comando("justifyLeft")}>
          <FaAlignLeft />
        </Boton>
        <Boton titulo="Centrar" activo={activos.c} onClick={() => comando("justifyCenter")}>
          <FaAlignCenter />
        </Boton>
        <Boton titulo="Alinear a la derecha" activo={activos.r} onClick={() => comando("justifyRight")}>
          <FaAlignRight />
        </Boton>
        <Boton titulo="Justificar" activo={activos.j} onClick={() => comando("justifyFull")}>
          <FaAlignJustify />
        </Boton>
        <Separador />
        <Boton titulo="Quitar todo el formato" onClick={limpiarFormato}>
          <FaEraser />
        </Boton>

        {paletaAbierta && (
          <div className="absolute left-0 top-full z-20 mt-1 flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900 p-2 shadow-xl">
            {COLORES_TEXTO.map((c) => (
              <button
                key={c.valor}
                type="button"
                title={c.nombre}
                aria-label={c.nombre}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => aplicarColor(c.valor)}
                className="size-6 rounded-full border border-white/20 transition-transform hover:scale-110"
                style={{backgroundColor: c.valor}}
              />
            ))}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => aplicarColor(null)}
              className="ml-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10"
            >
              Sin color
            </button>
          </div>
        )}
      </div>

      {/* Área de edición: centrada como el proyector; la letra base es "media" para que la negrita se note */}
      <div
        ref={editorRef}
        role="textbox"
        aria-multiline="true"
        aria-label="Texto del párrafo"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onInput={emitir}
        onBlur={emitir}
        onPaste={(e) => {
          // Se pega solo el texto: el formato de otras páginas o de Word no entra
          e.preventDefault();
          const texto = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, texto);
        }}
        onDrop={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancelar?.();
          if (e.key === "Enter" && e.ctrlKey) {
            e.preventDefault();
            onGuardar?.();
          }
        }}
        className="min-h-[220px] max-h-[44vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-800/80 px-5 py-4 text-center text-lg font-medium leading-relaxed outline-none transition-colors focus:border-amber-500/50"
        style={{color: COLOR_BASE}}
      />
    </div>
  );
}
