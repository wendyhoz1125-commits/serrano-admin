/* Publicaciones, ofertas, solicitudes y visitas: datos de ejemplo guardados en este navegador.
   Los reemplaza la API cuando exista el servidor. */
import { crearAlmacen } from "@/lib/almacen"
import { DOCUMENTOS, type Foto } from "@/lib/inmuebles"
import { DOCS_CONSTRUCTORA, DOCS_PROYECTO } from "@/lib/proyectos"

/** `asesor` es el id de la persona que lleva el caso. */
export type Caso = { id: string; asesor: string }

/* ---------- Publicaciones ---------- */

export type EstadoPublicacion =
  | "En revisión"
  | "Cambios solicitados"
  | "Firma de contrato"
  | "Agenda fotos"
  | "Publicada"
  | "Rechazada"

export type Publicacion = Caso & {
  titulo: string
  tipo: string
  ciudad: string
  precio: number
  cliente: string
  cuando: string
  horas: number
  foto: number
  estado: EstadoPublicacion
  /** Lo que se le escribió al propietario. */
  mensaje?: string
  /** Solo la ve el equipo. */
  nota?: string
  /** Contrato firmado; `datos` es el PDF guardado en el navegador. */
  firma?: { nombre: string; fecha: string; datos?: string }
  /** Cita de fotografía profesional y lo que se tomó en ella. */
  sesion?: { fecha: string; hora: string; fotografo: string; fotos?: Foto[] }
  historial?: Evento[]
  /** Código del inmueble creado al pasarla al inventario. */
  inmueble?: string
  /** Revisión de cada documento; sin entrada, está por revisar. */
  documentos?: Record<string, RevisionDocumento>
  /** Texto propio de esta publicación; sin él se usa el general. */
  contrato?: string
}

const pub = (
  id: string,
  asesor: string,
  titulo: string,
  tipo: string,
  ciudad: string,
  precio: number,
  cliente: string,
  cuando: string,
  horas: number,
  foto: number,
  estado: EstadoPublicacion = "En revisión"
): Publicacion => ({
  id,
  asesor,
  titulo,
  tipo,
  ciudad,
  precio,
  cliente,
  cuando,
  horas,
  foto,
  estado,
})

const enDosDias = () =>
  new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("sv-SE")

const ejemploFotos: Publicacion = {
  ...pub(
    "PB-12",
    "dr",
    "Apartamento Altos de Cañaveral",
    "Apartamento",
    "Floridablanca",
    390_000_000,
    "Julián Pardo",
    "hace 5 días",
    120,
    2,
    "Agenda fotos"
  ),
  sesion: { fecha: enDosDias(), hora: "10:00", fotografo: "ic" },
}

