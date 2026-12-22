/* Los datos y las reglas generales de la plataforma, en un solo lugar.
   Los porcentajes son de ejemplo hasta que los confirme el abogado. */
import { crearAlmacen } from "@/lib/almacen"

/* ---------- Zonas ---------- */

export type Zona = { nombre: string; rural?: boolean }
export type CiudadServicio = {
  nombre: string
  activa: boolean
  /** Se ofrece la sesión de fotos gratis. */
  fotografo: boolean
  zonas: Zona[]
}

const zonas = (urbanas: string, rurales = ""): Zona[] => [
  ...urbanas.split(", ").map((nombre) => ({ nombre })),
  ...rurales
    .split(", ")
    .filter(Boolean)
    .map((nombre) => ({ nombre, rural: true })),
]

/* ---------- Avisos ---------- */

export const DESTINOS = [
  "Asesor asignado",
  "Quienes resuelven excepciones",
  "Equipo de créditos y seguros",
  "Director",
  "Todos los administradores",
] as const

export type Aviso = {
  evento: string
  correo: boolean
  whatsapp: boolean
  destino: string
}

const aviso = (evento: string, whatsapp: boolean, destino: number): Aviso => ({
  evento,
  correo: true,
  whatsapp,
  destino: DESTINOS[destino],
})

/* ---------- Horarios de visitas ---------- */

export type Tramo = { inicio: string; fin: string }
export type Horarios = {
  /** Tramos de cada día; el índice es el de `Date.getDay()`. Vacío: cerrado. */
  dias: Tramo[][]
  segunEstado: boolean
  /** Horas de antelación: para todos, publicado y apartado. */
  antelacion: { todos: number; publicado: number; apartado: number }
  duracion: number
  /** Lo que propone el asistente del chat. */
  inmuebles: number
  horas: number
}

const manana: Tramo = { inicio: "09:00", fin: "12:00" }
const tarde: Tramo = { inicio: "14:00", fin: "17:00" }

/* ---------- Portales ---------- */

export type Portal = {
  id: string
  nombre: string
  pago: boolean
  /** Con clave de integración o leyendo un archivo XML. */
  conexion: "Clave" | "Archivo XML"
  encendido: boolean
  /** La clave se guarda cifrada en el servidor: aquí solo si ya está. */
  clave?: boolean
  codigo?: string
  /** Anuncios que permite el plan. */
  plan?: number
  prioridad?: "Los más recientes" | "Los de mayor precio"
  /** Sin dato, se envían todos los disponibles. */
  marcados?: string[]
  actualizado: string
}

const portal = (
  nombre: string,
  pago: boolean,
  conexion: Portal["conexion"],
  actualizado: string,
  extra: Partial<Portal> = {}
): Portal => ({
  id: nombre.toLowerCase().replace(/ /g, "-"),
  nombre,
  pago,
  conexion,
  encendido: true,
  actualizado,
  ...extra,
})

/** Cómo se llama cada barrio en un portal: «Ciudad|Zona» → su nombre allí. */
export type Barrios = Record<string, Record<string, string>>
export const claveZona = (ciudad: string, zona: string) => `${ciudad}|${zona}`

/* ---------- Validación con IA ---------- */

export type VersionIA = {
  texto: string
  motivo: string
  quien: string
  fecha: string
}

/* ---------- Comisiones y gastos ---------- */

export type Tasas = { urbano: number; rural: number }
export type Comisiones = {
  propietario: Tasas
  constructora: Tasas
  iva: number
}
/** Fracciones sobre el valor de la escritura. La notaría es de cada parte. */
export type Gastos = {
  notaria: number
  impuesto: number
  registro: number
  retencion: number
}

export const COMISIONES_INICIALES: Comisiones = {
  propietario: { urbano: 0.05, rural: 0.03 },
  constructora: { urbano: 0.0333, rural: 0.02 },
  iva: 0.19,
}
export const GASTOS_INICIALES: Gastos = {
  notaria: 0.0027,
  impuesto: 0.0167,
  registro: 0.005,
  retencion: 0.01,
}

