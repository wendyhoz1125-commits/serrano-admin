/* Proyectos de ejemplo, los mismos del sitio web. Sin servidor: viven en el navegador. */
import { crearAlmacen } from "@/lib/almacen"
import type { Punto } from "@/lib/asistencia"
import { anotarFicha } from "@/lib/historial-fichas"
import { permisosInmuebles, type Foto } from "@/lib/inmuebles"
import { comisionMinima } from "@/lib/configuracion"
import type { Usuario } from "@/lib/usuarios"

export const ETAPAS_PROYECTO = [
  "Sobre planos",
  "En construcción",
  "Entrega inmediata",
] as const

/** Dónde está una tipología y cuánto cuesta allí. Torre 0 = todas. */
export type Grupo = {
  torre: number
  desde: number
  hasta: number
  /** Apartamentos de cada piso: «01, 02». */
  aptos: string
  precio: number
}

export type Tipologia = {
  nombre: string
  /** Área privada. */
  area: number
  areaConstruida: number
  alcobas: number
  banos: number
  parqueaderos: number
  balcon: string
  deposito: "Sí" | "No"
  servicio: "Sí" | "No"
  administracion: number
  plano: string
  grupos: Grupo[]
  /** El más bajo de sus grupos. */
  precio: number
  unidades: number
  disponibles: number
}

export type Persona = {
  nombre: string
  apellido: string
  correo: string
  telefono: string
}

export const listaAptos = (s: string) =>
  s
    .split(/[\s,;]+/)
    .map((x) => x.replace(/\D/g, ""))
    .filter(Boolean)
    .map((x) => x.padStart(2, "0"))

/** Cuántos inmuebles salen de un grupo de pisos. */
export const cuentaGrupo = (g: Grupo, torres: number) =>
  Math.max(0, g.hasta - g.desde + 1) *
  listaAptos(g.aptos).length *
  (g.torre === 0 ? torres : 1)

export type Proyecto = {
  id: string
  nombre: string
  constructora: string
  ciudad: string
  direccion: string
  etapa: (typeof ETAPAS_PROYECTO)[number]
  entrega: string
  torres: number
  pisos: number
  comuna?: string
  barrio: string
  estrato: number
  descripcion: string
  zonas: string[]
  separacion: number
  cuotaInicial: string
  cuotasObra: string
  fiduciaria: string
  credito: boolean
  leasing: boolean
  subsidios: boolean
  ahorro: boolean
  contacto: Persona
  /** El contrato es con exclusividad. */
  exclusiva?: boolean
  observaciones?: string
  documentos: string[]
  /** La del contrato: no cambia aunque cambie la configuración. */
  comision?: number
  fotos?: Foto[]
  tipologias: Tipologia[]
  foto?: Foto
  punto: Punto
  asesor: string
  visitas: number
  orden: number
  /** Lo creó el equipo: no se publica hasta que firme la constructora. */
  porFirmar?: boolean
}

export const AMENIDADES = [
  "Piscina",
  "Gimnasio",
  "Salón social",
  "Zona BBQ",
  "Parque infantil",
  "Coworking",
  "Sala de juegos",
  "Portería 24 h",
  "Parqueadero de visitantes",
  "Zona de mascotas",
  "Terraza común",
  "Ascensores",
]

/* Los de los proyectos de ejemplo; los que se piden salen de Configuración. */
const DOCUMENTOS = [
  "Certificado de existencia y representación",
  "RUT",
  "Cédula del representante legal",
]

const PISOS = 12
const millon = (n: number) => Math.round(n / 1_000_000) * 1_000_000