export const publicaciones = crearAlmacen<Publicacion[]>(
  "serrano-admin:publicaciones",
  [
    pub(
      "PB-01",
      "pr",
      "Casa Lagos del Cacique",
      "Casa",
      "Bucaramanga",
      980_000_000,
      "Camila Rodríguez",
      "hace 2 días",
      48,
      1
    ),
    pub(
      "PB-02",
      "dr",
      "Apto Cabecera",
      "Apartamento",
      "Bucaramanga",
      420_000_000,
      "Julián Pardo",
      "hace 1 día",
      24,
      2
    ),
    pub(
      "PB-03",
      "pr",
      "Lote Piedecuesta",
      "Lote",
      "Piedecuesta",
      310_000_000,
      "Marta Gómez",
      "hace 5 horas",
      5,
      3
    ),
    pub(
      "PB-04",
      "dr",
      "Apartaestudio Sotomayor",
      "Apartamento",
      "Bucaramanga",
      185_000_000,
      "Ana Torres",
      "hace 4 horas",
      4,
      5
    ),
    pub(
      "PB-05",
      "pr",
      "Local Cañaveral",
      "Local comercial",
      "Floridablanca",
      360_000_000,
      "Luis Prada",
      "hace 3 horas",
      3,
      2
    ),
    pub(
      "PB-06",
      "dr",
      "Bodega Girón",
      "Bodega",
      "Girón",
      540_000_000,
      "Sofía Ardila",
      "hace 1 hora",
      1,
      3
    ),
    pub(
      "PB-07",
      "dr",
      "Finca Mesa de los Santos",
      "Finca",
      "Piedecuesta",
      690_000_000,
      "Elena Cruz",
      "hace 2 días",
      30,
      4
    ),
    pub(
      "PB-08",
      "dr",
      "Reserva de Piedecuesta",
      "Proyecto",
      "Piedecuesta",
      385_000_000,
      "Constructora Altos",
      "hace 3 días",
      72,
      5,
      "Cambios solicitados"
    ),
    pub(
      "PB-09",
      "pr",
      "Oficina Sotomayor",
      "Oficina",
      "Bucaramanga",
      260_000_000,
      "Marta Gómez",
      "hace 6 días",
      144,
      1,
      "Cambios solicitados"
    ),
    pub(
      "PB-10",
      "dr",
      "Casa pie de cuesta",
      "Casa",
      "Piedecuesta",
      760_000_000,
      "Andrés Vargas",
      "hace 4 días",
      96,
      4,
      "Firma de contrato"
    ),
    pub(
      "PB-11",
      "dr",
      "Casa Terrazas de Ruitoque",
      "Casa",
      "Floridablanca",
      1_250_000_000,
      "Camila Rodríguez",
      "hace 18 días",
      432,
      4,
      "Publicada"
    ),
    ejemploFotos,
  ]
)

/** `fecha` en ISO; `quien` es el nombre de quien hizo el cambio. */
export type Evento = {
  fecha: string
  quien: string
  texto: string
  campo?: string
  antes?: string
  despues?: string
  motivo?: string
  /** Movimiento de muestra, no hecho por nadie. */
  ejemplo?: boolean
}

export type RevisionDocumento = { aprobado: boolean; motivo?: string }

export const documentosDe = (p: Publicacion): string[] =>
  p.tipo === "Proyecto"
    ? [...DOCS_PROYECTO, ...DOCS_CONSTRUCTORA].map(([nombre]) => nombre)
    : DOCUMENTOS

/* ---------- Ofertas ---------- */

export const ETAPAS_OFERTA = [
  "Oferta enviada",
  "Revisión",
  "Apartar (1 %)",
  "Promesa de compra (10 %)",
  "Entrega de escrituras",
] as const

export type DocumentoOferta = "promesa" | "promesaFirmada" | "escritura"

export type TipoRespuesta =
  | "vendedor-acepta"
  | "vendedor-rechaza"
  | "comprador-acepta"
  | "comprador-retira"
  | "apartado"
  | "comprador-firma"
  | "vendedor-firma"
  | "saldo"
  | "comprador-otra-fecha"
  | "vendedor-otra-fecha"

export type Oferta = Caso & {
  /** Firmas de la promesa que el asesor ya verificó. */
  firmas?: { comprador?: boolean; vendedor?: boolean }
  /** Lo que respondió una parte y el asesor aún no le pasa a la otra. */
  respuesta?: { tipo: TipoRespuesta; mensaje?: string; correccion?: string }
  documentos?: Partial<
    Record<
      DocumentoOferta,
      /* `datos`: PDF adjunto. `texto`: escrito en la plataforma. */
      { nombre: string; fecha: string; datos?: string; texto?: string }
    >
  >
  inmueble: string
  ciudad: string
  precio: number
  comprador: string
  vendedor: string
  valor: number
  /** Posición en ETAPAS_OFERTA. */
  etapa: number
  cierre?: "Rechazada" | "Retirada" | "Vencida" | "Entregada"
  /* Lo que envió el comprador desde la plataforma de clientes. */
  pago?: "contado" | "credito" | "mixto"
  financia?: number
  escrituras?: string
  mensaje?: string
  /* Le llega al comprador solo cuando el asesor la revisa. */
  contra?: {
    valor: number
    escrituras: string
    mensaje?: string
    revisada?: boolean
    /** Lo que el asesor pidió corregir antes de enviarla. */
    correccion?: string
  }
  /** Lo que el asesor le pidió corregir al comprador. */
  correccion?: string
  /* Pasos que coordina el asesor. */
  promesaEnviada?: boolean
  cita?: { notaria: string; fecha: string; hora: string }
  saldoPagado?: boolean
  historial?: Evento[]
}