/* ---------- Plazos ---------- */

const cuantos = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`
export const habiles = (n: number) => cuantos(n, "día hábil", "días hábiles")
export const dias = (n: number) => cuantos(n, "día", "días")
const enLista = (n: number[], y = "y") =>
  n.length < 2 ? `${n[0]}` : `${n.slice(0, -1).join(", ")} ${y} ${n.at(-1)}`

/** Cada plazo es una lista de números; `campos` dice qué es cada uno. */
export const PLAZOS = {
  apartado: {
    nombre: "Apartado (1 %)",
    texto: ([n]: number[]) => habiles(n),
    campos: ["Días hábiles"],
    inicial: [3],
    falta: "Se libera el inmueble",
  },
  promesa: {
    nombre: "Firma de la promesa y pago del 10 %",
    texto: ([n]: number[]) => habiles(n),
    campos: ["Días hábiles"],
    inicial: [5],
    falta: "Desistimiento de quien no cumplió",
  },
  saldo: {
    nombre: "Saldo propio del comprador",
    texto: ([n]: number[]) => `${habiles(n)} antes de la firma`,
    campos: ["Días hábiles antes de la firma"],
    inicial: [2],
    falta: "Se reprograma una vez",
  },
  credito: {
    nombre: "Crédito aprobado",
    texto: ([n]: number[]) => `${dias(n)} antes de escriturar`,
    campos: ["Días antes de escriturar"],
    inicial: [15],
    falta: "Se puede ampliar una vez",
  },
  asesor: {
    nombre: "Respuesta del asesor",
    texto: ([n]: number[]) => habiles(n),
    campos: ["Días hábiles"],
    inicial: [2],
    falta: "Se reasigna y se avisa al administrador",
  },
  firma: {
    nombre: "Firma del contrato",
    texto: ([n]: number[]) => habiles(n),
    campos: ["Días hábiles"],
    inicial: [5],
    falta: "La publicación vuelve a Borrador",
  },
  vigencia: {
    nombre: "Vigencia del contrato",
    texto: ([m, d]: number[]) =>
      `${cuantos(m, "mes", "meses")} · aviso ${dias(d)} antes`,
    campos: ["Meses que dura", "Días antes para avisar"],
    inicial: [6, 30],
    falta: "Sale de la web al vencer",
  },
  oferta: {
    nombre: "Oferta",
    texto: (n: number[]) =>
      `La elige el comprador: ${enLista(n, "o")} días calendario`,
    campos: ["Opción 1", "Opción 2", "Opción 3", "Opción 4"],
    inicial: [3, 5, 7, 10],
    falta: "Vence sola",
  },
  contraoferta: {
    nombre: "Contraoferta",
    texto: ([n]: number[]) => `${dias(n)} calendario`,
    campos: ["Días calendario"],
    inicial: [3],
    falta: "Vence sola",
  },
  visita: {
    nombre: "Respuesta del dueño a una visita",
    texto: ([n]: number[]) => habiles(n),
    campos: ["Días hábiles"],
    inicial: [1],
    falta: "La atiende el asesor",
  },
  recordatorio: {
    nombre: "Recordatorio de visita",
    texto: (n: number[]) => `${enLista(n)} horas antes`,
    campos: ["Primer aviso, horas antes", "Segundo aviso, horas antes"],
    inicial: [24, 2],
    falta: "Solo es un aviso",
  },
  mora: {
    nombre: "Mora en cuotas de proyectos",
    texto: ([a, b, c]: number[]) =>
      `Avisos al vencer, a los ${a} y a los ${b} días · cierre a los ${c}`,
    campos: [
      "Segundo aviso, días",
      "Tercer aviso, días",
      "Nuevo plan o cierre, días",
    ],
    inicial: [5, 15, 30],
    falta: "Nuevo plan de pagos o cierre del negocio",
  },
  chat: {
    nombre: "Chat sin mensajes",
    texto: ([n]: number[]) => dias(n),
    campos: ["Días"],
    inicial: [5],
    falta: "Se cierra solo",
  },
}
export type ClavePlazo = keyof typeof PLAZOS
export type Plazos = Record<ClavePlazo, number[]>

export const PLAZOS_INICIALES = Object.fromEntries(
  Object.entries(PLAZOS).map(([k, p]) => [k, p.inicial])
) as Plazos

/* ---------- Documentos ---------- */

export const PARA = [
  "Inmuebles",
  "Propiedad horizontal",
  "Proyectos",
  "Constructoras",
] as const
export type Para = (typeof PARA)[number]
export type Documento = {
  nombre: string
  para: Para
  vigencia: string
  obligatorio: boolean
}

const doc = (nombre: string, para: Para, vigencia: string): Documento => ({
  nombre,
  para,
  vigencia,
  obligatorio: true,
})

/* ---------- Todo junto ---------- */

export type Empresa = {
  /** Imagen subida; sin dato, el logo de siempre. */
  logo?: string
  nombre: string
  direccion: string
  ciudad: string
  departamento: string
  correo: string
  telefono: string
  horario: string
  whatsapp: string
  instagram: string
  facebook: string
}

export type Configuracion = {
  empresa: Empresa
  ciudades: CiudadServicio[]
  avisos: Aviso[]
  horarios: Horarios
  portales: Portal[]
  barrios: Barrios
  /** De la primera a la que está en uso. */
  validacion: VersionIA[]
  comisiones: Comisiones
  gastos: Gastos
  plazos: Plazos
  documentos: Documento[]
}

const CIUDADES: CiudadServicio[] = [
  {
    nombre: "Bucaramanga",
    activa: true,
    fotografo: true,
    zonas: zonas(
      "Cabecera, Provenza, Mutis, La Concordia, Real de Minas, Sotomayor, San Alonso, Álvarez, Ciudadela, Lagos del Cacique, Pan de Azúcar, Mejoras Públicas, San Francisco, Centro, García Rovira, Antonia Santos, La Joya, Kennedy"
    ),
  },
  {
    nombre: "Floridablanca",
    activa: true,
    fotografo: true,
    zonas: zonas(
      "Cañaveral, Ruitoque, La Cumbre, Lagos, Bucarica, Villabel, Zapamanga, Santa Ana, El Carmen, Altos de Bellavista, Centro"
    ),
  },
  {
    nombre: "Girón",
    activa: true,
    fotografo: true,
    zonas: zonas(
      "Centro, El Poblado, San Juan, Rincón de Girón, Portal Campestre, Arenales",
      "Acapulco"
    ),
  },
  {
    nombre: "Piedecuesta",
    activa: true,
    fotografo: true,
    zonas: zonas(
      "Centro, Barro Blanco, San Rafael, El Refugio, Cabecera del Valle",
      "Sevilla"
    ),
  },
  {
    nombre: "Barrancabermeja",
    activa: false,
    fotografo: false,
    zonas: zonas("Centro, Galán, Parnaso, El Recreo"),
  },
]

const CON_CLAVE = ["fincaraiz", "metrocuadrado", "mercado-libre", "ciencuadras"]
/* Ejemplo de barrios que Mercado Libre todavía no reconoce. */
const SIN_RELACIONAR = ["Ruitoque", "Mejoras Públicas"]

const BARRIOS: Barrios = Object.fromEntries(
  CON_CLAVE.map((id) => [
    id,
    Object.fromEntries(
      CIUDADES.filter((c) => c.activa).flatMap((c) =>
        c.zonas
          .filter(
            (z) => id !== "mercado-libre" || !SIN_RELACIONAR.includes(z.nombre)
          )
          .map((z) => [claveZona(c.nombre, z.nombre), z.nombre])
      )
    ),
  ])
)

const BASE_IA = [
  "Valida los datos y los documentos:",
  "- el certificado de tradición tiene menos de 30 días y no muestra embargos;",
  "- la matrícula no está en otra publicación;",
  "- el área, el dueño y la dirección coinciden con la escritura;",
  "- la cédula se lee completa.",
  "",
  "Las fotos no frenan la publicación. Avisa al propietario si:",
]
const versionIA = (
  motivo: string,
  fecha: string,
  ...avisa: string[]
): VersionIA => ({
  texto: [...BASE_IA, ...avisa.map((a) => `- ${a}`)].join("\n"),
  motivo,
  quien: "Laura Méndez",
  fecha,
})

const BORROSAS = "están oscuras o borrosas."
const MARCAS = "están oscuras, borrosas o con marcas de agua."

export const configuracion = crearAlmacen<Configuracion>(
  "serrano-admin:configuracion",
  {
    empresa: {
      nombre: "Serrano Inmobiliaria",
      direccion: "Carrera 29 #45-45",
      ciudad: "Bucaramanga",
      departamento: "Santander",
      correo: "contacto@serrano-inmobiliaria.com",
      telefono: "+57 322 202 3280",
      horario:
        "Lunes a viernes, 8:00 a. m. a 6:00 p. m.\nSábados, 9:00 a. m. a 1:00 p. m.",
      whatsapp: "",
      instagram: "",
      facebook: "",
    },
    ciudades: CIUDADES,
    avisos: [
      aviso("Una publicación queda con una excepción", false, 1),
      aviso("Un cliente hace una oferta", true, 0),
      aviso(
        "Una oferta avanza en el cierre (promesa, pago, escrituras)",
        false,
        0
      ),
      aviso("Llega una solicitud de crédito", false, 2),
      aviso("Llega una solicitud de seguro", false, 2),
      aviso("Un cliente agenda o cambia una visita", true, 0),
      aviso("Un cliente escribe un mensaje", true, 0),
      aviso("Una conversación pasa del plazo de respuesta", false, 3),
      aviso("Un inmueble publicado no tiene asesor (cada día)", true, 3),
      aviso("Falla el pago de un comprador", true, 0),
      aviso("Una tarea vence sin atenderse", true, 3),
      aviso("Una liquidación espera validación", false, 0),
      aviso("Una de las partes pide desistir", true, 1),
    ],
    horarios: {
      dias: [[], ...Array.from({ length: 5 }, () => [manana, tarde]), [manana]],
      segunEstado: false,
      antelacion: { todos: 24, publicado: 24, apartado: 48 },
      duracion: 45,
      inmuebles: 3,
      horas: 2,
    },
    portales: [
      portal("Fincaraiz", true, "Clave", "Hace 12 min", {
        clave: true,
        codigo: "SERRANO-4521",
        plan: 6,
        prioridad: "Los más recientes",
      }),
      portal("Metrocuadrado", true, "Clave", "Hace 12 min", {
        clave: true,
        codigo: "SERRANO-4521",
      }),
      portal("Mercado Libre", true, "Clave", "Hace 12 min", {
        clave: true,
        codigo: "SERRANO-4521",
      }),
      portal("Ciencuadras", true, "Clave", "Nunca"),
      portal("Proppit", false, "Archivo XML", "Hoy, 6:00 a. m."),
      portal("Doomos", false, "Archivo XML", "Hoy, 6:00 a. m."),
      portal("Luxury Estate", true, "Archivo XML", "Hoy, 5:00 a. m.", {
        marcados: ["SR-0142", "SR-0131"],
      }),
      portal("Mitula", false, "Archivo XML", "Hoy, 4:30 a. m."),
      portal("Trovit", false, "Archivo XML", "Hoy, 4:30 a. m."),
      portal("Nuroa", false, "Archivo XML", "Ayer"),
      portal("iCasas", false, "Archivo XML", "Hace 2 meses", {
        encendido: false,
      }),
    ],
    barrios: BARRIOS,
    validacion: [
      versionIA("Primera versión", "2026-08-20", BORROSAS),
      versionIA("Avisar si hay marcas de agua", "2026-09-09", MARCAS),
      versionIA(
        "Pedir la fachada con luz del día",
        "2026-10-02",
        MARCAS.replace(".", ";"),
        "falta la fachada con luz del día."
      ),
      versionIA(
        "Avisar si salen placas de vehículos",
        "2026-11-18",
        "salen personas, placas o datos de contacto;",
        MARCAS
      ),
    ],
    comisiones: COMISIONES_INICIALES,
    gastos: GASTOS_INICIALES,
    plazos: PLAZOS_INICIALES,
    documentos: [
      doc(
        "Certificado de tradición y libertad",
        "Inmuebles",
        "Menos de 30 días"
      ),
      doc("Última escritura pública", "Inmuebles", "No vence"),
      doc("Cédula del propietario", "Inmuebles", "Vigente"),
      doc("Recibo de impuesto predial", "Inmuebles", "Del año"),
      doc("Recibo de administración", "Propiedad horizontal", "Del mes"),
      doc("Licencia de construcción", "Proyectos", "Vigente"),
      doc("Certificado de tradición del lote", "Proyectos", "Menos de 30 días"),
      doc("Certificado de la fiduciaria", "Proyectos", "Vigente"),
      doc("Radicado de documentos para la venta", "Proyectos", "Vigente"),
      {
        ...doc("Reglamento de propiedad horizontal", "Proyectos", "No vence"),
        obligatorio: false,
      },
      doc(
        "Certificado de existencia y representación",
        "Constructoras",
        "Menos de 30 días"
      ),
      doc("RUT", "Constructoras", "Vigente"),
      doc("Cédula del representante legal", "Constructoras", "Vigente"),
    ],
  }
)

/* ---------- Consultas ---------- */

/** 0.0027 → «0,27 %». */
export const pct = (n: number) =>
  `${(n * 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %`

/** Ciudades donde se publica; `actual` no se pierde aunque esté inactiva. */
export const ciudadesActivas = (c: Configuracion, actual?: string) => {
  const activas = c.ciudades.filter((x) => x.activa).map((x) => x.nombre)
  return !actual || activas.includes(actual) ? activas : [...activas, actual]
}

/* Igual que en la plataforma del cliente. */
const PALABRAS_RURALES =
  /\b(vereda|finca|parcela|corregimiento|rural|km|kil[oó]metro)\b/i

/** La comisión mínima según quién vende y la zona. */
export function comisionMinima(
  tipo: "propietario" | "constructora",
  lugar: { ciudad: string; zona: string; direccion: string }
) {
  const { ciudades, comisiones } = configuracion.leer()
  const rural =
    ciudades
      .find((c) => c.nombre === lugar.ciudad)
      ?.zonas.find((z) => z.nombre === lugar.zona)?.rural ||
    PALABRAS_RURALES.test(`${lugar.zona} ${lugar.direccion}`)
  return comisiones[tipo][rural ? "rural" : "urbano"]
}

/** Cuántos documentos obligatorios no han llegado. */
export const documentosQueFaltan = (subidos: string[] = [], ...para: Para[]) =>
  configuracion
    .leer()
    .documentos.filter(
      (d) =>
        d.obligatorio && para.includes(d.para) && !subidos.includes(d.nombre)
    ).length

/** Los documentos que se piden: nombre y ayuda. */
export const documentosPara = (c: Configuracion, ...para: Para[]) =>
  c.documentos
    .filter((d) => para.includes(d.para))
    .map((d) => {
      const ayuda = [
        d.vigencia,
        d.para === "Propiedad horizontal"
          ? "Solo si está en conjunto o edificio"
          : "",
        "PDF o foto",
        d.obligatorio ? "" : "Opcional",
      ]
      return [d.nombre, ayuda.filter(Boolean).join(" · ")] as const
    })
