// Piezas de navegación compartidas por Himnos y Biblia.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SECCIONES = [
  { id: 'inicio', label: 'Inicio', icon: 'home', color: '#10b981' },
  { id: 'himnos', label: 'Himnos', icon: 'musical-notes', color: '#818cf8' },
  { id: 'biblia', label: 'Biblia', icon: 'book', color: '#fbbf24' },
  { id: 'presentaciones', label: 'Orden', icon: 'list', color: '#fb923c' },
];

// Barra fija de abajo: cambiar de Himnos a Biblia con un toque.
export const BarraSecciones = ({ seccion, onCambiar }) => (
  <View style={estilos.secciones}>
    {SECCIONES.map((s) => {
      const activa = seccion === s.id;
      return (
        <Pressable
          key={s.id}
          onPress={() => onCambiar(s.id)}
          accessibilityRole="tab"
          accessibilityState={{ selected: activa }}
          style={({ pressed }) => [estilos.seccion, pressed && estilos.presionado]}
        >
          <Ionicons name={activa ? s.icon : `${s.icon}-outline`} size={22} color={activa ? s.color : '#64748b'} />
          <Text style={[estilos.seccionTexto, activa && { color: s.color }]}>{s.label}</Text>
        </Pressable>
      );
    })}
  </View>
);

// Encabezado con "atrás" a la izquierda, título y favorito opcional.
export const Encabezado = ({ titulo, atras, onAtras, favorito, onFavorito, favoritoDesactivado }) => (
  <View style={estilos.encabezado}>
    {!!onAtras && (
      <Pressable
        onPress={onAtras}
        accessibilityRole="button"
        accessibilityLabel={`Volver a ${atras}`}
        hitSlop={8}
        style={({ pressed }) => [estilos.atras, pressed && estilos.presionado]}
      >
        <Ionicons name="chevron-back" size={18} color="#e2e8f0" />
        <Text style={estilos.atrasTexto} numberOfLines={1}>{atras}</Text>
      </Pressable>
    )}
    <Text style={estilos.titulo} numberOfLines={1}>{titulo}</Text>
    {!!onFavorito && (
      <Pressable
        onPress={onFavorito}
        disabled={favoritoDesactivado}
        accessibilityRole="button"
        accessibilityLabel={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        hitSlop={8}
        style={({ pressed }) => [estilos.favorito, favoritoDesactivado && { opacity: 0.4 }, pressed && estilos.presionado]}
      >
        <Ionicons name={favorito ? 'star' : 'star-outline'} size={20} color={favorito ? '#fbbf24' : '#94a3b8'} />
      </Pressable>
    )}
  </View>
);

// Etiqueta ámbar de texto dividido, la misma que usa la compu ("parte 1/2").
export const Insignia = ({ texto }) => (
  <View style={estilos.insignia}>
    <Text style={estilos.insigniaTexto}>{texto}</Text>
  </View>
);

// Anterior / Siguiente: siempre en el mismo lugar y con el mismo nombre, como en
// la compu.
// `division`: si lo que está en pantalla está dividido, qué hará el siguiente toque.
export const BarraPasar = ({ anterior, siguiente, centro, division, aviso }) => (
  <View style={estilos.pasar}>
    {!!aviso && <Text style={estilos.aviso} numberOfLines={2}>{aviso}</Text>}
    {!!division && (
      <View style={estilos.division} accessibilityLiveRegion="polite">
        <Insignia texto={`parte ${division.parte}/${division.total}`} />
        <Text style={estilos.divisionNota} numberOfLines={2}>{division.nota}</Text>
      </View>
    )}
    <View style={estilos.pasarFila}>
      <Pressable
        onPress={anterior.onPress}
        disabled={anterior.disabled}
        style={({ pressed }) => [estilos.boton, anterior.disabled && { opacity: 0.35 }, pressed && estilos.presionado]}
      >
        <Ionicons name="chevron-back" size={20} color="#e2e8f0" />
        <Text style={estilos.botonTexto}>{anterior.label}</Text>
      </Pressable>
      <Text style={estilos.centro} numberOfLines={2}>{centro}</Text>
      <Pressable
        onPress={siguiente.onPress}
        disabled={siguiente.disabled}
        style={({ pressed }) => [estilos.boton, estilos.botonPrincipal, siguiente.disabled && { opacity: 0.35 }, pressed && estilos.presionado]}
      >
        <Text style={estilos.botonTexto}>{siguiente.label}</Text>
        <Ionicons name="chevron-forward" size={20} color="#ffffff" />
      </Pressable>
    </View>
  </View>
);

const estilos = StyleSheet.create({
  presionado: { opacity: 0.75 },
  secciones: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(148,163,184,0.14)', backgroundColor: '#0d1117' },
  seccion: { flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2 },
  seccionTexto: { color: '#64748b', fontSize: 11, fontWeight: '700' },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  atras: {
    flexDirection: 'row', alignItems: 'center', gap: 2, maxWidth: 140,
    paddingVertical: 8, paddingLeft: 6, paddingRight: 12,
    borderRadius: 10, backgroundColor: 'rgba(148,163,184,0.14)',
  },
  atrasTexto: { color: '#e2e8f0', fontSize: 13, fontWeight: '700' },
  titulo: { flex: 1, color: '#f8fafc', fontSize: 17, fontWeight: '800' },
  favorito: { padding: 6 },
  pasar: { paddingTop: 10, gap: 6 },
  pasarFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  boton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    minHeight: 52, borderRadius: 14, backgroundColor: 'rgba(148,163,184,0.16)',
  },
  botonPrincipal: { backgroundColor: '#059669' },
  botonTexto: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  centro: { minWidth: 72, textAlign: 'center', color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  aviso: { color: '#fda4af', fontSize: 12, textAlign: 'center' },
  insignia: {
    alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.45)', backgroundColor: 'rgba(245,158,11,0.18)',
  },
  insigniaTexto: { color: '#fcd34d', fontSize: 12, fontWeight: '800' },
  division: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  divisionNota: { flexShrink: 1, color: '#fde68a', fontSize: 13, fontWeight: '700' },
});