const oferta = (
  n: number,
  asesor: string,
  inmueble: string,
  ciudad: string,
  precio: number,
  comprador: string,
  vendedor: string,
  valor: number,
  etapa: number
): Oferta => ({
  id: `OF-${String(n).padStart(2, "0")}`,
  asesor,
  inmueble,
  ciudad,
  precio: precio * 1e6,
  comprador,
  vendedor,
  valor: valor * 1e6,
  etapa,
})

export const ofertas = crearAlmacen<Oferta[]>("serrano-admin:ofertas", [
  oferta(
    1,
    "dr",
    "Casa Terrazas de Ruitoque",
    "Floridablanca",
    1250,
    "Sofía Ardila",
    "Camila Rodríguez",
    1180,
    2
  ),
  oferta(
    2,
    "pr",
    "Reserva de Piedecuesta · Apto 801",
    "Piedecuesta",
    390,
    "Luis Prada",
    "Constructora Altos",
    385,
    3
  ),
  oferta(
    3,
    "dr",
    "Apto Cabecera",
    "Bucaramanga",
    420,
    "Ana Torres",
    "Julián Pardo",
    410,
    1
  ),
  oferta(
    4,
    "pr",
    "Casa Lagos del Cacique",
    "Bucaramanga",
    980,
    "Mateo Ríos",
    "Camila Rodríguez",
    980,
    4
  ),
  oferta(
    5,
    "dr",
    "Lote Piedecuesta",
    "Piedecuesta",
    310,
    "Elena Cruz",
    "Marta Gómez",
    295,
    0
  ),
  oferta(
    6,
    "dr",
    "Local Cañaveral",
    "Floridablanca",
    360,
    "Iván Rojas",
    "Luis Prada",
    340,
    0
  ),
  oferta(
    7,
    "pr",
    "Apartaestudio Sotomayor",
    "Bucaramanga",
    185,
    "Nora Díaz",
    "Ana Torres",
    180,
    0
  ),
  oferta(
    8,
    "pr",
    "Oficina Sotomayor",
    "Bucaramanga",
    260,
    "Pedro Gil",
    "Marta Gómez",
    250,
    1
  ),
  oferta(
    9,
    "dr",
    "Bodega Girón",
    "Girón",
    540,
    "Comercial Andes",
    "Sofía Ardila",
    525,
    2
  ),
  oferta(
    10,
    "pr",
    "Finca Mesa de los Santos",
    "Piedecuesta",
    690,
    "Rosa León",
    "Elena Cruz",
    660,
    2
  ),
  oferta(
    11,
    "pr",
    "Casa pie de cuesta",
    "Piedecuesta",
    760,
    "Jorge Ruiz",
    "Andrés Vargas",
    745,
    3
  ),
  oferta(
    12,
    "dr",
    "Apto Ruitoque Alto",
    "Floridablanca",
    480,
    "Lucía Mora",
    "Julián Pardo",
    470,
    4
  ),
  {
    ...oferta(
      13,
      "dr",
      "Apto Cabecera",
      "Bucaramanga",
      420,
      "Carlos Peña",
      "Julián Pardo",
      400,
      0
    ),
    pago: "contado",
    escrituras: "En 30 días",
    mensaje: "Puedo pagar de contado y firmar pronto.",
  },
  {
    ...oferta(
      14,
      "dr",
      "Apto Cabecera",
      "Bucaramanga",
      420,
      "Laura Vega",
      "Julián Pardo",
      415,
      0
    ),
    pago: "credito",
    escrituras: "En 90 días",
  },
  {
    ...oferta(
      15,
      "dr",
      "Casa Terrazas de Ruitoque",
      "Floridablanca",
      1250,
      "Andrés Martínez",
      "Camila Rodríguez",
      1120,
      1
    ),
    cierre: "Rechazada",
  },
  {
    ...oferta(
      16,
      "dr",
      "Lote Piedecuesta",
      "Piedecuesta",
      310,
      "Felipe Duarte",
      "Marta Gómez",
      300,
      1
    ),
    pago: "mixto",
  },
  {
    ...oferta(
      17,
      "dr",
      "Casa Terrazas de Ruitoque",
      "Floridablanca",
      1250,
      "Sofía Herrera",
      "Camila Rodríguez",
      1180,
      0
    ),
    mensaje: "Me interesa mucho. ¿Podemos cerrar este mes?",
  },
  {
    ...oferta(
      18,
      "dr",
      "Casa Terrazas de Ruitoque",
      "Floridablanca",
      1250,
      "Ricardo Silva",
      "Camila Rodríguez",
      1150,
      1
    ),
    contra: {
      valor: 1210e6,
      escrituras: "En 60 días",
      mensaje: "Puedo bajar hasta este valor.",
    },
  },
  {
    ...oferta(
      19,
      "dr",
      "Casa Terrazas de Ruitoque",
      "Floridablanca",
      1250,
      "Paula Contreras",
      "Camila Rodríguez",
      1200,
      2
    ),
    respuesta: { tipo: "apartado" },
  },
  {
    ...oferta(
      20,
      "dr",
      "Casa Terrazas de Ruitoque",
      "Floridablanca",
      1250,
      "Diego Ramírez",
      "Camila Rodríguez",
      1220,
      3
    ),
    pago: "mixto",
  },
  {
    ...oferta(
      21,
      "dr",
      "Casa Terrazas de Ruitoque",
      "Floridablanca",
      1250,
      "Natalia Ortiz",
      "Camila Rodríguez",
      1240,
      4
    ),
    pago: "contado",
    promesaEnviada: true,
    documentos: {
      promesaFirmada: {
        nombre: "promesa-firmada-ejemplo.pdf",
        fecha: "1/12/2026",
        datos:
          "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCA1OTUgODQyXS9Db250ZW50cyA0IDAgUi9SZXNvdXJjZXM8PC9Gb250PDwvRiA1IDAgUj4+Pj4+PgplbmRvYmoKNCAwIG9iago8PC9MZW5ndGggODM+PnN0cmVhbQpCVCAvRiAxNiBUZiA2MCA3NzAgVGQgKFByb21lc2EgZGUgY29tcHJhdmVudGEgZmlybWFkYSAtIGRvY3VtZW50byBkZSBlamVtcGxvKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwvVHlwZS9Gb250L1N1YnR5cGUvVHlwZTEvQmFzZUZvbnQvSGVsdmV0aWNhPj4KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU0IDAwMDAwIG4gCjAwMDAwMDAxMDUgMDAwMDAgbiAKMDAwMDAwMDIxNiAwMDAwMCBuIAowMDAwMDAwMzQ2IDAwMDAwIG4gCnRyYWlsZXIKPDwvU2l6ZSA2L1Jvb3QgMSAwIFI+PgpzdGFydHhyZWYKNDA5CiUlRU9G",
      },
    },
  },
])

