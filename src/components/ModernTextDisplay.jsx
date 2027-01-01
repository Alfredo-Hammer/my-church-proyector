import {Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {AnimatePresence, LazyMotion, domAnimation, m} from "framer-motion";
import {calcularEscalaFuente, CLASS_PX, calcularAjusteTexto} from "../utils/pantallaScale";
import {estiloDeTramo, formatoValido, palabrasDeTramo, parsearMarcado} from "../utils/textoRico";

function parseLines(text) {
  if (!text) return [[""]];
  const lines = String(text).split("\n").filter(Boolean);
  return lines.length
    ? lines.map((l) => l.trim().split(/\s+/).filter(Boolean))
    : [[""]];
}

// Letra con formato: cada línea trae su alineación y cada palabra uno o más
// tramos con su estilo (una palabra puede mezclar estilos: "[b]Gl[/b]oria").
function parseLinesRicas(marcado) {
  return parsearMarcado(marcado)
    .filter((l) => l.runs.length > 0)
    .map((linea) => {
      const palabras = [];
      let actual = [];
      for (const run of linea.runs) {
        for (const trozo of palabrasDeTramo(run.text)) {
          if (!trozo.trim()) {
            if (actual.length) palabras.push(actual);
            actual = [];
            // el espacio que sigue a una palabra subrayada también se subraya
            if (run.u && palabras.length) palabras[palabras.length - 1].subrayaEspacio = true;
          } else {
            actual.push({t: trozo, estilo: estiloDeTramo(run)});
          }
        }
      }
      if (actual.length) palabras.push(actual);
      return {align: linea.align, palabras};
    })
    .filter((l) => l.palabras.length > 0);
}

// Espacio extra entre palabras. Era 0.28em (≈ doble espacio), que gastaba
// ancho, metía más líneas y obligaba a achicar la letra.
const ESPACIADO_PALABRAS = "0.1em";

const EXIT_TRANSITION ={duration: 0.22, ease: [0.4, 0, 1, 1]};
const containerVariants = {
  hidden: {},
  visible: {},
  exit: {opacity: 0, y: -18, filter: "blur(8px)", transition: EXIT_TRANSITION},
};
const wordVariants = (stagger) => ({
  hidden: {opacity: 0, y: 20, filter: "blur(8px)"},
  visible: (i) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {delay: i * stagger, duration: 0.42, ease: [0.25, 0.46, 0.45, 0.94]},
  }),
});

