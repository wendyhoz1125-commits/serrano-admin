/* Inventario de la inmobiliaria (datos de ejemplo de las láminas).
   Los clientes y las visitas son de muestra hasta programar esos módulos. */
import { crearAlmacen } from "@/lib/almacen"
import { ofertas, type Oferta } from "@/lib/casos"
import { anotarFicha } from "@/lib/historial-fichas"
import type { Punto } from "@/lib/asistencia"
import type { CIUDADES } from "@/lib/sedes"
import type { Usuario } from "@/lib/usuarios"

export type Ciudad = (typeof CIUDADES)[number]

export const TIPOS_INMUEBLE = [
  "Casa",
  "Apartamento",
  "Apartaestudio",
  "Lote",
  "Local comercial",
  "Oficina",
  "Bodega",
  "Finca",
]

export const ZONAS: Record<Ciudad, string[]> = {
  Bucaramanga: ["Lagos del Cacique", "Cabecera", "Sotomayor"],
  Floridablanca: ["Ruitoque", "Cañaveral"],
  Girón: ["Centro", "El Poblado"],
  Piedecuesta: ["Centro", "Barro Blanco"],
}

export const DISPONIBILIDADES = [
  "Disponible",
  "Reservado",
  "Vendido",
  "Arrendado",
  "Retirado",
] as const
export type Disponibilidad = (typeof DISPONIBILIDADES)[number]

export const EN_EL_SITIO = ["Borrador", "Publicado", "Oculto"] as const
export type EnElSitio = (typeof EN_EL_SITIO)[number]

export const ETIQUETAS = ["En trámite", "Reservado"]
export const ESTADOS_FISICOS = [
  "Usado",
  "Nuevo",
  "Sobre planos",
  "En construcción",
]
export const CARACTERISTICAS = [
  "Piscina",
  "Gimnasio",
  "Salón social",
  "Zona BBQ",
  "Parque infantil",
  "Cancha deportiva",
  "Portería 24 h",
  "Balcón",
  "Estudio",
  "Aire acondicionado",
  "Cocina integral",
  "Cuarto útil",
  "Admite mascotas",
  "Amoblado",
  "Ascensor",
  "Alarma",
  "Turco o sauna",
  "Zona de lavandería",
  "Jardín interior",
]
export const VISTAS = [
  "Exterior",
  "Interior",
  "Panorámica",
  "A la montaña",
  "A la ciudad",
  "A zona verde",
]
export const GRAVAMENES = ["Libre de deuda", "Hipoteca", "Leasing"]
export const OCUPACIONES = [
  "Habitado por el propietario",
  "Desocupado",
  "Arrendado",
]
export const DOCUMENTOS = [
  "Certificado de tradición y libertad",
  "Última escritura pública",
  "Cédula del propietario",
  "Recibo de impuesto predial",
  "Recibo de administración",
]
export const PODER = "Poder del propietario"
export const PROPIETARIOS = ["Camila Rodríguez", "Julián Pardo", "Marta Gómez"]

export const MIN_FOTOS = 5
export const MAX_FOTOS = 20
export const TOTAL_PORTALES = 11

export type Foto = {
  id: string
  src: string
  /** Observación de la revisión automática. */
  revisar?: string
}