/* ---------- Créditos y seguros ---------- */

/* Las mismas etapas que ve el cliente en su plataforma. */
export const ETAPAS_SOLICITUD = {
  seguro: ["Enviada", "Cotizando", "Opciones", "Contratada"],
  credito: ["Enviada", "Revisión", "Respuesta", "Documentos"],
}

export type Solicitud = Caso & {
  clase: "seguro" | "credito"
  cliente: string
  /** Hogar, Vida… o el banco del crédito. */
  producto: string
  inmueble: string
  valor: number
  cuando: string
  /** Posición en ETAPAS_SOLICITUD. */
  etapa: number
  cierre?: { estado: "Cerrada" | "Rechazada"; motivo: string }
  /** Lo que se le pidió al cliente; `respondida` cuando ya lo envió. */
  falta?: { texto: string; respondida?: boolean }
  /* Seguro */
  opciones?: { aseguradora: string; mensual: number }[]
  elegida?: number
  confirmada?: boolean
  pagado?: boolean
  poliza?: { numero: string; vigencia: string }
  /* Crédito: la respuesta del banco, antes de que la vea el cliente. */
  respuesta?: { aprobado: boolean; motivo?: string; puedes?: number }
  documentos?: "recibidos" | "enviados"
  historial?: Evento[]
}

