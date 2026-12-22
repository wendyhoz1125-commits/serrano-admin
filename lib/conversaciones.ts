/* Conversaciones de los clientes con su asesor. Datos de ejemplo guardados en
   este navegador; los reemplaza la API cuando exista el servidor de mensajes. */
import { crearAlmacen } from "@/lib/almacen"
import type { Caso } from "@/lib/casos"
import { configuracion } from "@/lib/configuracion"
import { esHabil } from "@/lib/festivos"
import { nombreCompleto, usuarios, type Usuario } from "@/lib/usuarios"

export type Mensaje = {
  /** Un «aviso» es un movimiento o una nota: solo lo ve el equipo. */
  de: "cliente" | "equipo" | "aviso"
  quien: string
  texto: string
  fecha: string
}

export type Cierre = {
  por: "equipo" | "cliente" | "sola"
  /** De 1 a 5; falta si la persona no calificó. */
  calificacion?: number
}

export type Conversacion = Caso & {
  /** Nombre con el que aparece en sus ofertas, visitas y publicaciones. */
  cliente: string
  tema: string
  /** Dónde se resuelve lo que pregunta. */
  caso?: { texto: string; href: string }
  mensajes: Mensaje[]
  cierre?: Cierre
}

const HORA = 3_600_000
const DIA = 24 * HORA
const hace = (horas: number) =>
  new Date(Date.now() - horas * HORA).toISOString()

const cliente = (quien: string, horas: number, texto: string): Mensaje => ({
  de: "cliente",
  quien,
  texto,
  fecha: hace(horas),
})
const equipo = (quien: string, horas: number, texto: string): Mensaje => ({
  de: "equipo",
  quien,
  texto,
  fecha: hace(horas),
})
const nota = (horas: number, texto: string): Mensaje => ({
  de: "aviso",
  quien: "",
  texto,
  fecha: hace(horas),
})

// prettier-ignore
export const conversaciones = crearAlmacen<Conversacion[]>("serrano-admin:conversaciones", [
  {
    id: "CV-01", asesor: "dr", cliente: "Camila Rodríguez", tema: "Casa San Juan de Girón",
    caso: { texto: "Abrir la publicación", href: "/publicaciones/revisar?id=PB-06" },
    mensajes: [
      nota(1.2, "Laura Méndez asignó esta conversación a Daniel Ruiz."),
      cliente("Camila Rodríguez", 1, "Hola, envié mi casa hace 3 días. ¿Cuándo sale publicada?"),
      cliente("Camila Rodríguez", 0.9, "¿Falta algún documento?"),
    ],
  },
  {
    id: "CV-02", asesor: "pr", cliente: "Sofía Ardila", tema: "Casa Lagos del Cacique",
    caso: { texto: "Abrir la oferta", href: "/ofertas?id=OF-12" },
    mensajes: [cliente("Sofía Ardila", 3, "¿Cuándo me responden la oferta?")],
  },
  {
    id: "CV-03", asesor: "dr", cliente: "Luis Prada", tema: "Visita",
    caso: { texto: "Abrir la agenda", href: "/agenda" },
    mensajes: [cliente("Luis Prada", 24, "Quiero cambiar la hora de la visita.")],
  },
  {
    id: "CV-04", asesor: "pr", cliente: "Marta Gómez", tema: "Lote Piedecuesta",
    caso: { texto: "Abrir el inmueble", href: "/inmuebles/ficha?id=SR-0127" },
    mensajes: [
      cliente("Marta Gómez", 27, "¿Ya puedo ver mi lote en la página?"),
      equipo("Paula Rey", 26, "Hola, Marta. Sí, ya está publicado. Te avisamos cuando alguien pida una visita."),
      cliente("Marta Gómez", 25.5, "Gracias, quedo atenta."),
      equipo("Paula Rey", 25, "Con gusto."),
    ],
  },
  {
    id: "CV-05", asesor: "dr", cliente: "Mariana Torres", tema: "Crédito",
    caso: { texto: "Abrir la solicitud", href: "/creditos-seguros?tipo=credito&id=CR-2046" },
    mensajes: [
      cliente("Mariana Torres", 98, "¿Qué entidad me ofrece la mejor cuota?"),
      nota(50, "Paula Rey no respondió en 2 días hábiles. La conversación pasó a Daniel Ruiz y se avisó al administrador."),
      equipo("Daniel Ruiz", 49, "Hola, Mariana. Ahora te acompaño yo. En tu cuenta ya puedes comparar las opciones de cada entidad."),
    ],
  },
  {
    id: "CV-06", asesor: "dr", cliente: "Andrés Martínez", tema: "Pago del apartado",
    mensajes: [
      nota(52, "Resumen del asistente: quiere apartar Casa Terrazas de Ruitoque y pregunta cómo pagar. Los pagos los ve una persona."),
      cliente("Andrés Martínez", 52, "¿Puedo pagar el apartado con dos tarjetas?"),
      equipo("Daniel Ruiz", 51, "Hola, Andrés. El apartado se paga en un solo pago por PSE o tarjeta, cuando el propietario acepte tu oferta."),
    ],
  },
  {
    id: "CV-07", asesor: "dr", cliente: "Rosa León", tema: "Visita",
    mensajes: [
      cliente("Rosa León", 220, "¿Puedo llevar a mi hermana a la visita?"),
      equipo("Daniel Ruiz", 219, "Claro que sí, Rosa. Nos vemos allá."),
      nota(218, "Rosa León cerró la conversación."),
    ],
    cierre: { por: "cliente", calificacion: 4 },
  },
  {
    id: "CV-08", asesor: "pr", cliente: "Pedro Gil", tema: "Oficina Sotomayor",
    mensajes: [
      cliente("Pedro Gil", 200, "¿La oficina tiene parqueadero?"),
      equipo("Paula Rey", 199, "Hola, Pedro. Los datos del parqueadero están en la ficha del inmueble. ¿Quieres visitarla?"),
    ],
  },
])