export type Inmueble = {
  /** Código visible, p. ej. «SR-0142». */
  id: string
  titulo: string
  tipo: string
  ciudad: Ciudad
  zona: string
  direccion: string
  /** Que exista el precio indica que se ofrece en ese negocio. */
  precioVenta?: number
  precioArriendo?: number
  administracion?: number
  areaTotal: number
  areaConstruida?: number
  areaPrivada?: number
  alcobas?: number
  banos?: number
  garajes?: number
  estrato: number
  estado: string
  anio?: number
  piso?: number
  caracteristicas: string[]
  /** Posición del pin en el mapa de ejemplo. */
  punto?: Punto
  latitud?: number
  longitud?: number
  descripcion: string
  descripcionEn?: string
  video?: string
  recorrido?: string
  disponibilidad: Disponibilidad
  sitio: EnElSitio
  etiqueta?: string
  /** Se pidió enviarlo a los portales. */
  aPortales: boolean
  /** En cuántos portales está hoy. */
  portales: number
  propietario: string
  /** Id de la persona que lleva la asesoría. */
  asesor: string
  fotos: Foto[]
  visitas: number
  /** Cuanto mayor, más reciente. */
  orden: number
  /** Nota que solo ve el equipo. */
  nota?: string
  interesados?: {
    nombre: string
    detalle: string
    accion: "oferta" | "agenda" | "chat"
  }[]
  visitasAgendadas?: number
  ofertaEnRevision?: boolean
  /** Quién envió la publicación de la que salió. */
  publicadoPor?: string
  comuna?: string
  conjunto?: string
  numero?: string
  vista?: string
  gravamen?: string
  entidad?: string
  deuda?: number
  ocupacion?: string
  /** Fecha de entrega, «AAAA-MM-DD». */
  entrega?: string
  /** Lo que paga hoy quien lo arrienda. */
  canonActual?: number
  /** Sitios cercanos, uno por línea. */
  cercanos?: string
  propietarioDocumento?: string
  propietarioTelefono?: string
  propietarioCorreo?: string
  /** Quien atiende, si no es el propietario. */
  contacto?: string
  /** Documentos que ya llegaron. */
  documentos?: string[]
  /** Lo que escribió el cliente al publicar. */
  observaciones?: string
}

const muestra = (n: number) => `/fotos/muestra-${n}.jpg`
const album = (codigo: string, orden: number[]): Foto[] =>
  orden.map((n, i) => ({ id: `${codigo}-${i + 1}`, src: muestra(n) }))

const fotosCacique = album("SR-0142", [1, 2, 4, 5, 3, 2, 1, 4])
fotosCacique[3].revisar = "Se ve oscura"