const tipologias = (
  desde: number,
  vendidas: number,
  torres: number
): Tipologia[] =>
  (
    [
      ["Tipo A", 62, 2, 2, 1, "01, 02", 11],
      ["Tipo B", 84, 3, 2, 1.14, "03, 04", 11],
      ["Tipo C", 108, 3, 3, 1.38, "05", 8],
    ] as const
  ).map(([nombre, area, alcobas, banos, factor, aptos, hasta]) => {
    const precio = millon(desde * factor)
    const grupos = [{ torre: 0, desde: 2, hasta, aptos, precio }]
    const unidades = cuentaGrupo(grupos[0], torres)
    return {
      nombre,
      area,
      areaConstruida: area + 8,
      alcobas,
      banos,
      parqueaderos: area > 100 ? 2 : 1,
      balcon: "Balcón",
      deposito: area > 70 ? "Sí" : "No",
      servicio: area > 100 ? "Sí" : "No",
      administracion: area * 4_500,
      plano: "",
      grupos,
      precio,
      unidades,
      disponibles: Math.max(0, unidades - vendidas),
    }
  })

type Datos = Pick<
  Proyecto,
  | "nombre"
  | "constructora"
  | "ciudad"
  | "barrio"
  | "direccion"
  | "etapa"
  | "entrega"
  | "torres"
  | "descripcion"
  | "punto"
  | "asesor"
  | "visitas"
> & { desde: number; vendidas: number }

const proyecto = (
  n: number,
  { desde, vendidas, ...datos }: Datos
): Proyecto => {
  const id = `PR-0${n}`
  const fotos = [0, 1, 2].map((k) => ({
    id: `${id}-${k + 1}`,
    src:
      n + k === 1
        ? "/fotos/hero-torres.jpg"
        : `/fotos/muestra-${((n + k - 2) % 5) + 1}.jpg`,
  }))
  return {
    ...datos,
    id,
    pisos: PISOS,
    estrato: 4,
    zonas: AMENIDADES.slice(0, 9),
    separacion: 5_000_000,
    cuotaInicial: "30 % del valor",
    cuotasObra: "24 cuotas mensuales",
    fiduciaria: "Fiduciaria Santander",
    credito: true,
    leasing: true,
    subsidios: true,
    ahorro: false,
    contacto: {
      nombre: "Sala de ventas",
      apellido: datos.constructora.replace("Constructora ", ""),
      correo: "",
      telefono: "300 000 0000",
    },
    documentos: DOCUMENTOS,
    foto: fotos[0],
    fotos,
    tipologias: tipologias(desde, vendidas, datos.torres),
    orden: 7 - n,
  }
}

export const proyectos = crearAlmacen<Proyecto[]>("serrano-admin:proyectos-3", [
  proyecto(1, {
    nombre: "Reserva de Piedecuesta",
    constructora: "Constructora Prisma",
    ciudad: "Piedecuesta",
    barrio: "Centro",
    direccion: "Carrera 8 con Calle 12",
    etapa: "Sobre planos",
    entrega: "Entrega dic. 2027",
    torres: 2,
    descripcion:
      "Proyecto de dos torres a pocos minutos del casco urbano y de las principales vías. Apartamentos con balcón y zonas comunes para el día a día de la familia.",
    punto: { x: 28, y: 50 },
    asesor: "dr",
    visitas: 214,
    desde: 345_000_000,
    vendidas: 8,
  }),
  proyecto(2, {
    nombre: "Altavista Sky",
    constructora: "Constructora Altura",
    ciudad: "Bucaramanga",
    barrio: "Cabecera",
    direccion: "Calle 45 con Carrera 33",
    etapa: "En construcción",
    entrega: "Entrega jun. 2027",
    torres: 1,
    descripcion:
      "Torre residencial con vista panorámica y zonas comunes en terraza. La obra avanza según el cronograma.",
    punto: { x: 66, y: 28 },
    asesor: "pr",
    visitas: 301,
    desde: 410_000_000,
    vendidas: 9,
  }),
  proyecto(3, {
    nombre: "Parque Cañaveral",
    constructora: "Constructora Roble",
    ciudad: "Floridablanca",
    barrio: "Cañaveral",
    direccion: "Carrera 25 con Calle 10",
    etapa: "Entrega inmediata",
    entrega: "Listo para habitar",
    torres: 3,
    descripcion:
      "Conjunto terminado, con apartamentos listos para habitar y zonas comunes completas.",
    punto: { x: 42, y: 36 },
    asesor: "dr",
    visitas: 178,
    desde: 520_000_000,
    vendidas: 9,
  }),
  proyecto(4, {
    nombre: "Mirador del Sol",
    constructora: "Constructora Prisma",
    ciudad: "Girón",
    barrio: "El Poblado",
    direccion: "Calle 30 con Carrera 15",
    etapa: "Sobre planos",
    entrega: "Entrega mar. 2028",
    torres: 2,
    descripcion:
      "Apartamentos compactos, ideales para primera vivienda, con zonas comunes y buena conexión vial.",
    punto: { x: 78, y: 46 },
    asesor: "pr",
    visitas: 96,
    desde: 265_000_000,
    vendidas: 4,
  }),
  proyecto(5, {
    nombre: "Vista Real",
    constructora: "Constructora Altura",
    ciudad: "Bucaramanga",
    barrio: "Sotomayor",
    direccion: "Carrera 27 con Calle 52",
    etapa: "En construcción",
    entrega: "Entrega nov. 2026",
    torres: 1,
    descripcion:
      "Torre cerca de la entrega, con excelente ubicación y apartamentos de dos y tres alcobas.",
    punto: { x: 24, y: 70 },
    asesor: "dr",
    visitas: 143,
    desde: 380_000_000,
    vendidas: 9,
  }),
  proyecto(6, {
    nombre: "Alameda 29",
    constructora: "Constructora Roble",
    ciudad: "Bucaramanga",
    barrio: "Sotomayor",
    direccion: "Carrera 29 con Calle 48",
    etapa: "Entrega inmediata",
    entrega: "Listo para habitar",
    torres: 1,
    descripcion: "Edificio terminado en el centro, listo para habitar.",
    punto: { x: 56, y: 68 },
    asesor: "pr",
    visitas: 87,
    desde: 295_000_000,
    vendidas: 9,
  }),
])