const sol = (
  id: string,
  asesor: string,
  cliente: string,
  producto: string,
  inmueble: string,
  valor: number,
  etapa: number,
  extra: Partial<Solicitud> = {}
): Solicitud => ({
  id,
  asesor,
  clase: id.startsWith("CR") ? "credito" : "seguro",
  cliente,
  producto,
  inmueble,
  valor: valor * 1e6,
  cuando: "hace 3 días",
  etapa,
  ...extra,
})

const OPCIONES = [
  { aseguradora: "Aseguradora A", mensual: 96000 },
  { aseguradora: "Aseguradora B", mensual: 88000 },
  { aseguradora: "Aseguradora C", mensual: 104000 },
]

export const solicitudes = crearAlmacen<Solicitud[]>(
  "serrano-admin:solicitudes-2",
  [
    sol(
      "SG-1042",
      "pr",
      "Camila Rodríguez",
      "Hogar",
      "Casa Lagos del Cacique",
      980,
      0
    ),
    sol("SG-1039", "pr", "Julián Pardo", "Vida", "Apto Cabecera", 420, 1, {
      falta: { texto: "Dos fotos: fachada y cocina.", respondida: true },
    }),
    sol("SG-1036", "dr", "Marta Gómez", "Incendio", "Lote Piedecuesta", 310, 1),
    sol(
      "SG-1034",
      "dr",
      "Ana Torres",
      "Hogar",
      "Apartaestudio Sotomayor",
      185,
      2,
      {
        opciones: OPCIONES,
        elegida: 1,
      }
    ),
    sol("SG-1033", "dr", "Luis Prada", "Vida", "Local Cañaveral", 360, 2, {
      opciones: OPCIONES,
      elegida: 0,
      confirmada: true,
      pagado: true,
    }),
    sol(
      "SG-1030",
      "pr",
      "Andrés Vargas",
      "Hogar",
      "Casa pie de cuesta",
      760,
      3,
      {
        opciones: OPCIONES,
        elegida: 0,
        confirmada: true,
        pagado: true,
        poliza: {
          numero: "HG-5582-1930",
          vigencia: "20 nov. 2026 – 20 nov. 2027",
        },
      }
    ),
    sol(
      "CR-2051",
      "pr",
      "Luis Prada",
      "Bancolombia",
      "Reserva de Piedecuesta · Apto 801",
      270,
      0
    ),
    sol(
      "CR-2048",
      "dr",
      "Sofía Ardila",
      "Davivienda",
      "Casa Terrazas de Ruitoque",
      750,
      1,
      {
        falta: { texto: "Certificado laboral de este mes." },
      }
    ),
    sol("CR-2046", "pr", "Ana Torres", "BBVA", "Apto Cabecera", 260, 2, {
      respuesta: {
        aprobado: false,
        motivo: "Los ingresos no alcanzan para la cuota de este monto.",
        puedes: 190e6,
      },
    }),
    sol(
      "CR-2043",
      "dr",
      "Elena Cruz",
      "Fondo Nacional del Ahorro",
      "Lote Piedecuesta",
      180,
      3,
      {
        documentos: "recibidos",
      }
    ),
  ]
)

/** Terminó: se cerró, ya hay póliza o el banco ya tiene todos los documentos. */
export const abierta = (s: Solicitud) =>
  !s.cierre && !s.poliza && s.documentos !== "enviados"

export const faltanDocumentos = (s: Solicitud) =>
  abierta(s) && !!s.falta && !s.falta.respondida

/* ---------- Visitas ---------- */

