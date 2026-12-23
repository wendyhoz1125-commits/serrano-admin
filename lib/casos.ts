/* Publicaciones, ofertas, solicitudes y visitas: datos de ejemplo guardados en este navegador.
   Los reemplaza la API cuando exista el servidor. */
import { crearAlmacen } from "@/lib/almacen"
import {
  configuracion,
  documentosPara,
  type Gastos,
  type Plazos,
} from "@/lib/configuracion"
import type { Foto, Inmueble } from "@/lib/inmuebles"

/** `asesor` es el id de la persona que lleva el caso. */
export type Caso = { id: string; asesor: string }

/* ---------- Publicaciones ---------- */

/* La plataforma valida, manda a firmar y publica sola. */
export type EstadoPublicacion =
  | "Validación"
  | "Ajustes"
  | "Contrato"
  /** Se venció el plazo sin firma: el propietario genera otro contrato. */
  | "Borrador"
  | "Publicado"
  | "Rechazado"

/** Lo que la validación no pudo resolver sola y atiende el equipo. */
export type Excepcion = {
  tipo: "documento" | "matricula" | "embargo" | "identidad"
  /** Intentos o hallazgos: qué se revisó y qué pasó. */
  detalle: [que: string, resultado: string][]
  /** Documento con problema. */
  documento?: string
  /** Lo que escribió el propietario. */
  mensaje?: string
  /** Matrícula repetida: la publicación que ya está en línea. */
  otra?: {
    codigo: string
    titulo: string
    cliente: string
    precio: number
    desde: string
  }
  matricula?: string
}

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
  excepcion?: Excepcion
  /** La identidad no se pudo comprobar: no puede firmar. */
  bloqueada?: boolean
  /** Lo que ve el propietario. */
  mensaje?: string
  /** Solo la ve el equipo. */
  nota?: string
  firma?: { nombre: string; fecha: string }
  /** Pidió fotografía profesional; no detiene la publicación. */
  pideFotos?: boolean
  /** Cita de fotografía y lo que se tomó en ella. */
  sesion?: {
    fecha: string
    hora: string
    fotografo: string
    /** La eligió el propietario en la agenda de la web. */
    porCliente?: boolean
    fotos?: Foto[]
    /** Las fotos ya están en la publicación. */
    lista?: boolean
  }
  historial?: Evento[]
  /** Código del inmueble creado al publicarse. */
  inmueble?: string
  /** El contrato que se envió a firmar. */
  contrato?: string
}

const pub = (
  id: string,
  asesor: string,
  titulo: string,
  tipo: string,
  ciudad: string,
  millones: number,
  cliente: string,
  cuando: string,
  horas: number,
  foto: number,
  estado: EstadoPublicacion,
  extra: Partial<Publicacion> = {}
): Publicacion => ({
  id,
  asesor,
  titulo,
  tipo,
  ciudad,
  precio: millones * 1e6,
  cliente,
  cuando,
  horas,
  foto,
  estado,
  ...extra,
})

const enDosDias = () =>
  new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("sv-SE")

