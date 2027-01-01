import {useMemo} from "react";
import {estiloDeTramo, palabrasDeTramo, parsearMarcado} from "../utils/textoRico";

// Dibuja un marcado de texto con formato (ver utils/textoRico.js). Cada línea es
// un bloque con su alineación; el resto hereda el tamaño, la fuente y el color
// del contenedor. Con `palabraClassName` cada palabra sale envuelta (lo usan las
// plantillas animadas para entrar palabra por palabra).
export default function TextoRico({marcado, palabraClassName}) {
  const lineas = useMemo(
    () => parsearMarcado(marcado).filter((l) => l.runs.length > 0),
    [marcado],
  );

  return lineas.map((linea, i) => (
    <span key={`linea-${i}`} style={{display: "block", textAlign: linea.align}}>
      {linea.runs.map((run, j) => {
        const estilo = estiloDeTramo(run);
        if (!palabraClassName) {
          return (
            <span key={`tramo-${j}`} style={estilo}>
              {run.text}
            </span>
          );
        }
        return palabrasDeTramo(run.text).map((trozo, k) =>
          trozo.trim() ? (
            <span key={`tramo-${j}-${k}`} className={palabraClassName} style={estilo}>
              {trozo}
            </span>
          ) : (
            // el espacio entre palabras de un tramo subrayado también se subraya
            <span key={`espacio-${j}-${k}`} style={run.u ? {textDecoration: "underline", textUnderlineOffset: "0.12em"} : undefined}>
              {trozo}
            </span>
          ),
        );
      })}
    </span>
  ));
}
