// Biblia: libro → capítulo → versículos. Tocar un versículo abre la vista previa
// (anterior, actual y siguiente, y deslizando el resto del capítulo). Ahí tocar
// una tarjeta la proyecta; un versículo dividido es una tarjeta por parte.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BarraPasar, Encabezado, Insignia } from './Navegacion';
import { buscarLibros, leerReferencia, normalizar } from '../utils/referencia';

// Versículo de este capítulo que está en pantalla, o 0.
export const versoEnPantalla = (pantalla, libro, capitulo) => {
  if (!libro || !capitulo || pantalla?.tipo !== 'biblia' || pantalla.origen !== 'biblia') return 0;
  if (normalizar(pantalla.titulo) !== normalizar(libro.nombre)) return 0;
  const [cap, ver] = String(pantalla.numero || '').split(':').map(Number);
  return cap === Number(capitulo) ? ver || 0 : 0;
};

const TextoVerso = ({ numero, texto, parte }) => {
  const desde = parte ? texto.indexOf(parte) : -1;
  return (
    <Text style={[estilos.versoTexto, desde >= 0 && { color: '#94a3b8' }]}>
      <Text style={estilos.versoNumero}>{numero}  </Text>
      {desde >= 0 ? (
        <>
          {texto.slice(0, desde)}
          <Text style={estilos.parte}>{parte}</Text>
          {texto.slice(desde + parte.length)}
        </>
      ) : texto}
    </Text>
  );
};