export type Visita = Caso & {
  /** Días a partir de hoy. */
  dia: number
  hora: string
  inmueble: string
  cliente: string
  estado: "Por confirmar" | "Confirmada" | "Otra hora propuesta"
  /** Sin valor es una visita de un cliente. */
  tipo?: "Fotografías"
  /** AAAA-MM-DD; si está, de aquí sale `dia`. */
  fecha?: string
}

const visita = (
  n: number,
  asesor: string,
  dia: number,
  hora: string,
  inmueble: string,
  cliente: string,
  estado: Visita["estado"] = "Confirmada"
): Visita => ({ id: `VS-${n}`, asesor, dia, hora, inmueble, cliente, estado })

export const visitas = crearAlmacen<Visita[]>("serrano-admin:visitas", [
  {
    id: "FT-PB-12",
    asesor: "dr",
    dia: 2,
    fecha: enDosDias(),
    hora: "10:00 a. m.",
    inmueble: ejemploFotos.titulo,
    cliente: ejemploFotos.cliente,
    estado: "Confirmada",
    tipo: "Fotografías",
  },
  visita(1, "dr", 0, "9:00 a. m.", "Casa Terrazas de Ruitoque", "Sofía Ardila"),
  visita(
    2,
    "dr",
    0,
    "11:30 a. m.",
    "Apto Cabecera",
    "Luis Prada",
    "Por confirmar"
  ),
  visita(3, "pr", 0, "3:00 p. m.", "Reserva de Piedecuesta", "Ana Torres"),
  visita(4, "pr", 0, "4:00 p. m.", "Casa Lagos del Cacique", "Luis Prada"),
  visita(
    5,
    "dr",
    0,
    "5:15 p. m.",
    "Lote Piedecuesta",
    "Camila Rodríguez",
    "Por confirmar"
  ),
  visita(6, "dr", 1, "10:00 a. m.", "Apto Cabecera", "Nora Díaz"),
  visita(7, "pr", 1, "3:00 p. m.", "Lote Piedecuesta", "Elena Cruz"),
  visita(8, "dr", 1, "4:30 p. m.", "Bodega Girón", "Iván Rojas"),
  visita(
    9,
    "dr",
    2,
    "10:30 a. m.",
    "Casa Lagos del Cacique",
    "Mateo Ríos",
    "Por confirmar"
  ),
  visita(10, "pr", 2, "2:00 p. m.", "Oficina Sotomayor", "Pedro Gil"),
  visita(11, "dr", 3, "9:00 a. m.", "Local Cañaveral", "Rosa León"),
  visita(12, "pr", 3, "11:00 a. m.", "Apartaestudio Sotomayor", "Jorge Ruiz"),
  visita(13, "dr", 3, "4:00 p. m.", "Casa pie de cuesta", "Lucía Mora"),
  visita(14, "pr", 4, "9:00 a. m.", "Reserva de Piedecuesta", "Sofía Ardila"),
  visita(15, "dr", 4, "3:00 p. m.", "Finca Mesa de los Santos", "Julián Pardo"),
  visita(
    16,
    "pr",
    5,
    "10:00 a. m.",
    "Lote Piedecuesta",
    "Marta Gómez",
    "Por confirmar"
  ),
  visita(17, "dr", 5, "11:00 a. m.", "Apto Cabecera", "Comercial Andes"),
  visita(
    18,
    "pr",
    6,
    "9:00 a. m.",
    "Casa Terrazas de Ruitoque",
    "Andrés Vargas"
  ),
])

/* ---------- Comunes ---------- */

export function reemplazar<T extends { id: string }>(
  almacen: { leer: () => T[]; guardar: (v: T[]) => boolean },
  nuevo: T
) {
  return almacen.guardar(
    almacen.leer().map((x) => (x.id === nuevo.id ? nuevo : x))
  )
}

/** Con «cualquiera» vale para todos los casos; con «solo sus», para los propios. */
export const alcanza =
  (yo: string | undefined, puede: (permiso: string) => boolean) =>
  (todo: string, propio: string) =>
  (caso: Caso) =>
    puede(todo) || (puede(propio) && caso.asesor === yo)
