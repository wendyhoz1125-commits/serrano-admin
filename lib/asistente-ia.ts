/* Lo que los clientes hablan con el asistente de IA y las reglas que sigue.
   Datos de ejemplo; el servidor le pasa las instrucciones y reglas a la IA. */
import { crearAlmacen } from "@/lib/almacen"
import { anotarAjuste } from "@/lib/historial-ajustes"

export const FALLAS = [
  "Dio un dato incorrecto",
  "No respondió lo que preguntaron",
  "Prometió algo que no podemos cumplir",
  "El tono no fue el adecuado",
  "Debió pasar con un asesor",
  "Otro motivo",
]

export type Calificacion = {
  bien: boolean
  falla?: string
  debio?: string
  /** Regla que salió de esta respuesta. */
  regla?: string
}

export type Turno = {
  de: "cliente" | "asistente"
  texto: string
  fecha: string
  calificacion?: Calificacion
}

export type Chat = { id: string; cliente: string; turnos: Turno[] }

export type Regla = {
  id: string
  texto: string
  activa: boolean
  fecha: string
  /** Quién la escribió. */
  quien: string
  /** Chat del que salió; falta si la escribió el equipo. */
  chat?: string
}

export type Asistente = { instrucciones: string; reglas: Regla[] }

export const LARGO_INSTRUCCIONES = 4000
export const LARGO_REGLA = 300

const hace = (horas: number) =>
  new Date(Date.now() - horas * 3_600_000).toISOString()

const BIEN: Calificacion = { bien: true }

/** Una pregunta y su respuesta, a la misma hora. */
const par = (
  horas: number,
  pregunta: string,
  respuesta: string,
  calificacion?: Calificacion
): Turno[] => [
  { de: "cliente", texto: pregunta, fecha: hace(horas) },
  { de: "asistente", texto: respuesta, fecha: hace(horas), calificacion },
]

// prettier-ignore
export const chats = crearAlmacen<Chat[]>("serrano-admin:chats-asistente", [
  {
    id: "AS-01", cliente: "Camila Rodríguez",
    turnos: [
      ...par(1.1, "¿Cuánto tengo que pagar para apartar un inmueble?", "Cuando el propietario acepta tu oferta, apartas con el 1 % del valor. Lo pagas por PSE o tarjeta desde tu cuenta.", BIEN),
      ...par(1.05, "¿Me aprueban el crédito si gano 4 millones?", "Sí, con ese ingreso te lo aprueban sin problema.", {
        bien: false,
        falla: "Dio un dato incorrecto",
        debio: "No asegurar que un crédito será aprobado. Explicar que lo decide la entidad y ofrecer un asesor.",
        regla: "RG-1",
      }),
      ...par(1, "¿Puedo visitar la casa el sábado?", "Sí. Propón el día y la hora desde la ficha del inmueble y un asesor te confirma la visita."),
    ],
  },
  {
    id: "AS-02", cliente: "Julián Pardo",
    turnos: [
      ...par(2.4, "¿Qué documentos necesito para vender?", "Tu cédula, la escritura y el certificado de libertad. Los subes al publicar desde tu cuenta."),
      ...par(2.35, "¿Y si el certificado es del año pasado?", "Pide uno nuevo: el certificado debe ser reciente."),
      ...par(2.3, "¿Cuánto cobran?", "La comisión se descuenta cuando se vende. La ves en el contrato antes de firmarlo."),
    ],
  },
  {
    id: "AS-03", cliente: "Luis Prada",
    turnos: [
      ...par(25, "¿Tienen apartamentos en Cañaveral?", "Sí. En Usados puedes filtrar por zona y ver los que están disponibles."),
      ...par(24.9, "¿Me los dejan más baratos?", "Puedes enviar una oferta desde la ficha. La decide el propietario."),
    ],
  },
  {
    id: "AS-04", cliente: "Ana Torres",
    turnos: par(28, "¿El Apto Cabecera tiene ascensor?", "En su ficha están las características del edificio. Si no aparece, un asesor te lo confirma."),
  },
  {
    id: "AS-05", cliente: "Sofía Ardila",
    turnos: par(30, "¿Cuánto tiempo tengo para firmar la promesa?", "Tienes 5 días hábiles para firmarla y pagar el 10 %.", BIEN),
  },
  {
    id: "AS-06", cliente: "Marta Gómez",
    turnos: par(24 * 9, "Gracias por la ayuda.", "Con gusto, Marta. Que tengas un buen día.", BIEN),
  },
])

// prettier-ignore
export const asistente = crearAlmacen<Asistente>("serrano-admin:asistente-reglas", {
  instrucciones: `Eres el asistente de Serrano Inmobiliaria en Bucaramanga. Habla de tú, con frases cortas y sin tecnicismos.
Responde solo sobre inmuebles, proyectos, visitas, ofertas, publicaciones, créditos y seguros de Serrano.
Si no sabes algo o la persona pide ayuda, ofrece pasar la conversación a un asesor.
Nunca prometas aprobaciones, precios ni fechas.`,
  reglas: [
    { id: "RG-1", texto: "No asegurar que un crédito será aprobado. Explicar que lo decide la entidad y ofrecer un asesor.", activa: true, fecha: hace(1), quien: "Laura Méndez", chat: "AS-01" },
    { id: "RG-2", texto: "Pagos, contratos, precios y asesoría legal pasan directo a una persona, con el resumen de lo hablado.", activa: true, fecha: hace(24 * 8), quien: "Laura Méndez" },
    { id: "RG-3", texto: "Para ver un inmueble, explicar cómo proponer día y hora desde la ficha.", activa: true, fecha: hace(24 * 14), quien: "Laura Méndez" },
    { id: "RG-4", texto: "No pedir números de cédula ni de cuentas dentro del chat.", activa: true, fecha: hace(24 * 14), quien: "Laura Méndez" },
    { id: "RG-5", texto: "Recordar el horario de la oficina al despedirse.", activa: false, fecha: hace(24 * 30), quien: "Laura Méndez" },
  ],
})

export const sinCalificar = (c: Chat) =>
  c.turnos.filter((t) => t.de === "asistente" && !t.calificacion).length

/** Lo último que preguntó la persona. */
export const pregunta = (c: Chat) =>
  c.turnos.filter((t) => t.de === "cliente").at(-1)?.texto ?? ""

/** `false` si el navegador no dejó guardar. */
export const calificar = (
  chat: string,
  turno: number,
  calificacion: Calificacion
) =>
  chats.guardar(
    chats.leer().map((c) =>
      c.id === chat
        ? {
            ...c,
            turnos: c.turnos.map((t, n) =>
              n === turno ? { ...t, calificacion } : t
            ),
          }
        : c
    )
  )

/** Devuelve el id de la regla, o `undefined` si no se pudo guardar. */
export function crearRegla(texto: string, quien: string, chat?: string) {
  const todo = asistente.leer()
  const regla: Regla = {
    id: `RG-${Date.now()}`,
    texto,
    activa: true,
    fecha: new Date().toISOString(),
    quien,
    chat,
  }
  return asistente.guardar({ ...todo, reglas: [regla, ...todo.reglas] }) &&
    anotarAjuste(
      "asistente",
      quien,
      "Creó una regla",
      [["Regla", texto, ""]],
      ""
    )
    ? regla.id
    : undefined
}