const iniciales: Inmueble[] = [
  {
    id: "SR-0142",
    titulo: "Casa Lagos del Cacique",
    tipo: "Casa",
    ciudad: "Bucaramanga",
    zona: "Lagos del Cacique",
    direccion: "Calle 48 #38-20",
    precioVenta: 980_000_000,
    administracion: 420_000,
    areaTotal: 320,
    areaConstruida: 280,
    areaPrivada: 262,
    alcobas: 4,
    banos: 4,
    garajes: 2,
    estrato: 6,
    estado: "Usado",
    anio: 2017,
    caracteristicas: [
      "Piscina",
      "Zona BBQ",
      "Salón social",
      "Portería 24 h",
      "Balcón",
      "Estudio",
    ],
    punto: { x: 52, y: 52 },
    latitud: 7.1012,
    longitud: -73.1096,
    descripcion:
      "Casa de dos niveles en conjunto cerrado, con sala de doble altura, estudio, cuatro alcobas y zona de BBQ con vista a la ciudad.",
    disponibilidad: "Reservado",
    etiqueta: "Reservado",
    sitio: "Publicado",
    aPortales: true,
    portales: 9,
    propietario: "Camila Rodríguez",
    asesor: "pr",
    fotos: fotosCacique,
    visitas: 214,
    orden: 142,
    interesados: [
      {
        nombre: "Sofía Ardila",
        detalle: "Oferta de $ 940.000.000",
        accion: "oferta",
      },
      {
        nombre: "Luis Prada",
        detalle: "Visita el viernes, 4:00 p. m.",
        accion: "agenda",
      },
      { nombre: "Ana Torres", detalle: "Preguntó por el chat", accion: "chat" },
    ],
    visitasAgendadas: 2,
    ofertaEnRevision: true,
    publicadoPor: "Camila Rodríguez",
  },
  {
    id: "SR-0138",
    titulo: "Apto Cabecera",
    tipo: "Apartamento",
    ciudad: "Bucaramanga",
    zona: "Cabecera",
    direccion: "Carrera 35 #52-18",
    precioVenta: 420_000_000,
    administracion: 310_000,
    areaTotal: 102,
    areaConstruida: 96,
    alcobas: 3,
    banos: 2,
    garajes: 1,
    estrato: 5,
    estado: "Usado",
    piso: 8,
    caracteristicas: ["Ascensor", "Portería 24 h", "Balcón", "Cocina integral"],
    punto: { x: 40, y: 44 },
    descripcion:
      "Apartamento iluminado de tres alcobas, con balcón y cocina integral, a pocos minutos de Cabecera.",
    disponibilidad: "Reservado",
    etiqueta: "Reservado",
    sitio: "Publicado",
    aPortales: true,
    portales: 9,
    propietario: "Julián Pardo",
    asesor: "dr",
    fotos: album("SR-0138", [2, 1, 3, 4, 5]),
    visitas: 168,
    orden: 138,
  },
  {
    id: "SR-0131",
    titulo: "Casa Terrazas de Ruitoque",
    tipo: "Casa",
    ciudad: "Floridablanca",
    zona: "Ruitoque",
    direccion: "Condominio Terrazas, casa 14",
    precioVenta: 1_250_000_000,
    administracion: 780_000,
    areaTotal: 510,
    areaConstruida: 420,
    alcobas: 5,
    banos: 5,
    garajes: 4,
    estrato: 6,
    estado: "Usado",
    anio: 2020,
    caracteristicas: ["Piscina", "Zona BBQ", "Portería 24 h", "Estudio"],
    punto: { x: 66, y: 60 },
    descripcion:
      "Casa campestre en condominio, con piscina privada, estudio y amplias zonas verdes.",
    disponibilidad: "Reservado",
    etiqueta: "Reservado",
    sitio: "Publicado",
    aPortales: true,
    portales: 11,
    propietario: "Marta Gómez",
    asesor: "dr",
    fotos: album("SR-0131", [4, 3, 1, 2, 5]),
    visitas: 302,
    orden: 131,
  },
  {
    id: "SR-0127",
    titulo: "Lote Piedecuesta",
    tipo: "Lote",
    ciudad: "Piedecuesta",
    zona: "Barro Blanco",
    direccion: "Vereda Barro Blanco, lote 7",
    precioVenta: 310_000_000,
    areaTotal: 600,
    estrato: 4,
    estado: "Nuevo",
    caracteristicas: [],
    punto: { x: 30, y: 70 },
    descripcion: "Lote plano con vía de acceso, listo para construir.",
    disponibilidad: "Disponible",
    etiqueta: "En trámite",
    sitio: "Publicado",
    aPortales: true,
    portales: 6,
    propietario: "Julián Pardo",
    asesor: "pr",
    fotos: album("SR-0127", [3, 5, 4, 1, 2]),
    visitas: 77,
    orden: 127,
  },
  {
    id: "SR-0119",
    titulo: "Oficina Sotomayor",
    tipo: "Oficina",
    ciudad: "Bucaramanga",
    zona: "Sotomayor",
    direccion: "Carrera 27 #51-30, oficina 502",
    precioArriendo: 2_800_000,
    areaTotal: 77,
    areaConstruida: 77,
    banos: 2,
    garajes: 1,
    estrato: 5,
    estado: "Usado",
    piso: 5,
    caracteristicas: ["Ascensor", "Portería 24 h", "Aire acondicionado"],
    punto: { x: 58, y: 38 },
    descripcion: "Oficina con recepción, dos baños y garaje propio.",
    disponibilidad: "Arrendado",
    sitio: "Oculto",
    aPortales: false,
    portales: 0,
    propietario: "Marta Gómez",
    asesor: "pr",
    fotos: album("SR-0119", [5, 2, 3, 1, 4]),
    visitas: 54,
    orden: 119,
  },
  {
    id: "SR-0114",
    titulo: "Casa pie de cuesta",
    tipo: "Casa",
    ciudad: "Piedecuesta",
    zona: "Centro",
    direccion: "Calle 9 #7-41",
    precioVenta: 760_000_000,
    areaTotal: 240,
    areaConstruida: 210,
    alcobas: 4,
    banos: 3,
    garajes: 2,
    estrato: 4,
    estado: "Usado",
    anio: 2012,
    caracteristicas: ["Balcón", "Estudio"],
    punto: { x: 46, y: 62 },
    descripcion: "Casa de cuatro alcobas con estudio y balcón en el centro.",
    disponibilidad: "Vendido",
    sitio: "Oculto",
    aPortales: false,
    portales: 0,
    propietario: "Camila Rodríguez",
    asesor: "dr",
    fotos: album("SR-0114", [4, 1, 5, 2, 3]),
    visitas: 121,
    orden: 114,
  },
]

