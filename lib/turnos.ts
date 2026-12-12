/* Cuadro semanal de turnos y guardias (datos de ejemplo de las láminas). */
import { crearAlmacen } from "@/lib/almacen"

export const DIAS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const

export type TipoFranja = "turno" | "guardia"

export type Franja = {
  /** 0 es lunes. */
  dia: number
  tipo: TipoFranja
  /** Hora de 24 horas, «08:00». */
  inicio: string
  fin: string
}

/** Franjas de cada persona, por su id. */
export type Cuadro = Record<string, Franja[]>

function semana(horas: [string, string][], dias = [0, 1, 2, 3, 4]): Franja[] {
  return dias.flatMap((dia) =>
    horas.map(([inicio, fin]) => ({
      dia,
      tipo: "turno" as const,
      inicio,
      fin,
    }))
  )
}

const guardia = (dia: number, inicio: string, fin: string): Franja => ({
  dia,
  tipo: "guardia",
  inicio,
  fin,
})

const oficina: [string, string][] = [
  ["08:00", "12:00"],
  ["14:00", "18:00"],
]

export const CUADRO_INICIAL: Cuadro = {
  lm: semana(oficina),
  cm: [...semana(oficina), ...semana([["09:00", "13:00"]], [5])],
  dr: [
    ...semana(oficina),
    guardia(2, "18:00", "22:00"),
    guardia(4, "18:00", "22:00"),
  ],
  pr: [
    ...semana([
      ["09:00", "13:00"],
      ["15:00", "19:00"],
    ]),
    ...semana([["09:00", "13:00"]], [5]),
    guardia(5, "13:00", "20:00"),
  ],
  sp: semana([
    ["08:00", "13:00"],
    ["14:00", "17:00"],
  ]),
}

export const turnos = crearAlmacen<Cuadro>(
  "serrano-admin:turnos",
  CUADRO_INICIAL
)

export const porHora = (a: Franja, b: Franja) =>
  a.dia - b.dia || a.inicio.localeCompare(b.inicio)

function partes(hora: string) {
  const [h, m] = hora.split(":").map(Number)
  return {
    reloj: `${h % 12 || 12}:${String(m).padStart(2, "0")}`,
    /* El mediodía en punto se escribe «12:00 m.», como en las láminas. */
    periodo: h === 12 && m === 0 ? "m." : h < 12 ? "a. m." : "p. m.",
  }
}

/** «8:00 a. m.» */
export function hora12(hora: string) {
  const p = partes(hora)
  return `${p.reloj} ${p.periodo}`
}

/** «a las 8:00 a. m.», «a la 1:05 p. m.» */
export function aLas(hora: string) {
  const una = Number(hora.slice(0, 2)) % 12 === 1
  return `a ${una ? "la" : "las"} ${hora12(hora)}`
}

/** «6:00 a 10:00 p. m.» */
export function rango(inicio: string, fin: string, entre = " a ") {
  const a = partes(inicio)
  const b = partes(fin)
  return a.periodo === b.periodo
    ? `${a.reloj}${entre}${b.reloj} ${b.periodo}`
    : `${a.reloj} ${a.periodo}${entre}${b.reloj} ${b.periodo}`
}

/** Texto corto del cuadro: en horario de oficina no lleva «a. m.» ni «p. m.». */
export function rangoCorto(f: Franja) {
  if (f.tipo === "turno" && f.inicio >= "06:00" && f.fin <= "19:00")
    return `${partes(f.inicio).reloj}–${partes(f.fin).reloj}`
  return rango(f.inicio, f.fin, "–")
}

/** Errores de las franjas de un día (cadena vacía si está bien). */
export function revisarDia(franjas: Franja[]) {
  if (franjas.some((f) => !f.inicio || !f.fin))
    return "Completa la hora de inicio y la de fin."
  if (franjas.some((f) => f.fin <= f.inicio))
    return "La hora de fin debe ser posterior a la de inicio."
  const orden = [...franjas].sort(porHora)
  if (orden.some((f, i) => i > 0 && f.inicio < orden[i - 1].fin))
    return "Hay franjas que se cruzan."
  return ""
}

/** «Lunes, martes y jueves» */
export function listaDias(dias: number[]) {
  const nombres = dias.map((d, i) =>
    i === 0 ? DIAS[d] : DIAS[d].toLowerCase()
  )
  return nombres.length < 2
    ? (nombres[0] ?? "")
    : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`
}
