/* La agenda de los fotógrafos: de aquí salen los días y las horas que el
   propietario ve en la web al pedir la sesión de fotos. */
import { crearAlmacen } from "@/lib/almacen"
import type { Tramo } from "@/lib/configuracion"
import { esFestivo } from "@/lib/festivos"

/** En el orden en que se muestran; el número es el de `Date.getDay()`. */
export const DIAS = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
  [0, "Domingo"],
] as const

export type AgendaFotografo = {
  /** Tramos de cada día; el índice es el de `Date.getDay()`. Vacío: no atiende. */
  dias: Tramo[][]
  /** Fechas AAAA-MM-DD que no atiende. */
  cerradas: string[]
}

export type ConfigSesiones = {
  /** La web ofrece la agenda de este fotógrafo. */
  encargado: string
  /** Minutos. */
  duracion: number
  /** Horas de antelación con que se puede pedir. */
  antelacion: number
  agendas: Record<string, AgendaFotografo>
}

const manana = { inicio: "09:00", fin: "13:00" }
const tarde = { inicio: "14:00", fin: "18:00" }

const AGENDA_INICIAL: AgendaFotografo = {
  dias: [[], ...Array.from({ length: 5 }, () => [manana, tarde]), [manana]],
  cerradas: [],
}

export const configSesiones = crearAlmacen<ConfigSesiones>(
  "serrano-admin:sesiones-2",
  {
    encargado: "ic",
    duracion: 120,
    antelacion: 24,
    agendas: { ic: AGENDA_INICIAL },
  }
)

/** Quien aún no tiene agenda propia empieza con la general. */
export const agendaDe = (c: ConfigSesiones, id: string) =>
  c.agendas[id] ?? AGENDA_INICIAL

export const horaCorta = (hora: string) =>
  new Date(`2000-01-01T${hora}`).toLocaleTimeString("es-CO", {
    hour: "numeric",
    minute: "2-digit",
  })

/* ---------- Tramos del día: los usan las visitas y las sesiones ---------- */

export const minutos = (h: string) =>
  Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
const aHora = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`

export const textoTramos = (t: Tramo[]) =>
  t.length
    ? t.map((x) => `${horaCorta(x.inicio)} a ${horaCorta(x.fin)}`).join(" y ")
    : "Cerrado"

/** El error de un día, si lo hay. */
export function errorDe(tramos: Tramo[]) {
  for (const [n, t] of tramos.entries()) {
    if (t.inicio >= t.fin)
      return "La hora final debe ser después de la inicial."
    const cruce = tramos
      .slice(0, n)
      .find((x) => t.inicio < x.fin && x.inicio < t.fin)
    if (cruce)
      return `Se cruza con el tramo de ${horaCorta(cruce.inicio)} a ${horaCorta(cruce.fin)}.`
  }
}

/** Las horas («HH:MM») en que cabe una cita de esa duración. */
export const horasDe = (tramos: Tramo[], duracion: number) =>
  tramos.flatMap((t) => {
    const horas: string[] = []
    for (
      let m = minutos(t.inicio);
      m + duracion <= minutos(t.fin);
      m += duracion
    )
      horas.push(aHora(m))
    return horas
  })

/** Las horas de un fotógrafo en una fecha; no atiende festivos ni sus días cerrados. */
export function horasSesion(c: ConfigSesiones, id: string, fecha: string) {
  const agenda = agendaDe(c, id)
  const d = new Date(`${fecha}T00:00`)
  if (!fecha || esFestivo(d) || agenda.cerradas.includes(fecha)) return []
  return horasDe(agenda.dias[d.getDay()], c.duracion)
}