/* ---------- Tiempos ---------- */

const alDia = (d: Date) => new Date(d).setHours(0, 0, 0, 0)

/** Días hábiles completos desde una fecha (sin sábados, domingos ni festivos). */
export function habilesDesde(iso: string) {
  const dia = new Date(iso)
  let n = 0
  while (dia.getTime() + DIA <= Date.now()) {
    dia.setTime(dia.getTime() + DIA)
    if (esHabil(dia)) n++
  }
  return n
}

export const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-CO", {
    hour: "numeric",
    minute: "2-digit",
  })

/** «10:42 a. m.», «Ayer» o «27 nov». */
export function cuando(iso: string) {
  const dias = Math.round((alDia(new Date()) - alDia(new Date(iso))) / DIA)
  if (dias <= 0) return hora(iso)
  if (dias === 1) return "Ayer"
  return new Date(iso)
    .toLocaleDateString("es-CO", { day: "numeric", month: "short" })
    .replace(" de ", " ")
    .replace(".", "")
}

/** Como `cuando`, pero siempre con la hora. */
export const momentoDe = (iso: string) => {
  const dia = cuando(iso)
  const reloj = hora(iso)
  return dia === reloj ? reloj : `${dia}, ${reloj}`
}

/* ---------- Estado ---------- */

/** Lo último que se escribió, sin contar los avisos. */
export const ultimo = (c: Conversacion) =>
  c.mensajes.filter((m) => m.de !== "aviso").at(-1)

/** Se cierra sola si nadie escribe en el plazo de Configuración. */
export function cierreDe(c: Conversacion): Cierre | undefined {
  if (c.cierre) return c.cierre
  const fin = c.mensajes.at(-1)
  if (!fin || ultimo(c)?.de === "cliente") return undefined
  const dias = configuracion.leer().plazos.chat[0]
  return Date.now() - new Date(fin.fecha).getTime() >= dias * DIA
    ? { por: "sola" }
    : undefined
}

export const sinResponder = (c: Conversacion) =>
  !cierreDe(c) && ultimo(c)?.de === "cliente"

export function estadoDe(c: Conversacion) {
  if (cierreDe(c)) return { texto: "Cerrada", variante: "secondary" } as const
  return sinResponder(c)
    ? ({ texto: "Sin responder", variante: "info" } as const)
    : ({ texto: "Respondida", variante: "success" } as const)
}

/** Días hábiles que quedan para responder; 0 o menos si el plazo se venció. */
export function quedan(c: Conversacion) {
  if (!sinResponder(c)) return undefined
  const respuesta = c.mensajes.findLastIndex((m) => m.de === "equipo")
  const pregunta = c.mensajes
    .slice(respuesta + 1)
    .find((m) => m.de === "cliente")
  return (
    configuracion.leer().plazos.asesor[0] -
    (pregunta ? habilesDesde(pregunta.fecha) : 0)
  )
}

