/* Marcaciones de entrada (datos de ejemplo de las láminas). */
import { crearAlmacen } from "@/lib/almacen"
import {
  CUADRO_INICIAL,
  DIAS,
  hora12,
  porHora,
  type Cuadro,
} from "@/lib/turnos"
import { nombreCompleto, type Usuario } from "@/lib/usuarios"

/** Lugar en el mapa de ejemplo, en porcentajes. */
export type Punto = { x: number; y: number }

export type Marca = {
  usuario: string
  /** «2026-11-30» */
  fecha: string
  /** «07:55» */
  hora: string
  /** Hora a la que empezaba su turno ese día, si tenía. */
  desde?: string
  lugar: string
  punto: Punto
}

/** Un día de una persona: marcó su entrada o debía marcarla y no lo hizo. */
export type Registro = {
  persona: Usuario
  fecha: string
  desde?: string
  marca?: Marca
}

/** Solo las entradas marcadas en este navegador; las de ejemplo se calculan. */
export const marcas = crearAlmacen<Marca[]>("serrano-admin:asistencia", [])

/* Fechas y horas, siempre en la hora del equipo. */

const dos = (n: number) => String(n).padStart(2, "0")

export const fechaDe = (d: Date) =>
  `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

export const horaDe = (d: Date) => `${dos(d.getHours())}:${dos(d.getMinutes())}`

function aFecha(fecha: string) {
  const [a, m, d] = fecha.split("-").map(Number)
  return new Date(a, m - 1, d, 12)
}

export function sumarDias(fecha: string, n: number) {
  const d = aFecha(fecha)
  d.setDate(d.getDate() + n)
  return fechaDe(d)
}

/** 0 es lunes, como en el cuadro de turnos. */
export const diaSemana = (fecha: string) => (aFecha(fecha).getDay() + 6) % 7

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
]

/** «Lunes 30 de noviembre» */
export function fechaLarga(fecha: string) {
  const d = aFecha(fecha)
  return `${DIAS[diaSemana(fecha)]} ${d.getDate()} de ${MESES[d.getMonth()]}`
}

/** «Lun 23», con el mes si no es el actual. */
export function diaCorto(fecha: string, hoy: string) {
  const d = aFecha(fecha)
  const texto = `${DIAS[diaSemana(fecha)].slice(0, 3)} ${d.getDate()}`
  return fecha.slice(0, 7) === hoy.slice(0, 7)
    ? texto
    : `${texto} ${MESES[d.getMonth()].slice(0, 3)}`
}

const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number)
  return h * 60 + m
}

/** Hora a la que empieza el primer turno de ese día (las guardias no cuentan). */
export function entradaDeTurno(cuadro: Cuadro, usuario: string, fecha: string) {
  const dia = diaSemana(fecha)
  return cuadro[usuario]
    ?.filter((f) => f.dia === dia && f.tipo === "turno")
    .sort(porHora)[0]?.inicio
}

export function minutosTarde(r: { desde?: string; marca?: Marca }) {
  if (!r.marca || !r.desde) return 0
  return Math.max(0, minutos(r.marca.hora) - minutos(r.desde))
}

export function estadoDe(r: { desde?: string; marca?: Marca }) {
  if (!r.marca) return { texto: "Sin marcar", variante: "secondary" as const }
  if (!r.desde) return { texto: "Sin turno", variante: "outline" as const }
  const tarde = minutosTarde(r)
  if (!tarde) return { texto: "A tiempo", variante: "success" as const }
  const duracion =
    tarde < 60
      ? `${tarde} min`
      : `${Math.floor(tarde / 60)} h ${tarde % 60} min`
  return { texto: `Tarde · ${duracion}`, variante: "info" as const }
}

/* Entradas de ejemplo: minutos respecto al turno (null si no marcó),
   hoy y en los días anteriores. Se calculan desde la fecha actual. */
const EJEMPLOS: Record<
  string,
  {
    hoy: number | null
    antes: (number | null)[]
    sede: string
    /** Desde dónde marca cuando llega tarde. */
    fuera?: string
    punto: Punto
  }
> = {
  lm: {
    hoy: null,
    antes: [-6, 7, -10, null, -4, -8, -3, -5, -7, -2],
    sede: "Carrera 29 #45-45",
    punto: { x: 22, y: 38 },
  },
  cm: {
    hoy: null,
    antes: [-5, -3, -8, -2, -6, -4, 4, -7, -1, -9],
    sede: "Carrera 29 #45-45",
    punto: { x: 48, y: 28 },
  },
  dr: {
    hoy: -2,
    antes: [12, -4, -6, -3, -9, -5, -2, -8, -1, -7],
    sede: "Carrera 29 #45-45",
    fuera: "Cabecera del Llano",
    punto: { x: 30, y: 54 },
  },
  pr: {
    hoy: 18,
    antes: [-9, -5, -3, -6, -7, -2, -8, -4, 6, -1],
    sede: "Calle 5 #8-20",
    fuera: "Lagos del Cacique",
    punto: { x: 72, y: 42 },
  },
  sp: {
    hoy: -1,
    antes: [-4, -6, -2, -8, -3, -5, -7, -1, -9, 3],
    sede: "Carrera 29 #45-45",
    punto: { x: 24, y: 72 },
  },
}

/** Dónde dibujar en el mapa de ejemplo a quien marca desde este navegador. */
export function puntoDe(usuario: string): Punto {
  const n = [...usuario].reduce((s, c) => s + c.charCodeAt(0), 0)
  return (
    EJEMPLOS[usuario]?.punto ?? {
      x: 30 + (n % 45),
      y: 28 + ((n * 7) % 46),
    }
  )
}

function ejemplos(ahora: Date): Marca[] {
  const hoy = fechaDe(ahora)
  const salida: Marca[] = []
  for (const [usuario, e] of Object.entries(EJEMPLOS)) {
    let n = 0
    for (let atras = 0; atras <= 90; atras++) {
      const fecha = sumarDias(hoy, -atras)
      const desde = entradaDeTurno(CUADRO_INICIAL, usuario, fecha)
      if (!desde) continue
      const diferencia = atras === 0 ? e.hoy : e.antes[n++ % e.antes.length]
      if (diferencia === null) continue
      const total = minutos(desde) + diferencia
      const hora = `${dos(Math.floor(total / 60))}:${dos(total % 60)}`
      if (atras === 0 && hora > horaDe(ahora)) continue
      salida.push({
        usuario,
        fecha,
        hora,
        desde,
        lugar: diferencia > 0 && e.fuera ? e.fuera : e.sede,
        punto: e.punto,
      })
    }
  }
  return salida
}

const clave = (usuario: string, fecha: string) => `${usuario}|${fecha}`

/** Las entradas de este navegador mandan sobre las de ejemplo. */
export function conEjemplos(propias: Marca[], ahora: Date) {
  const ya = new Set(propias.map((m) => clave(m.usuario, m.fecha)))
  return [
    ...propias,
    ...ejemplos(ahora).filter((m) => !ya.has(clave(m.usuario, m.fecha))),
  ]
}

/** Un registro por persona y día, del más reciente al más antiguo
    (como máximo un año). */
export function registros({
  personas,
  cuadro,
  lista,
  desde,
  hasta,
  ahora,
}: {
  personas: Usuario[]
  cuadro: Cuadro
  lista: Marca[]
  desde: string
  hasta: string
  ahora: Date
}) {
  const hoy = fechaDe(ahora)
  const porClave = new Map(lista.map((m) => [clave(m.usuario, m.fecha), m]))
  const salida: Registro[] = []
  let fecha = hasta < hoy ? hasta : hoy
  for (let i = 0; i < 366 && fecha >= desde; i++) {
    const delDia = personas.flatMap((persona): Registro[] => {
      const marca = porClave.get(clave(persona.id, fecha))
      if (marca) return [{ persona, fecha, desde: marca.desde, marca }]
      const entra = entradaDeTurno(cuadro, persona.id, fecha)
      /* Hoy solo falta quien ya debería haber entrado. */
      const falta =
        persona.estado === "Activo" &&
        entra &&
        (fecha < hoy || entra < horaDe(ahora))
      return falta ? [{ persona, fecha, desde: entra }] : []
    })
    delDia.sort((a, b) =>
      (a.marca?.hora ?? "99").localeCompare(b.marca?.hora ?? "99")
    )
    salida.push(...delDia)
    fecha = sumarDias(fecha, -1)
  }
  return salida
}

/** Texto CSV para hojas de cálculo en español (separado por «;»). */
export function aCsv(filas: Registro[]) {
  /* Lo que empiece como fórmula se escribe como texto. */
  const celda = (v: string) =>
    `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`
  return [
    ["Persona", "Sede", "Fecha", "Turno desde", "Entrada", "Estado", "Lugar"],
    ...filas.map((r) => [
      nombreCompleto(r.persona),
      r.persona.sede,
      r.fecha,
      r.desde ? hora12(r.desde) : "",
      r.marca ? hora12(r.marca.hora) : "",
      estadoDe(r).texto,
      r.marca?.lugar ?? "",
    ]),
  ]
    .map((linea) => linea.map(celda).join(";"))
    .join("\r\n")
}