export default function VistaBiblia({
  libros, libro, capitulo, versiculo, testamento, busqueda, capitulos, capituloUrl,
  pantalla, partes, enviando, aviso, tablet, favoritos, dividirUrl,
  onTestamento, onBusqueda, onIr, onElegir, onProyectar, onAnterior, onSiguiente, onFavorito,
}) {
  const [versos, setVersos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState('');
  const lista = useRef(null);
  const ultimo = useRef(0); // último versículo que se miró en este capítulo

  const enPantalla = versoEnPantalla(pantalla, libro, capitulo);
  // 0 también si se pidió una cita que el capítulo no tiene (juan 3 99)
  const elegido = Number(versiculo) <= versos.length ? Number(versiculo) || 0 : 0;
  const dividido = enPantalla > 0 && partes.total > 1;

  // Si la compu cambia de versículo, la vista previa lo sigue
  const visto = useRef(enPantalla);
  useEffect(() => {
    if (enPantalla && enPantalla !== visto.current && elegido) onElegir(enPantalla);
    visto.current = enPantalla;
  }, [enPantalla]);

  useEffect(() => {
    setVersos([]);
    setFallo('');
    ultimo.current = 0; // un capítulo nuevo se abre desde el versículo 1
    if (!libro?.id || !capitulo || !capituloUrl) return undefined;
    let cancelado = false;
    setCargando(true);
    fetch(`${capituloUrl}/${encodeURIComponent(libro.id)}/${capitulo}`, { headers: { Accept: 'application/json' } })
      .then((r) => r.json())
      .then((json) => {
        if (cancelado) return;
        if (json?.ok && Array.isArray(json.versos)) setVersos(json.versos);
        else setFallo(json?.error || 'No se pudo leer el capítulo.');
      })
      .catch(() => !cancelado && setFallo('Sin conexión con la compu.'))
      .finally(() => !cancelado && setCargando(false));
    return () => { cancelado = true; };
  }, [libro?.id, capitulo, capituloUrl]);

  // En cuántas partes se vería cada versículo (lo calcula la compu). Se pide el
  // capítulo por tandas, empezando por los que rodean al elegido.
  const [divisiones, setDivisiones] = useState({ de: null, porVerso: {} });
  const enPrevia = elegido > 0;
  useEffect(() => {
    if (!enPrevia || !dividirUrl || !versos.length) return undefined;
    let cancelado = false;
    let espera = null;
    const centro = Number(versiculo) || 1;
    const numeros = versos.map((_, i) => i + 1).sort((a, b) => Math.abs(a - centro) - Math.abs(b - centro));
    const pedir = async (desde, intento) => {
      const grupo = numeros.slice(desde, desde + 20);
      if (!grupo.length) return;
      const res = await fetch(dividirUrl, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ textos: grupo.map((n) => String(versos[n - 1])) }),
      });
      const json = res.ok ? await res.json() : null;
      if (cancelado || !json) return; // compu sin actualizar: se ven enteros
      if (!json.partes) {
        // Proyector cerrado o todavía abriéndose
        if (intento < 3) espera = setTimeout(() => pedir(desde, intento + 1).catch(() => {}), 3000);
        return;
      }
      setDivisiones((antes) => ({
        de: versos,
        porVerso: {
          ...(antes.de === versos ? antes.porVerso : {}),
          ...Object.fromEntries(grupo.map((n, i) => [n, json.partes[i]])),
        },
      }));
      await pedir(desde + 20, 0);
    };
    pedir(0, 0).catch(() => { /* sin conexión: se ven enteros */ });
    return () => { cancelado = true; clearTimeout(espera); };
  }, [enPrevia, versos, dividirUrl, pantalla?.proyectorAbierto]);

  // Las partes de un versículo: las que se ven ahora o las que calculó la compu
  const trozosDe = (n) => {
    if (n === enPantalla && partes.total > 1 && partes.textos.length === partes.total) return partes.textos;
    const calculadas = divisiones.de === versos ? divisiones.porVerso[n] : null;
    return calculadas?.length > 1 ? calculadas : [String(versos[n - 1] || '')];
  };
  const tarjetas = enPrevia
    ? versos.flatMap((_, i) => {
      const trozos = trozosDe(i + 1);
      return trozos.map((texto, j) => ({ n: i + 1, texto, parte: j + 1, trozos }));
    })
    : [];

  // Vista previa: mantener a la vista la tarjeta actual (la parte que se ve),
  // salvo que el usuario ya esté deslizando por el capítulo
  const previa = useRef(null);
  const arrastrado = useRef(false);
  const foco = `${elegido}-${enPantalla === elegido && partes.total > 1 ? partes.parte : 1}`;
  const indiceFoco = tarjetas.findIndex((t) => `${t.n}-${t.parte}` === foco);
  useEffect(() => { arrastrado.current = false; }, [foco]);
  useEffect(() => {
    if (indiceFoco >= 0 && !arrastrado.current) {
      previa.current?.scrollToIndex({ index: indiceFoco, viewPosition: 0.3, animated: true });
    }
  }, [foco, indiceFoco]);

  // En la lista, dejar a la vista el versículo en pantalla o el último que se miró
  if (elegido) ultimo.current = elegido;
  useEffect(() => {
    const destacado = enPantalla || ultimo.current;
    if (!elegido && destacado > 0 && destacado <= versos.length) {
      lista.current?.scrollToIndex({ index: destacado - 1, viewPosition: 0.3, animated: false });
    }
  }, [enPantalla, elegido, versos]);

  const referencia = useMemo(() => leerReferencia(libros, busqueda), [libros, busqueda]);
  const librosVisibles = useMemo(() => {
    if (referencia) return [];
    if (busqueda.trim()) return buscarLibros(libros, busqueda);
    return testamento === 'antiguo' ? libros.slice(0, 39) : libros.slice(39);
  }, [libros, busqueda, testamento, referencia]);

  // ── 1. Libro ──
  if (!libro) {
    return (
      <View style={{ flex: 1, minHeight: 0 }}>
        <TextInput
          value={busqueda}
          onChangeText={onBusqueda}
          placeholder="Libro o cita: juan 3 16"
          placeholderTextColor="#7c7c7c"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => referencia && onIr(referencia.libro, referencia.capitulo, referencia.versiculo)}
          style={estilos.buscar}
        />
        {!!referencia && (
          <Pressable
            onPress={() => { Keyboard.dismiss(); onIr(referencia.libro, referencia.capitulo, referencia.versiculo); }}
            style={({ pressed }) => [estilos.ir, pressed && { opacity: 0.75 }]}
          >
            <Text style={estilos.irTexto}>
              Ir a {referencia.libro.nombre} {referencia.capitulo}{referencia.versiculo ? `:${referencia.versiculo}` : ''}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#ffffff" />
          </Pressable>
        )}
        {!busqueda.trim() && (
          <View style={estilos.testamentos}>
            {[['antiguo', 'Antiguo Testamento'], ['nuevo', 'Nuevo Testamento']].map(([id, label]) => (
              <Pressable key={id} onPress={() => onTestamento(id)} style={[estilos.testamento, testamento === id && estilos.testamentoActivo]}>
                <Text style={[estilos.testamentoTexto, testamento === id && { color: '#ffffff' }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <FlatList
          key={`libros-${tablet ? 4 : 2}`}
          style={{ flex: 1 }}
          data={librosVisibles}
          numColumns={tablet ? 4 : 2}
          keyExtractor={(l) => l.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          columnWrapperStyle={{ gap: 8 }}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => { Keyboard.dismiss(); onIr(item); }}
              style={({ pressed }) => [estilos.libro, { maxWidth: tablet ? '24%' : '49%' }, pressed && { opacity: 0.75 }]}
            >
              <Text style={estilos.libroTexto} numberOfLines={1}>{item.nombre}</Text>
            </Pressable>
          )}
        />
      </View>
    );
  }

  // ── 2. Capítulo ──
  if (!capitulo) {
    const columnas = tablet ? 8 : 5;
    return (
      <View style={{ flex: 1, minHeight: 0 }}>
        <Encabezado atras="Libros" onAtras={() => onIr(null)} titulo={libro.nombre} />
        <Text style={estilos.paso}>Elige el capítulo</Text>
        <FlatList
          key={`caps-${columnas}`}
          style={{ flex: 1 }}
          data={capitulos}
          numColumns={columnas}
          keyExtractor={(n) => String(n)}
          columnWrapperStyle={{ gap: 8 }}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          ListEmptyComponent={<Text style={estilos.vacio}>Conecta con la compu para ver los capítulos.</Text>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onIr(libro, item)}
              style={({ pressed }) => [estilos.capitulo, { maxWidth: `${96 / columnas}%` }, pressed && { opacity: 0.75 }]}
            >
              <Text style={estilos.capituloTexto}>{item}</Text>
            </Pressable>
          )}
        />
      </View>
    );
  }

  // ── 3. Versículos ──
  if (!elegido) {
    return (
      <View style={{ flex: 1, minHeight: 0 }}>
        <Encabezado atras="Capítulos" onAtras={() => onIr(libro)} titulo={`${libro.nombre} ${capitulo}`} />
        {cargando && <ActivityIndicator color="#ffffff" style={{ marginVertical: 12 }} />}
        <FlatList
          ref={lista}
          style={{ flex: 1 }}
          data={versos}
          extraData={`${enPantalla}-${partes.parte}`}
          keyExtractor={(_, i) => String(i)}
          initialNumToRender={20}
          contentContainerStyle={{ gap: 6, paddingBottom: 4 }}
          ListEmptyComponent={!cargando ? <Text style={estilos.vacio}>{fallo}</Text> : null}
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            lista.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
            setTimeout(() => lista.current?.scrollToIndex({ index, viewPosition: 0.3, animated: false }), 120);
          }}
          renderItem={({ item, index }) => {
            const n = index + 1;
            const activo = n === enPantalla;
            return (
              <Pressable
                onPress={() => onElegir(n)}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                style={({ pressed }) => [estilos.verso, activo && estilos.versoActivo, pressed && { opacity: 0.75 }]}
              >
                {activo && (
                  <View style={estilos.cabecera}>
                    <Text style={estilos.enPantalla}>En pantalla</Text>
                    {dividido && <Insignia texto={`parte ${partes.parte}/${partes.total}`} />}
                  </View>
                )}
                <TextoVerso numero={n} texto={String(item || '')} parte={activo && dividido ? partes.texto : ''} />
              </Pressable>
            );
          }}
        />
        {!!aviso && <Text style={estilos.aviso}>{aviso}</Text>}
      </View>
    );
  }

  // ── 4. Vista previa: anterior, actual y siguiente ──
  const divididoActual = elegido === enPantalla && dividido;
  const ultimaParte = !divididoActual || partes.parte >= partes.total;
  const primeraParte = !divididoActual || partes.parte <= 1;
  const marcado = favoritos.has(`rv60:${libro.id}:${Number(capitulo)}:${elegido}`);
  const division = divididoActual && {
    parte: partes.parte,
    total: partes.total,
    nota: !ultimaParte
      ? `Siguiente muestra la parte ${partes.parte + 1}`
      : elegido < versos.length
        ? `Siguiente pasa al versículo ${elegido + 1}`
        : 'Es el final del capítulo',
  };

  const lugarDe = (n) => ({ [elegido - 1]: 'Anterior', [elegido]: 'Actual', [elegido + 1]: 'Siguiente' })[n] || '';

  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <Encabezado
        atras="Versículos"
        onAtras={() => onIr(libro, capitulo)}
        titulo={`${libro.nombre} ${capitulo}:${elegido}`}
        favorito={marcado}
        onFavorito={() => onFavorito(elegido, versos[elegido - 1] || '')}
      />
      <FlatList
        ref={previa}
        style={{ flex: 1 }}
        data={tarjetas}
        extraData={`${elegido}-${enPantalla}-${partes.parte}`}
        keyExtractor={(t) => `${t.n}-${t.parte}`}
        initialNumToRender={12}
        contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
        maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
        onScrollBeginDrag={() => { arrastrado.current = true; }}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          previa.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
          setTimeout(() => previa.current?.scrollToIndex({ index, viewPosition: 0.3, animated: false }), 120);
        }}
        renderItem={({ item: { n, texto, parte, trozos } }) => {
          const total = trozos.length;
          const activo = n === enPantalla && (total === 1 || (partes.total > 1 && partes.parte === parte));
          const lugar = lugarDe(n);
          const rotulo = [lugar, activo ? 'En pantalla' : ''].filter(Boolean).join(' · ');
          return (
            <Pressable
              onPress={() => onProyectar(n, parte, trozos)}
              disabled={enviando}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              style={({ pressed }) => [
                estilos.verso,
                n === elegido ? estilos.actual : estilos.vecino,
                total > 1 && estilos.dividida,
                activo && estilos.versoActivo,
                pressed && { opacity: 0.75 },
              ]}
            >
              {(!!rotulo || total > 1) && (
                <View style={estilos.cabecera}>
                  <Text style={activo ? estilos.enPantalla : estilos.rotulo}>{rotulo}</Text>
                  {total > 1 && <Insignia texto={`parte ${parte} de ${total}`} />}
                </View>
              )}
              <Text style={[estilos.versoTexto, n === elegido ? estilos.actualTexto : estilos.vecinoTexto]}>
                <Text style={estilos.versoNumero}>{n}  </Text>
                {texto}
              </Text>
            </Pressable>
          );
        }}
      />
      <BarraPasar
        aviso={aviso}
        centro={elegido === enPantalla ? `Vers. ${elegido}` : 'Toca para proyectar'}
        division={division}
        anterior={{
          label: 'Anterior',
          onPress: onAnterior,
          disabled: enviando || (primeraParte && elegido <= 1),
        }}
        siguiente={{
          label: 'Siguiente',
          onPress: onSiguiente,
          disabled: enviando || (ultimaParte && elegido >= versos.length),
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  buscar: {
    color: '#f1f5f9', fontSize: 15, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(148,163,184,0.25)',
    backgroundColor: 'rgba(15,23,42,0.7)', paddingHorizontal: 14, paddingVertical: 11, marginBottom: 10,
  },
  ir: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minHeight: 52, borderRadius: 14, backgroundColor: '#059669',
  },
  irTexto: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  testamentos: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  testamento: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: 'rgba(148,163,184,0.1)' },
  testamentoActivo: { backgroundColor: 'rgba(251,191,36,0.24)' },
  testamentoTexto: { color: '#94a3b8', fontSize: 13, fontWeight: '800' },
  libro: {
    flex: 1, justifyContent: 'center', minHeight: 48, paddingHorizontal: 12,
    borderRadius: 12, backgroundColor: 'rgba(30,41,59,0.6)',
  },
  libroTexto: { color: '#f1f5f9', fontSize: 15, fontWeight: '700' },
  paso: { color: '#94a3b8', fontSize: 13, marginBottom: 8 },
  capitulo: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 52, borderRadius: 12, backgroundColor: 'rgba(30,41,59,0.6)' },
  capituloTexto: { color: '#f1f5f9', fontSize: 17, fontWeight: '800' },
  vacio: { color: '#94a3b8', fontSize: 13, textAlign: 'center', paddingVertical: 20 },
  verso: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: 'rgba(30,41,59,0.45)' },
  versoActivo: { borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.14)' },
  enPantalla: { color: '#6ee7b7', fontSize: 11, fontWeight: '800' },
  versoNumero: { color: '#fbbf24', fontSize: 13, fontWeight: '800' },
  versoTexto: { color: '#e2e8f0', fontSize: 16, lineHeight: 23 },
  parte: { color: '#ffffff', fontWeight: '800' },
  aviso: { color: '#fda4af', fontSize: 12, textAlign: 'center', paddingTop: 6 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  rotulo: { color: '#94a3b8', fontSize: 11, fontWeight: '800', marginBottom: 4 },
  vecino: { backgroundColor: 'rgba(30,41,59,0.3)' },
  vecinoTexto: { color: '#aebccf', fontSize: 15, lineHeight: 21 },
  // Las partes de un mismo versículo, igual que en los himnos
  dividida: { borderLeftWidth: 5, borderLeftColor: '#f59e0b' },
  actual: { backgroundColor: 'rgba(30,41,59,0.85)' },
  actualTexto: { fontSize: 17, lineHeight: 25 },
});