/* Datos de ejemplo de lo que llega desde el portal de clientes. */
const delCliente = (i: Inmueble, n: number): Inmueble => ({
  gravamen: "Libre de deuda",
  ocupacion: i.disponibilidad === "Arrendado" ? "Arrendado" : "Desocupado",
  propietarioDocumento: `CC 00.000.00${n}`,
  propietarioTelefono: `300 000 000${n}`,
  propietarioCorreo: `propietario${n}@ejemplo.com`,
  documentos: DOCUMENTOS.slice(0, n % 2 ? 3 : 5),
  cercanos:
    "Parque a 3 minutos\nCentro comercial a 5 minutos\nTransporte público a 4 minutos",
  ...i,
})

export const inmuebles = crearAlmacen<Inmueble[]>(
  "serrano-admin:inmuebles",
  iniciales.map(delCliente)
)

/**
 * La publicación no se escoge a mano: sale del proceso. Las ofertas mueven la
 * disponibilidad y la etiqueta; los requisitos deciden si se ve en el sitio.
 */
export function segunProceso(i: Inmueble, todas: Oferta[]): Inmueble {
  const suyas = todas.filter((o) => o.inmueble === i.titulo)
  const enCurso = suyas.filter((o) => !o.cierre)
  const apartado = enCurso.some((o) => o.etapa >= 2)

  let disponibilidad = i.disponibilidad
  if (suyas.some((o) => o.cierre === "Entregada")) disponibilidad = "Vendido"
  else if (apartado && !noSeVe(disponibilidad)) disponibilidad = "Reservado"

  const completo = requisitos(i).every((r) => r.listo)
  const sitio: EnElSitio =
    !noSeVe(disponibilidad) && completo
      ? "Publicado"
      : i.sitio === "Borrador"
        ? "Borrador"
        : "Oculto"
  const publicado = estaPublicado(sitio)

  return {
    ...i,
    disponibilidad,
    sitio,
    etiqueta:
      disponibilidad === "Reservado"
        ? "Reservado"
        : enCurso.length && !noSeVe(disponibilidad)
          ? "En trámite"
          : undefined,
    aPortales: publicado,
    portales: publicado ? i.portales : 0,
  }
}

/** `false` si el navegador no tuvo espacio para guardarlo. */
export function guardarInmueble(sinRevisar: Inmueble, motivo?: string) {
  const i = segunProceso(sinRevisar, ofertas.leer())
  const lista = inmuebles.leer()
  const antes = lista.find((x) => x.id === i.id)
  const guardado = inmuebles.guardar(
    antes ? lista.map((x) => (x.id === i.id ? i : x)) : [...lista, i]
  )
  if (guardado) anotarFicha(antes, i, motivo)
  return guardado
}

export function siguienteCodigo(lista: Inmueble[]) {
  const mayor = Math.max(0, ...lista.map((i) => Number(i.id.slice(3)) || 0))
  return `SR-${String(mayor + 1).padStart(4, "0")}`
}

export const pesos = (n: number) => `$ ${n.toLocaleString("es-CO")}`

export const negocios = (i: Pick<Inmueble, "precioVenta" | "precioArriendo">) =>
  [
    i.precioVenta !== undefined && "Venta",
    i.precioArriendo !== undefined && "Arriendo",
  ].filter((x): x is string => !!x)

/** «Venta», «Arriendo» o «Venta y arriendo». */
export const negocioDe = (i: Inmueble) => {
  const [a, b] = negocios(i)
  return b ? "Venta y arriendo" : a
}

/** El precio que se muestra en las listas: el de venta, o el canon si solo se arrienda. */
export const precioDe = (i: Inmueble) =>
  i.precioVenta !== undefined
    ? pesos(i.precioVenta)
    : `${pesos(i.precioArriendo ?? 0)} / mes`