/** Última vez que el equipo le escribió a esta persona. */
export const ultimaRespuesta = (nombre?: string) =>
  conversaciones
    .leer()
    .filter((c) => c.cliente === nombre)
    .flatMap((c) => c.mensajes)
    .filter((m) => m.de === "equipo")
    .map((m) => m.fecha)
    .sort()
    .at(-1)

export function permisosConversaciones(
  yo: Usuario | null,
  puede: (permiso: string) => boolean
) {
  const segun = (todo: string, propio: string) => (c: Conversacion) =>
    puede(todo) || (puede(propio) && !!yo && c.asesor === yo.id)
  const ver = segun("ver-cualquier-conversacion", "ver-solo-sus-conversaciones")
  const responder = segun(
    "responder-cualquier-conversacion",
    "responder-solo-sus-conversaciones"
  )
  return {
    todas: puede("ver-cualquier-conversacion"),
    seccion:
      puede("ver-cualquier-conversacion") ||
      puede("ver-solo-sus-conversaciones"),
    ver,
    responder: (c: Conversacion) => ver(c) && responder(c),
    asignar: puede("reasignar-una-conversacion"),
    asistente: puede("ver-las-conversaciones-del-asistente"),
    calificar: puede("calificar-sus-respuestas"),
    reglas: puede("cambiar-las-instrucciones-y-reglas"),
  }
}

/* ---------- Cambios ---------- */

const ahora = () => new Date().toISOString()
const aviso = (texto: string): Mensaje => ({
  de: "aviso",
  quien: "",
  texto,
  fecha: ahora(),
})

/** `false` si el navegador no dejó guardar. */
function cambiar(id: string, cambio: (c: Conversacion) => Conversacion) {
  return conversaciones.guardar(
    conversaciones.leer().map((c) => (c.id === id ? cambio(c) : c))
  )
}

/** Si nadie la atendía, queda a cargo de quien responde. */
export const responder = (id: string, yo: Usuario, texto: string) =>
  cambiar(id, (c) => ({
    ...c,
    asesor: c.asesor || yo.id,
    mensajes: [
      ...c.mensajes,
      { de: "equipo", quien: nombreCompleto(yo), texto, fecha: ahora() },
    ],
  }))

export const asignarConversacion = (
  id: string,
  quien: string,
  nuevo: Usuario,
  porque: string
) =>
  cambiar(id, (c) => {
    const antes = usuarios.leer().find((u) => u.id === c.asesor)
    const texto = antes
      ? `${quien} pasó esta conversación de ${nombreCompleto(antes)} a ${nombreCompleto(nuevo)}.`
      : `${quien} asignó esta conversación a ${nombreCompleto(nuevo)}.`
    const detalle = antes ? "Motivo" : "Nota interna"
    return {
      ...c,
      asesor: nuevo.id,
      mensajes: [
        ...c.mensajes,
        aviso(porque ? `${texto} ${detalle}: ${porque}` : texto),
      ],
    }
  })

export const cerrarConversacion = (id: string, quien: string) =>
  cambiar(id, (c) => ({
    ...c,
    cierre: { por: "equipo" },
    mensajes: [
      ...c.mensajes,
      aviso(`${quien} marcó la conversación como resuelta.`),
    ],
  }))

/** Vuelve a quedar abierta con el mismo asesor. */
export const reabrirConversacion = (id: string, quien: string) =>
  cambiar(id, (c) => ({
    ...c,
    cierre: undefined,
    mensajes: [...c.mensajes, aviso(`${quien} reabrió la conversación.`)],
  }))

/* ---------- Respuestas rápidas ---------- */

export const RAPIDAS = [
  {
    titulo: "Tu publicación está en validación",
    texto:
      "Hola, {nombre}. Tu inmueble está en validación: es automático y suele tardar unos minutos.",
  },
  {
    titulo: "Falta un documento",
    texto:
      "Hola, {nombre}. Para continuar necesitamos que subas el documento que te pedimos en tu cuenta.",
  },
  {
    titulo: "Visita confirmada",
    texto:
      "Hola, {nombre}. Confirmamos tu visita. Te recordamos un día y dos horas antes.",
  },
]

export const conNombre = (texto: string, nombre: string) =>
  texto.replace("{nombre}", nombre.split(" ")[0])