const DIA = 24
// prettier-ignore
export const publicaciones = crearAlmacen<Publicacion[]>(
  "serrano-admin:publicaciones-2",
  [
    pub("PB-01", "pr", "Casa Pan de Azúcar", "Casa", "Bucaramanga", 980, "Camila Rodríguez", "hace 2 días", 2 * DIA, 1, "Rechazado", {
      mensaje: "El certificado tiene un embargo vigente.",
      excepcion: {
        tipo: "embargo",
        documento: "Certificado de tradición y libertad",
        detalle: [["Certificado de tradición y libertad", "Anotación 14: embargo ejecutivo"]],
        mensaje: "El embargo se canceló la semana pasada. ¿Qué debo enviar?",
      },
    }),
    pub("PB-02", "dr", "Apto Real de Minas", "Apartamento", "Bucaramanga", 420, "Jorge Pardo", "hace 1 día", DIA, 2, "Ajustes", {
      mensaje: "Cédula del propietario: la foto está cortada por un lado.",
      excepcion: {
        tipo: "documento",
        documento: "Cédula del propietario",
        detalle: [
          ["Intento 1", "No se lee el número"],
          ["Intento 2", "La foto está cortada por un lado"],
        ],
      },
    }),
    pub("PB-03", "dr", "Lote Ruitoque Bajo", "Lote", "Piedecuesta", 325, "Julián Pardo", "hace 5 horas", 5, 3, "Validación", {
      excepcion: {
        tipo: "matricula",
        matricula: "300-218455",
        detalle: [],
        otra: {
          codigo: "SR-0127",
          titulo: "Lote Piedecuesta",
          cliente: "Marta Gómez",
          precio: 310e6,
          desde: "12 de octubre",
        },
      },
    }),
    pub("PB-04", "dr", "Casa en Lagos II", "Casa", "Bucaramanga", 560, "Andrés Vargas", "hace 1 día", DIA, 5, "Contrato", {
      excepcion: {
        tipo: "identidad",
        detalle: [
          ["Intento 1", "El rostro no coincide"],
          ["Intento 2", "Documento con reflejo"],
          ["Intento 3", "Documento con reflejo"],
        ],
      },
    }),
    pub("PB-05", "pr", "Local Cañaveral", "Local comercial", "Floridablanca", 360, "Luis Prada", "hace 1 hora", 1, 2, "Validación"),
    pub("PB-06", "dr", "Casa San Juan de Girón", "Casa", "Girón", 735, "Camila Rodríguez", "hace 3 días", 3 * DIA, 4, "Ajustes", {
      mensaje: "Matrícula inmobiliaria: la que escribió no coincide con la del certificado. A la escritura le falta una página.",
    }),
    pub("PB-07", "dr", "Casa en Pie de Cuesta", "Casa", "Piedecuesta", 640, "Camila Rodríguez", "hace 4 días", 4 * DIA, 4, "Contrato"),
    pub("PB-08", "dr", "Reserva de Piedecuesta", "Proyecto", "Piedecuesta", 345, "Constructora Prisma", "hace 2 meses", 60 * DIA, 5, "Publicado"),
    pub("PB-09", "pr", "Oficina Sotomayor", "Oficina", "Bucaramanga", 260, "Jorge Pardo", "hace 3 meses", 90 * DIA, 1, "Publicado", { inmueble: "SR-0119" }),
    pub("PB-10", "pr", "Casa Lagos del Cacique", "Casa", "Bucaramanga", 980, "Rodrigo Mantilla", "hace 2 meses", 60 * DIA, 1, "Publicado", { inmueble: "SR-0142" }),
    pub("PB-11", "dr", "Casa Terrazas de Ruitoque", "Casa", "Floridablanca", 1250, "Camila Rodríguez", "hace 6 meses", 180 * DIA, 4, "Publicado", { inmueble: "SR-0131" }),
    pub("PB-12", "dr", "Apartamento Altos de Cañaveral", "Apartamento", "Floridablanca", 390, "Jorge Pardo", "hace 5 días", 5 * DIA, 2, "Publicado", {
      inmueble: "SR-0144",
      pideFotos: true,
      sesion: { fecha: enDosDias(), hora: "09:00", fotografo: "ic", porCliente: true },
    }),
    pub("PB-13", "dr", "Casa Altos del Jardín", "Casa", "Floridablanca", 620, "Camila Rodríguez", "hace 2 meses", 60 * DIA, 3, "Publicado", { inmueble: "SR-0145" }),
    pub("PB-14", "dr", "Apto Cabecera", "Apartamento", "Bucaramanga", 420, "Jorge Pardo", "hace 2 meses", 60 * DIA, 2, "Publicado", { inmueble: "SR-0138" }),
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

export const documentosDe = (p: Publicacion): string[] =>
  documentosPara(
    configuracion.leer(),
    ...(p.tipo === "Proyecto"
      ? (["Proyectos", "Constructoras"] as const)
      : (["Inmuebles", "Propiedad horizontal"] as const))
  ).map(([nombre]) => nombre)

/* ---------- Cambios de propietarios ---------- */

/** Un cambio que hizo el propietario en algo ya publicado. */
export type CambioPropietario = Caso & {
  /** Código del inmueble. */
  inmueble: string
  titulo: string
  cliente: string
  cuando: string
  resumen: string
  campos: { campo: string; antes: string; despues: string; pasa: boolean }[]
  /** Por qué no pasó la validación. */
  problema?: string
  /** Lo que escribió el propietario. */
  mensaje?: string
  estado: "No pasó" | "Espera soporte" | "Aplicado" | "Sin aplicar"
  /** Lo que se guarda en el inmueble al aplicarlo. */
  aplica?: Partial<Inmueble>
  historial?: Evento[]
}

const DESCRIPCION_NUEVA =
  "Casa campestre en condominio, con piscina privada, estudio, terraza cubierta y amplias zonas verdes."

// prettier-ignore
export const cambios = crearAlmacen<CambioPropietario[]>("serrano-admin:cambios", [
  {
    id: "CB-01", asesor: "dr", inmueble: "SR-0131", titulo: "Casa Terrazas de Ruitoque",
    cliente: "Camila Rodríguez", cuando: "hace 3 horas",
    resumen: "Área construida y descripción",
    campos: [
      { campo: "Área construida", antes: "420 m²", despues: "460 m²", pasa: false },
      { campo: "Descripción", antes: "Sin la terraza", despues: "Menciona la terraza cubierta", pasa: true },
    ],
    problema: "El área nueva no coincide con la escritura.",
    mensaje: "Cubrí la terraza este año y por eso subió el área.",
    estado: "No pasó",
    aplica: { areaConstruida: 460, descripcion: DESCRIPCION_NUEVA },
  },
  {
    id: "CB-02", asesor: "pr", inmueble: "SR-0142", titulo: "Casa Lagos del Cacique",
    cliente: "Rodrigo Mantilla", cuando: "hace 1 día", resumen: "Precio",
    campos: [{ campo: "Precio", antes: "$ 1.029.000.000", despues: "$ 980.000.000", pasa: true }],
    estado: "Aplicado",
  },
  {
    id: "CB-03", asesor: "pr", inmueble: "SR-0119", titulo: "Oficina Sotomayor",
    cliente: "Jorge Pardo", cuando: "hace 2 días", resumen: "Volvió a mostrar la publicación",
    campos: [{ campo: "Publicación", antes: "Oculta", despues: "Publicada", pasa: true }],
    estado: "Aplicado",
  },
  {
    id: "CB-04", asesor: "pr", inmueble: "SR-0127", titulo: "Lote Piedecuesta",
    cliente: "Marta Gómez", cuando: "hace 3 días", resumen: "2 fotos nuevas",
    campos: [{ campo: "Fotos", antes: "3 fotos", despues: "5 fotos", pasa: true }],
    estado: "Aplicado",
  },
])

/* ---------- Ofertas ---------- */

export const ETAPAS_OFERTA = [
  "Oferta enviada",
  "Revisión",
  "Apartar (1 %)",
  "Promesa de compra (10 %)",
  "Entrega de escrituras",
] as const

export type Parte = "comprador" | "vendedor"
export type Pago = "contado" | "credito" | "mixto"
export type DocumentoOferta = "promesa" | "escritura" | "soporte"

export type Contraoferta = {
  de: Parte
  valor: number
  pago?: Pago
  escrituras: string
  mensaje?: string
}

/** Quién paga qué. Obligatoria: sin ella no avanza el cierre. */
export type Liquidacion = {
  version: number
  estado: "Por validar" | "Por aceptar" | "Aceptada"
  /** Fracción del valor; sin dato, la mínima de Serrano. */
  comision?: number
  hipoteca?: number
  nota?: string
  acepta?: { comprador?: boolean; vendedor?: boolean }
  /** Ajuste que pidió una de las partes. */
  comentario?: { de: Parte; texto: string }
}

export type Desistimiento = {
  de: Parte
  motivo: string
  /** Crédito negado, problema legal o documento falso. */
  ajena?: boolean
  estado: "En revisión" | "Área legal"
}

export type Oferta = Caso & {
  inmueble: string
  ciudad: string
  precio: number
  comprador: string
  vendedor: string
  valor: number
  /** Unidad de un proyecto: separación, contrato y cuotas. */
  proyecto?: boolean
  /** Posición en ETAPAS_OFERTA. */
  etapa: number
  cuando?: string
  /** Solo ejemplos: hace cuánto espera el paso en que va. */
  pasoDesde?: string
  /** Días que vale la oferta. */
  vigencia?: number
  /** Otra oferta fue aceptada y todavía no paga el 1 %. */
  espera?: boolean
  cierre?: "Rechazada" | "Retirada" | "Vencida" | "Desistida" | "Vendida"
  pago?: Pago
  financia?: number
  escrituras?: string
  mensaje?: string
  nota?: string
  /** La última es la que está sobre la mesa. */
  contras?: Contraoferta[]
  firmas?: { comprador?: boolean; vendedor?: boolean }
  /** La pasarela aprobó el 10 %. */
  promesaPagada?: boolean
  /** La pasarela rechazó el último intento. */
  pagoFallido?: {
    pago: string
    motivo: string
    intentos: number
    /** El equipo ya le escribió al comprador. */
    avisado?: boolean
  }
  /** Cuotas de la unidad de un proyecto. Sin dato, el plan del proyecto. */
  cuotas?: {
    pagadas: number
    total?: number
    valor?: number
    /** Días de la cuota vencida; sin dato, está al día. */
    mora?: number
    /** Nuevo plan que decide el comprador: las cuotas que faltan. */
    propuesta?: { cuotas: number; valor: number }
  }
  liquidacion?: Liquidacion
  cita?: { notaria: string; fecha: string; hora: string }
  /** Solo se reprograma una vez. */
  reprogramada?: boolean
  saldoPagado?: boolean
  escriturasFirmadas?: boolean
  registro?: "Devuelto" | "Registrada"
  /** El banco le giró al vendedor. */
  desembolsado?: boolean
  desistimiento?: Desistimiento
  documentos?: Partial<
    Record<
      DocumentoOferta,
      /* `datos`: PDF adjunto. `texto`: generado por la plataforma. */
      { nombre: string; fecha: string; datos?: string; texto?: string }
    >
  >
  historial?: Evento[]
  /** Gastos y plazos que regían al aceptarla: ya no cambian. */
  condiciones?: { gastos: Gastos; iva: number; plazos: Plazos }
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
  etapa: number,
  extra: Partial<Oferta> = {}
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
  ...extra,
})

const AMBAS = { comprador: true, vendedor: true }

// prettier-ignore
export const ofertas = crearAlmacen<Oferta[]>("serrano-admin:ofertas-3", [
  oferta(1, "dr", "Casa Terrazas de Ruitoque", "Floridablanca", 1250, "Mariana Torres", "Camila Rodríguez", 1200, 2, {
    cuando: "aceptada hace 2 días",
    pago: "mixto",
    financia: 700e6,
  }),
  oferta(2, "dr", "Casa Terrazas de Ruitoque", "Floridablanca", 1250, "Andrés Martínez", "Camila Rodríguez", 1180, 1, {
    espera: true,
    pago: "contado",
    mensaje: "Me interesa mucho. ¿Podemos cerrar este mes?",
  }),
  oferta(3, "dr", "Casa Terrazas de Ruitoque", "Floridablanca", 1250, "Natalia Ortiz", "Camila Rodríguez", 1120, 1, { cierre: "Rechazada" }),
  oferta(4, "dr", "Casa Altos del Jardín", "Floridablanca", 620, "Ricardo Salas", "Camila Rodríguez", 605, 3, {
    pago: "contado",
    pasoDesde: "hace 1 día",
    firmas: { comprador: true },
    pagoFallido: { pago: "Promesa (10 %)", motivo: "Fondos insuficientes", intentos: 1 },
  }),
  oferta(5, "dr", "Reserva de Piedecuesta · Torre 1, apto 903", "Piedecuesta", 472, "Felipe Ortiz", "Constructora Prisma", 468, 3, {
    proyecto: true,
    pago: "mixto",
    financia: 327e6,
    firmas: { comprador: true },
  }),
  oferta(6, "dr", "Apto Cabecera", "Bucaramanga", 420, "Ana Torres", "Jorge Pardo", 410, 1, {
    cuando: "hace 2 días",
    vigencia: 5,
    pago: "mixto",
    financia: 260e6,
    escrituras: "En 45 días",
    mensaje:
      "Me interesa mucho el apartamento. Ya tengo preaprobado el crédito y puedo firmar la promesa esta misma semana.",
  }),
  oferta(7, "dr", "Apto Cabecera", "Bucaramanga", 420, "Carlos Peña", "Jorge Pardo", 400, 0, {
    cuando: "hace 1 día",
    vigencia: 7,
    pago: "contado",
    escrituras: "En 30 días",
    mensaje: "Puedo pagar de contado y firmar pronto.",
  }),
  oferta(8, "dr", "Casa Los Cámbulos", "Floridablanca", 890, "Camila Rodríguez", "Gloria Ortega", 850, 4, {
    pago: "mixto",
    financia: 600e6,
    contras: [{ de: "vendedor", valor: 875e6, escrituras: "En 60 días" }],
    firmas: AMBAS,
    promesaPagada: true,
    liquidacion: { version: 1, estado: "Por validar" },
    pasoDesde: "hace 6 días",
    cita: { notaria: "Notaría Segunda de Floridablanca", fecha: "2026-12-29", hora: "10:00" },
  }),
  oferta(9, "pr", "Lote Piedecuesta", "Piedecuesta", 310, "Elena Cruz", "Marta Gómez", 295, 0, {
    cuando: "hace 2 días",
    vigencia: 5,
    pago: "mixto",
    financia: 180e6,
  }),
  oferta(10, "dr", "Apartamento Altos de Cañaveral", "Floridablanca", 390, "Natalia Cruz", "Jorge Pardo", 380, 3, {
    pago: "contado",
    pasoDesde: "hace 1 día",
    desistimiento: { de: "comprador", motivo: "Encontré otro inmueble.", estado: "En revisión" },
  }),
  oferta(11, "pr", "Casa Lagos del Cacique", "Bucaramanga", 980, "Camila Rodríguez", "Rodrigo Mantilla", 950, 2, { cierre: "Vencida" }),
  oferta(12, "pr", "Casa Lagos del Cacique", "Bucaramanga", 980, "Sofía Ardila", "Rodrigo Mantilla", 940, 1, {
    cuando: "hace 3 días",
    vigencia: 7,
    pago: "credito",
    contras: [{ de: "vendedor", valor: 965e6, escrituras: "En 60 días", mensaje: "Puedo bajar hasta este valor." }],
  }),
  oferta(13, "pr", "Oficina Sotomayor", "Bucaramanga", 260, "Pedro Gil", "Jorge Pardo", 240, 1, {
    cuando: "hace 4 días",
    vigencia: 10,
    pago: "contado",
    contras: [
      { de: "vendedor", valor: 255e6, escrituras: "En 30 días" },
      { de: "comprador", valor: 250e6, escrituras: "En 30 días", mensaje: "Es lo máximo que puedo ofrecer." },
    ],
  }),
  oferta(14, "dr", "Apto Ruitoque Alto", "Floridablanca", 480, "Lucía Mora", "Marta Gómez", 470, 4, {
    pago: "mixto",
    financia: 300e6,
    firmas: AMBAS,
    promesaPagada: true,
    liquidacion: { version: 2, estado: "Aceptada", acepta: AMBAS, nota: "Se sumó el pago de la hipoteca.", hipoteca: 40e6 },
    cita: { notaria: "Notaría Quinta de Bucaramanga", fecha: "2026-12-15", hora: "09:00" },
    saldoPagado: true,
    escriturasFirmadas: true,
  }),
  oferta(15, "dr", "Casa El Poblado", "Girón", 760, "Rosa León", "Marta Gómez", 745, 4, {
    cierre: "Vendida",
    pago: "contado",
    firmas: AMBAS,
    promesaPagada: true,
    liquidacion: { version: 1, estado: "Aceptada", acepta: AMBAS },
    cita: { notaria: "Notaría Primera de Girón", fecha: "2026-11-10", hora: "11:00" },
    saldoPagado: true,
    escriturasFirmadas: true,
    registro: "Registrada",
  }),
  oferta(16, "dr", "Reserva de Piedecuesta · Torre 2, apto 805", "Piedecuesta", 585, "Isabel Mejía", "Constructora Prisma", 585, 4, {
    proyecto: true,
    pago: "mixto",
    financia: 409_500_000,
    firmas: AMBAS,
    cuotas: { pagadas: 8, mora: 15 },
  }),
])

/* ---------- Créditos y seguros ---------- */

/* Las mismas etapas que ve el cliente en su plataforma. */
export const ETAPAS_SOLICITUD = {
  seguro: ["Enviada", "Cotizando", "Opciones", "Contratada"],
  credito: ["Enviada", "Revisión", "Respuesta", "Aceptación"],
}

/** Lo que respondió cada entidad consultada para un crédito. */
export type Entidad = {
  nombre: string
  estado: "Esperando" | "Aprobó" | "No aprobó"
  motivo?: string
  monto?: number
  /** Efectiva anual, en %. */
  tasa?: number
  cuota?: number
  plazo?: string
}

export type Solicitud = Caso & {
  clase: "seguro" | "credito"
  cliente: string
  /** Hogar, Vida… o vivienda usada, nueva… */
  producto: string
  inmueble: string
  valor: number
  cuando: string
  /** Posición en ETAPAS_SOLICITUD. */
  etapa: number
  cierre?: { estado: "Cerrada" | "Rechazada"; motivo: string }
  /** Lo que se le pidió al cliente; al llegar lo revisa la plataforma. */
  falta?: { texto: string }
  /** Opción elegida, en `opciones` o en las entidades que aprobaron. */
  elegida?: number
  /* Seguro */
  opciones?: { aseguradora: string; mensual: number }[]
  pagado?: boolean
  poliza?: { numero: string; vigencia: string }
  /* Crédito */
  prefiere?: string
  ingresos?: number
  plazo?: string
  /** Un documento que la IA rechazó 2 veces. */
  rechazo?: { documento: string; intentos: string[] }
  entidades?: Entidad[]
  /** Hasta cuándo valen las opciones, AAAA-MM-DD. */
  vence?: string
  aceptada?: boolean
  desembolsada?: boolean
  /** Monto al que podría aspirar si nadie aprobó. */
  puedes?: number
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

const aprobo = (
  nombre: string,
  monto: number,
  tasa: number,
  cuota: number,
  plazo: string
): Entidad => ({
  nombre,
  estado: "Aprobó",
  monto: monto * 1e6,
  tasa,
  cuota,
  plazo,
})

const USADA = "Vivienda usada"

// prettier-ignore
export const solicitudes = crearAlmacen<Solicitud[]>(
  "serrano-admin:solicitudes-3",
  [
    sol("SG-1042", "pr", "Camila Rodríguez", "Hogar", "Casa en Cabecera del Llano", 350, 1),
    sol("SG-1039", "pr", "Jorge Pardo", "Vida", "Apto Cabecera", 420, 1, { falta: { texto: "Dos fotos: fachada y cocina." } }),
    sol("SG-1036", "dr", "Marta Gómez", "Incendio", "Lote Piedecuesta", 310, 2, { opciones: OPCIONES }),
    sol("SG-1034", "dr", "Ana Torres", "Hogar", "Apto Cabecera", 420, 2, { opciones: OPCIONES, elegida: 1 }),
    sol("SG-1033", "dr", "Luis Prada", "Vida", "Local Cañaveral", 360, 2, { opciones: OPCIONES, elegida: 0, pagado: true }),
    sol("SG-1030", "pr", "Andrés Vargas", "Hogar", "Casa en Lagos II", 560, 3, {
      opciones: OPCIONES,
      elegida: 0,
      pagado: true,
      poliza: { numero: "HG-5582-1930", vigencia: "12 may. 2026 – 12 may. 2027" },
    }),
    sol("CR-2051", "dr", "Felipe Ortiz", "Vivienda nueva", "Reserva de Piedecuesta · Torre 1, apto 903", 327, 0, {
      cuando: "hace 1 día",
      prefiere: "Bancolombia",
      ingresos: 12.5e6,
      plazo: "20 años",
    }),
    sol("CR-2050", "pr", "Sofía Ardila", USADA, "Casa en Cabecera del Llano", 280, 1, {
      prefiere: "Davivienda",
      ingresos: 9.8e6,
      plazo: "25 años",
      entidades: [
        aprobo("Bancolombia", 280, 11.8, 2_790_000, "25 años"),
        { nombre: "Davivienda", estado: "No aprobó", motivo: "La cuota supera el 30 % de los ingresos." },
        { nombre: "Banco de Bogotá", estado: "Esperando" },
      ],
    }),
    sol("CR-2048", "dr", "Ana Torres", USADA, "Apto Cabecera", 260, 1, {
      ingresos: 8.6e6,
      plazo: "20 años",
      falta: { texto: "Ingresos mensuales: el valor no coincide con los extractos." },
    }),
    sol("CR-2046", "dr", "Mariana Torres", USADA, "Casa Terrazas de Ruitoque", 700, 2, {
      ingresos: 26e6,
      plazo: "20 años",
      entidades: [
        aprobo("Davivienda", 700, 11.6, 7_310_000, "20 años"),
        aprobo("Bancolombia", 650, 11.4, 6_720_000, "20 años"),
      ],
      vence: "2027-01-15",
    }),
    sol("CR-2043", "pr", "Elena Cruz", "Lote", "Lote Piedecuesta", 180, 0, {
      ingresos: 7.2e6,
      plazo: "15 años",
      rechazo: { documento: "Certificado laboral", intentos: ["No tiene la fecha", "Está cortado por abajo"] },
    }),
    sol("CR-2040", "dr", "Camila Rodríguez", USADA, "Casa Los Cámbulos", 600, 3, {
      cuando: "hace 2 meses",
      ingresos: 22e6,
      plazo: "20 años",
      entidades: [
        aprobo("Bancolombia", 600, 11.5, 6_230_000, "20 años"),
        aprobo("BBVA", 560, 11.9, 5_960_000, "20 años"),
      ],
      elegida: 0,
      aceptada: true,
      vence: "2027-01-15",
    }),
    sol("CR-2035", "dr", "Lucía Mora", USADA, "Apto Ruitoque Alto", 300, 3, {
      cuando: "hace 3 meses",
      ingresos: 11e6,
      plazo: "20 años",
      entidades: [aprobo("Davivienda", 300, 11.6, 3_130_000, "20 años")],
      elegida: 0,
      aceptada: true,
      vence: "2027-01-10",
    }),
  ]
)

/** Terminó: se cerró, ya hay póliza o el banco ya desembolsó. */
export const abierta = (s: Solicitud) =>
  !s.cierre && !s.poliza && !s.desembolsada

export const faltanDocumentos = (s: Solicitud) => abierta(s) && !!s.falta

/* ---------- Visitas ---------- */

export type Visita = Caso & {
  /** Días a partir de hoy. */
  dia: number
  hora: string
  inmueble: string
  /** En un proyecto, la tipología que el cliente quiere conocer. */
  tipologia?: string
  cliente: string
  estado: "Por confirmar" | "Confirmada" | "Otra hora propuesta"
  /** Sin valor es una visita de un cliente. */
  tipo?: "Fotografías"
  /** AAAA-MM-DD; si está, de aquí sale `dia`. */
  fecha?: string
  /** Hace cuánto la pidió el cliente. */
  cuando?: string
  /** El propietario, si la atiende él. Sin dato, la atiende el asesor. */
  atiende?: string
  /** Las horas que se le propusieron al cliente. */
  propuestas?: { dia: number; hora: string }[]
}

const visita = (
  n: number,
  asesor: string,
  dia: number,
  hora: string,
  inmueble: string,
  cliente: string,
  atiende?: string,
  cuando?: string,
  tipologia?: string
): Visita => ({
  id: `VS-${n}`,
  asesor,
  dia,
  hora,
  inmueble,
  cliente,
  /* La que atiende el asesor se confirma sola. */
  estado: atiende ? "Por confirmar" : "Confirmada",
  cuando,
  atiende,
  tipologia,
})

// prettier-ignore
export const visitas = crearAlmacen<Visita[]>("serrano-admin:visitas-3", [
  {
    id: "FT-PB-12",
    asesor: "dr",
    dia: 2,
    fecha: enDosDias(),
    hora: "9:00 a. m.",
    inmueble: "Apartamento Altos de Cañaveral",
    cliente: "Jorge Pardo",
    estado: "Confirmada",
    tipo: "Fotografías",
  },
  visita(1, "dr", 0, "9:00 a. m.", "Casa Terrazas de Ruitoque", "Sofía Ardila"),
  visita(2, "dr", 0, "11:30 a. m.", "Apto Cabecera", "Luis Prada", "Jorge Pardo", "hace 1 día"),
  visita(3, "pr", 0, "3:00 p. m.", "Reserva de Piedecuesta", "Ana Torres", undefined, undefined, "Tipo A"),
  visita(4, "pr", 0, "4:00 p. m.", "Casa Lagos del Cacique", "Luis Prada"),
  visita(5, "pr", 0, "5:15 p. m.", "Lote Piedecuesta", "Camila Rodríguez", "Marta Gómez", "hace 3 horas"),
  visita(6, "dr", 1, "10:00 a. m.", "Apto Cabecera", "Nora Díaz"),
  visita(7, "pr", 1, "3:00 p. m.", "Lote Piedecuesta", "Elena Cruz"),
  visita(8, "pr", 1, "4:30 p. m.", "Oficina Sotomayor", "Iván Rojas"),
  visita(9, "pr", 2, "2:00 p. m.", "Casa Lagos del Cacique", "Mateo Ríos", "Rodrigo Mantilla", "hace 1 día"),
  visita(10, "pr", 2, "2:00 p. m.", "Oficina Sotomayor", "Pedro Gil"),
  visita(11, "dr", 3, "9:00 a. m.", "Apto Cabecera", "Rosa León"),
  visita(12, "pr", 3, "11:00 a. m.", "Oficina Sotomayor", "Jorge Ruiz"),
  visita(13, "dr", 3, "4:00 p. m.", "Casa Terrazas de Ruitoque", "Lucía Mora"),
  visita(14, "pr", 4, "9:00 a. m.", "Reserva de Piedecuesta", "Sofía Ardila", undefined, undefined, "Todas las tipologías"),
  visita(15, "pr", 5, "10:00 a. m.", "Lote Piedecuesta", "Andrés Vargas", "Marta Gómez", "hace 2 días"),
  visita(16, "dr", 5, "11:00 a. m.", "Apto Cabecera", "Marta Gómez"),
  visita(17, "dr", 6, "9:00 a. m.", "Casa Terrazas de Ruitoque", "Andrés Vargas"),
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