const ModernTextDisplay = ({
  titulo,
  parrafo,
  numero,
  configuracion,
  mostrarTitulo = true,
  formato = "",
}) => {
  const measureRef = useRef(null);
  const measureTituloRef = useRef(null);
  const [fontSizePx, setFontSizePx] = useState(null);
  const [tituloFontSizePx, setTituloFontSizePx] = useState(null);

  // ── Texto visible + clave de animación ──────────────────────────────────
  const [display, setDisplay] = useState({parrafo, titulo, formato});
  const [animKey, setAnimKey] = useState(0);
  const lastChange = useRef(Date.now());

  useEffect(() => {
    if (parrafo === display.parrafo && titulo === display.titulo && formato === display.formato) return;
    const now = Date.now();
    const elapsed = now - lastChange.current;
    lastChange.current = now;
    setDisplay({parrafo, titulo, formato});
    if (elapsed >= 700) setAnimKey((k) => k + 1);
  }, [parrafo, titulo, formato]);

  // ── Tamaño configurado (dispara recálculo) ───────────────────────────────
  const tamañoParrafo = useMemo(
    () => configuracion?.fontSize?.parrafo || "text-10xl",
    [configuracion]
  );
  const tamañoTitulo = useMemo(
    () => configuracion?.fontSize?.titulo || "text-8xl",
    [configuracion]
  );

  // ── Auto-sizing basado en window.innerHeight (siempre preciso) ──────────
  //
  // measureRef usa position:fixed para que su ancho sea siempre 92vw del
  // viewport real, independiente del estado del layout del DOM. Así evitamos
  // leer clientHeight de un contenedor flex que puede estar en mitad de la
  // animación de fullscreen de macOS.
  const ajustar = () => {
    const escala = calcularEscalaFuente();

    // Título: sin auto-fit propio (el contenedor ya lo limita con
    // max-h-[35%] + overflow-hidden), pero sí necesita la misma escala que
    // el párrafo para no verse chico en pantallas de mayor resolución que
    // la de referencia (1920×1080).
    const tituloClass = configuracion?.fontSize?.titulo || "text-8xl";
    const tituloPx = (CLASS_PX[tituloClass] ?? 48) * escala;
    setTituloFontSizePx(tituloPx);

    const measure = measureRef.current;
    if (!measure || !display.parrafo?.trim()) {
      setFontSizePx(null);
      return;
    }

    const configClass = configuracion?.fontSize?.parrafo || "text-10xl";
    const userMaxPx = (CLASS_PX[configClass] ?? 128) * escala;

    // Altura disponible: viewport menos padding (py-[2vh] = 4vh) y un margen
    // chico, menos el alto REAL del título. Antes se reservaba un 46% fijo
    // para el título aunque una referencia como "Juan 3:16" ocupe ~13%, y el
    // versículo se achicaba sin necesidad.
    const tituloVisible = mostrarTitulo && display.titulo?.trim();
    let altoTitulo = 0;
    const medTitulo = measureTituloRef.current;
    if (tituloVisible && medTitulo) {
      medTitulo.style.fontSize = `${tituloPx}px`;
      // el h1 visible tiene max-h-[35%]; + margen inferior mb-[2vh]
      altoTitulo = Math.min(medTitulo.scrollHeight, window.innerHeight * 0.35) + window.innerHeight * 0.02;
    }
    const avail = window.innerHeight * 0.94 - altoTitulo;

    const minPx = Math.max(24 * escala, Math.round(userMaxPx * 0.2));
    setFontSizePx(
      calcularAjusteTexto({
        measureEl: measure,
        texto: display.parrafo,
        disponibleAlto: avail,
        maxFontSizePx: userMaxPx,
        minFontSizePx: minPx,
        lineHeight: 1.3,
      })
    );
  };

  // Ref siempre actualizado → evita stale closures en los event handlers
  const ajustarRef = useRef(null);
  ajustarRef.current = ajustar;

  useLayoutEffect(ajustar, [display.parrafo, display.titulo, mostrarTitulo, tamañoParrafo, tamañoTitulo]);

  // Recalcula cuando cambia el tamaño de ventana (incluyendo animación
  // de fullscreen en macOS que crece el viewport progresivamente)
  useEffect(() => {
    const handler = () => ajustarRef.current?.();
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  // ── Render ───────────────────────────────────────────────────────────────
  // Un solo formato de líneas para los dos casos: {align, palabras: [[{t, estilo}]]}
  const lines = useMemo(() => {
    if (formatoValido(display.formato, display.parrafo)) {
      const ricas = parseLinesRicas(display.formato);
      if (ricas.length) return ricas;
    }
    return parseLines(display.parrafo).map((palabras) => ({
      align: null,
      palabras: palabras.map((w) => [{t: w, estilo: null}]),
    }));
  }, [display.parrafo, display.formato]);
  const wordCount = lines.reduce((s, l) => s + l.palabras.length, 0);
  const stagger = Math.min(0.055, 0.85 / Math.max(wordCount, 1));
  const wVariants = useMemo(() => wordVariants(stagger), [stagger]);

  let wordIdx = 0;

  return (
    <LazyMotion features={domAnimation} strict>
      {/*
        measureRef: position fixed + left/right 4vw → ancho = 92vw del viewport.
        Se coloca a top:-9999px para que sea invisible sin afectar el layout.
        scrollHeight aquí refleja la altura real que tendría el texto en pantalla.
      */}
      <p
        ref={measureRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          top: "-9999px",
          left: "2vw",
          right: "2vw",
          visibility: "hidden",
          pointerEvents: "none",
          zIndex: -1,
          fontWeight: 600,
          lineHeight: 1.3,
          whiteSpace: "pre-line",
          wordSpacing: ESPACIADO_PALABRAS,
          overflow: "visible",
        }}
      >
        {display.parrafo
          ? display.parrafo.split("\n").filter(Boolean).join("\n")
          : ""}
      </p>
      {/* Medidor del título: mismo ancho/estilo que el h1 visible */}
      <h1
        ref={measureTituloRef}
        aria-hidden="true"
        className="font-bold tracking-wide break-words"
        style={{
          position: "fixed",
          top: "-9999px",
          left: "2vw",
          right: "2vw",
          visibility: "hidden",
          pointerEvents: "none",
          zIndex: -1,
          margin: 0,
        }}
      >
        {display.titulo || ""}
      </h1>

      <div className="text-center z-10 relative size-screen flex flex-col justify-center px-[2vw] py-[2vh] overflow-hidden">
        {/* Título */}
        {mostrarTitulo && display.titulo?.trim() && (
          <AnimatePresence mode="wait">
            <m.h1
              key={`title-${animKey}`}
              initial={{opacity: 0, y: -16, filter: "blur(5px)"}}
              animate={{opacity: 1, y: 0, filter: "blur(0px)", transition: {duration: 0.45, ease: "easeOut"}}}
              exit={{opacity: 0, y: -12, filter: "blur(5px)", transition: EXIT_TRANSITION}}
              className="font-bold mb-[2vh] tracking-wide shrink-0 overflow-hidden break-words max-h-[35%]"
              style={{
                color: configuracion?.colorSecundario || "#ffffff",
                fontSize: tituloFontSizePx ? `${tituloFontSizePx}px` : undefined,
              }}
            >
              {display.titulo}
            </m.h1>
          </AnimatePresence>
        )}

        {/* Párrafo */}
        <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
          <p
            className="font-semibold w-full"
            style={{
              color: configuracion?.colorSecundario,
              lineHeight: 1.3,
              wordSpacing: ESPACIADO_PALABRAS,
              fontSize: fontSizePx ? `${fontSizePx}px` : undefined,
            }}
          >
            <AnimatePresence mode="wait">
              <m.span
                key={`block-${animKey}`}
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                style={{display: "block"}}
              >
                {lines.map((linea, li) => (
                  <span
                    key={`line-${li}`}
                    style={{display: "block", ...(linea.align ? {textAlign: linea.align} : {})}}
                  >
                    {linea.palabras.map((segmentos) => {
                      const wordPos = wordIdx++;
                      return (
                        <Fragment key={`word-${wordPos}-${segmentos[0].t.slice(0, 5)}`}>
                          <m.span
                            custom={wordPos}
                            variants={wVariants}
                            style={{display: "inline-block"}}
                          >
                            {segmentos.map((seg, k) => (
                              <span key={`seg-${k}`} style={seg.estilo || undefined}>
                                {seg.t}
                              </span>
                            ))}
                          </m.span>
                          {segmentos.subrayaEspacio ? (
                            <span style={{textDecoration: "underline", textUnderlineOffset: "0.12em"}}>{" "}</span>
                          ) : (
                            " "
                          )}
                        </Fragment>
                      );
                    })}
                  </span>
                ))}
              </m.span>
            </AnimatePresence>
          </p>
        </div>
      </div>
    </LazyMotion>
  );
};

export default ModernTextDisplay;
