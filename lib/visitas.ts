/* Quién confirma una visita: el propietario, si la atiende; si no, se confirma
   sola con el asesor cuando tiene la hora libre. */
import { reemplazar, visitas, type Visita } from "@/lib/casos"
import { configuracion } from "@/lib/configuracion"
import { esFestivo } from "@/lib/festivos"
import { horaCorta } from "@/lib/sesiones"

/** «11:30 a. m.» → minutos del día. */
function minutos(hora: string) {
  const [, h, m, p] = hora.match(/(\d+):(\d+)\s*([ap])/i) ?? []
  return ((Number(h) % 12) + (p?.toLowerCase() === "p" ? 12 : 0)) * 60 + +m
}
const deReloj = (hora: string) => {
  const [h, m] = hora.split(":").map(Number)
  return h * 60 + m
}

const fechaDe = (dia: number) => {
  const f = new Date()
  f.setHours(0, 0, 0, 0)
  f.setDate(f.getDate() + dia)
  return f
}
const diaDe = (v: Visita) =>
  v.fecha
    ? Math.round(
        (new Date(`${v.fecha}T00:00`).getTime() - fechaDe(0).getTime()) /
          86_400_000
      )
    : v.dia

type Hora = { dia: number; hora: string }

/** El asesor no tiene otra cita que se cruce con esa hora. */
function libre(v: Visita, { dia, hora }: Hora) {
  const { duracion } = configuracion.leer().horarios
  return !visitas
    .leer()
    .some(
      (x) =>
        x.id !== v.id &&
        x.asesor === v.asesor &&
        x.estado === "Confirmada" &&
        diaDe(x) === dia &&
        Math.abs(minutos(x.hora) - minutos(hora)) < duracion
    )
}

/** Las 3 horas libres más cercanas, dentro del horario de visitas. */
function cercanas(v: Visita): Hora[] {
  const { dias } = configuracion.leer().horarios
  const ahora = new Date().getHours() * 60 + new Date().getMinutes()
  const opciones: Hora[] = []
  for (let dia = Math.max(0, v.dia - 2); dia <= v.dia + 7; dia++) {
    const fecha = fechaDe(dia)
    /* Los festivos no se atiende. */
    if (esFestivo(fecha)) continue
    for (const t of dias[fecha.getDay()])
      for (let m = deReloj(t.inicio); m < deReloj(t.fin); m += 60) {
        if (dia === 0 && m <= ahora) continue
        const hora = horaCorta(
          `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
        )
        if (libre(v, { dia, hora })) opciones.push({ dia, hora })
      }
  }
  const lejos = (o: Hora) =>
    Math.abs((o.dia - v.dia) * 1440 + minutos(o.hora) - minutos(v.hora))
  return opciones
    .sort((a, b) => lejos(a) - lejos(b))
    .slice(0, 3)
    .sort((a, b) => a.dia - b.dia || minutos(a.hora) - minutos(b.hora))
}

export const confirmarVisita = (v: Visita, cambio: Partial<Visita> = {}) =>
  reemplazar(visitas, {
    ...v,
    ...cambio,
    estado: "Confirmada",
    propuestas: undefined,
  })

/** El propietario no la atiende o no respondió: sigue con el asesor. */
export function pasarAlAsesor(v: Visita) {
  if (libre(v, v)) {
    confirmarVisita(v, { atiende: undefined })
    return "Confirmada" as const
  }
  reemplazar(visitas, {
    ...v,
    atiende: undefined,
    estado: "Otra hora propuesta",
    propuestas: cercanas(v),
  })
  return "Otra hora propuesta" as const
}