export const desdePrecio = (p: Proyecto) =>
  Math.min(...p.tipologias.map((t) => t.precio))

const rango = (n: number[]) => {
  const [a, b] = [Math.min(...n), Math.max(...n)]
  return a === b ? `${a}` : `${a} a ${b}`
}

/** Año de «Entrega dic. 2027»; los que ya están listos no tienen. */
export const anioEntrega = (p: Proyecto) => p.entrega.match(/\d{4}/)?.[0] ?? ""

export const medidasProyecto = (p: Proyecto) => [
  `${rango(p.tipologias.map((t) => t.area))} m²`,
  `${rango(p.tipologias.map((t) => t.alcobas))} hab.`,
]

export const unidades = (p: Proyecto) => ({
  total: p.tipologias.reduce((s, t) => s + t.unidades, 0),
  libres: p.tipologias.reduce((s, t) => s + t.disponibles, 0),
})

/** La etapa va siempre en verde, como en el sitio. */
export const insigniaEtapa = {
  "Sobre planos": "success",
  "En construcción": "success",
  "Entrega inmediata": "success",
} as const

export function guardarProyecto(nuevo: Proyecto, motivo?: string) {
  const lista = proyectos.leer()
  const antes = lista.find((x) => x.id === nuevo.id)
  const p = {
    ...nuevo,
    comision: antes
      ? antes.comision
      : comisionMinima("constructora", { ...nuevo, zona: nuevo.barrio }),
  }
  const guardado = proyectos.guardar(
    antes ? lista.map((x) => (x.id === p.id ? p : x)) : [...lista, p]
  )
  if (guardado) anotarFicha(antes, p, motivo)
  return guardado
}

/** Mismos permisos que los inmuebles: el catálogo los trata juntos. */
export function permisosProyectos(
  yo: Usuario | null,
  puede: (permiso: string) => boolean
) {
  const { seccion, crear, asignar } = permisosInmuebles(yo, puede)
  return {
    seccion,
    crear,
    asignar,
    modificar: (p: Proyecto) =>
      puede("modificar-cualquier-inmueble") ||
      (puede("modificar-solo-sus-inmuebles") && !!yo && p.asesor === yo.id),
  }
}