/** Resumen corto: «4 hab | 4 baños | 280 m²». */
export function medidas(i: Inmueble) {
  const contar = (n: number, uno: string, varios: string) =>
    `${n} ${n === 1 ? uno : varios}`
  const area = `${i.areaConstruida ?? i.areaTotal} m²`
  return [
    i.alcobas ? `${i.alcobas} hab` : area,
    i.banos ? contar(i.banos, "baño", "baños") : "",
    !i.alcobas && i.garajes ? contar(i.garajes, "garaje", "garajes") : "",
    i.alcobas ? area : "",
  ].filter(Boolean)
}

export const insigniaDisponibilidad: Record<
  Disponibilidad,
  "success" | "info" | "brand"
> = {
  Disponible: "success",
  Reservado: "info",
  Vendido: "brand",
  Arrendado: "brand",
  Retirado: "brand",
}

export const insigniaSitio: Record<
  EnElSitio,
  "success" | "info" | "secondary"
> = {
  Borrador: "secondary",
  Publicado: "success",
  Oculto: "secondary",
}

/** Con esta disponibilidad el inmueble no se muestra en el sitio ni en portales. */
export const noSeVe = (d: Disponibilidad) =>
  d === "Vendido" || d === "Arrendado" || d === "Retirado"

export const estaPublicado = (s: EnElSitio) => s === "Publicado"

/** Vendido solo si está en venta; Arrendado solo si está en arriendo. */
export const disponibilidadesDe = (
  i: Pick<Inmueble, "precioVenta" | "precioArriendo">
) =>
  DISPONIBILIDADES.filter(
    (d) =>
      (d !== "Vendido" || i.precioVenta !== undefined) &&
      (d !== "Arrendado" || i.precioArriendo !== undefined)
  )

/** Lo que debe cumplir para verse en el sitio. */
export function requisitos(i: Inmueble) {
  const faltan = Math.max(0, MIN_FOTOS - i.fotos.length)
  return [
    {
      nombre: "Datos del inmueble",
      listo: !!(i.titulo && i.direccion && i.areaTotal),
    },
    { nombre: "Precio", listo: !!(i.precioVenta || i.precioArriendo) },
    {
      nombre: "Ubicación en el mapa",
      listo: !!i.punto || (i.latitud !== undefined && i.longitud !== undefined),
    },
    {
      nombre: `Al menos ${MIN_FOTOS} fotos`,
      listo: faltan === 0,
      detalle: faltan
        ? `${faltan === 1 ? "Falta" : "Faltan"} ${faltan}`
        : undefined,
    },
  ]
}

/** Quién puede llevar la asesoría de un inmueble: primero los asesores. */
export const asesoresDe = (lista: Usuario[]) =>
  lista
    .filter(
      (u) =>
        u.estado === "Activo" &&
        (u.tipos.includes("Asesor") || u.tipos.includes("Director"))
    )
    .sort(
      (a, b) =>
        Number(b.tipos.includes("Asesor")) - Number(a.tipos.includes("Asesor"))
    )

/** Qué puede hacer la persona con sesión sobre el inventario. */
export function permisosInmuebles(
  yo: Usuario | null,
  puede: (permiso: string) => boolean
) {
  const propio = (i: Inmueble) => !!yo && i.asesor === yo.id
  const ver = (i: Inmueble) =>
    puede("ver-cualquier-inmueble") ||
    (puede("ver-solo-sus-inmuebles") && propio(i))
  const modificar = (i: Inmueble) =>
    ver(i) &&
    (puede("modificar-cualquier-inmueble") ||
      (puede("modificar-solo-sus-inmuebles") && propio(i)))
  return {
    seccion: puede("ver-cualquier-inmueble") || puede("ver-solo-sus-inmuebles"),
    ver,
    modificar,
    crear: puede("crear-inmuebles-y-proyectos"),
    publicar: puede("publicar-en-el-sitio-y-en-portales"),
    asignar: puede("asignar-un-inmueble-a-otro-usuario"),
  }
}
