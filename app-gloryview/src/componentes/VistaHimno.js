// Himno abierto: tocar una estrofa la proyecta; abajo, Anterior / Siguiente.
import { useEffect, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { BarraPasar, Encabezado, Insignia } from './Navegacion';

// De qué párrafo y parte es cada diapositiva. Sin dato (compu sin actualizar o
// himnario guardado en el teléfono) cada una es un párrafo.
const rotulo = (himno, i) => himno.diapositivas?.[i] || { parrafo: i + 1, parte: 1, total: 1 };

export const contarParrafos = (himno) => {
  const n = himno?.parrafos?.length || 0;
  return n ? rotulo(himno, n - 1).parrafo : 0;
};

// Posición de la estrofa que está en pantalla, o -1. `local` es la última que
// se tocó aquí (desempata cuando el coro se repite).
export const estrofaEnPantalla = (himno, pantalla, local) => {
  if (!himno) return -1;
  const estrofas = himno.parrafos || [];
  if (!pantalla) return Number.isInteger(local) ? local : -1;
  if (pantalla.tipo !== 'himno' || String(pantalla.titulo || '') !== String(himno.titulo || '')) return -1;
  if (estrofas[local] === pantalla.parrafo) return local;
  return estrofas.indexOf(pantalla.parrafo);
};

export default function VistaHimno({
  himno, actual, enviando, aviso, puedeFavorito, onFavorito, onVolver, onProyectar,
}) {
  const lista = useRef(null);
  const estrofas = himno.parrafos || [];
  const visto = actual >= 0 && actual < estrofas.length ? rotulo(himno, actual) : null;
  const division = visto && visto.total > 1 && {
    parte: visto.parte,
    total: visto.total,
    nota: visto.parte < visto.total
      ? `Siguiente muestra la parte ${visto.parte + 1}`
      : actual < estrofas.length - 1
        ? `Siguiente pasa al párrafo ${visto.parrafo + 1}`
        : 'Es el final del himno',
  };

  // Que la estrofa en pantalla quede a la vista
  useEffect(() => {
    if (actual >= 0 && actual < estrofas.length) {
      lista.current?.scrollToIndex({ index: actual, viewPosition: 0.3, animated: true });
    }
  }, [actual, estrofas.length]);

  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <Encabezado
        atras="Himnos"
        onAtras={onVolver}
        titulo={`${himno.numero ? `${himno.numero}. ` : ''}${himno.titulo}`}
        favorito={Boolean(himno.favorito)}
        onFavorito={onFavorito}
        favoritoDesactivado={!puedeFavorito}
      />
      <FlatList
        ref={lista}
        style={{ flex: 1 }}
        data={estrofas}
        extraData={actual}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ gap: 10, paddingBottom: 4 }}
        onScrollToIndexFailed={({ index, averageItemLength }) =>
          lista.current?.scrollToOffset({ offset: index * averageItemLength, animated: true })
        }
        renderItem={({ item, index }) => {
          const activa = index === actual;
          const r = rotulo(himno, index);
          return (
            <Pressable
              onPress={() => onProyectar(index)}
              disabled={enviando}
              accessibilityRole="button"
              accessibilityState={{ selected: activa }}
              style={({ pressed }) => [
                estilos.estrofa,
                r.total > 1 && estilos.dividida,
                activa && estilos.estrofaActiva,
                pressed && { opacity: 0.75 },
              ]}
            >
              <View style={estilos.cabecera}>
                <Text style={[estilos.numero, activa && { color: '#6ee7b7' }]}>
                  {activa ? `Párrafo ${r.parrafo} · En pantalla` : `Párrafo ${r.parrafo}`}
                </Text>
                {r.total > 1 && <Insignia texto={`parte ${r.parte} de ${r.total}`} />}
              </View>
              <Text style={estilos.texto}>{String(item || '')}</Text>
            </Pressable>
          );
        }}
      />
      <BarraPasar
        aviso={aviso}
        centro={visto ? `Párrafo ${visto.parrafo} de ${contarParrafos(himno)}` : `${contarParrafos(himno)} párrafos`}
        division={division}
        anterior={{ label: 'Anterior', onPress: () => onProyectar(actual - 1), disabled: enviando || actual <= 0 }}
        siguiente={{
          label: actual < 0 ? 'Empezar' : 'Siguiente',
          onPress: () => onProyectar(actual + 1),
          disabled: enviando || actual >= estrofas.length - 1,
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  estrofa: {
    padding: 14, borderRadius: 14, borderWidth: 2,
    borderColor: 'transparent', backgroundColor: 'rgba(30,41,59,0.6)',
  },
  // Las partes de un mismo párrafo llevan el mismo borde ámbar a la izquierda
  dividida: { borderLeftWidth: 5, borderLeftColor: '#f59e0b' },
  estrofaActiva: { borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.14)' },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  numero: { color: '#64748b', fontSize: 11, fontWeight: '800' },
  texto: { color: '#f1f5f9', fontSize: 16, lineHeight: 23 },
});
