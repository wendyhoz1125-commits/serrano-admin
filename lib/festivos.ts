/* Festivos de Colombia. Si una ley agrega o quita uno, se corrige aquí. */

/** Mes y día fijos. */
const FIJOS = ["1-1", "5-1", "7-20", "8-7", "12-8", "12-25"]

/** Pasan al lunes siguiente (Ley 51 de 1983). El 9 de julio es el de la
    Virgen de Chiquinquirá (Ley 2578 de 2026). */
const AL_LUNES = [
  [1, 6],
  [3, 19],
  [6, 29],
  [7, 9],
  [8, 15],
  [10, 12],
  [11, 1],
  [11, 11],
]

/** Días desde el Domingo de Pascua: Jueves y Viernes Santo, Ascensión, Corpus
    Christi y Sagrado Corazón. */
const DESDE_PASCUA = [-3, -2, 43, 64, 71]

const clave = (d: Date) => `${d.getMonth() + 1}-${d.getDate()}`

/** Domingo de Pascua (calendario gregoriano). */
function pascua(anio: number) {
  const a = anio % 19
  const b = Math.floor(anio / 100)
  const c = anio % 100
  const h =
    (19 * a +
      b -
      Math.floor(b / 4) -
      Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) +
      15) %
    30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(anio, Math.floor(n / 31) - 1, (n % 31) + 1)
}

const porAnio = new Map<number, Set<string>>()

function festivosDe(anio: number) {
  const guardados = porAnio.get(anio)
  if (guardados) return guardados
  const p = pascua(anio)
  const dias = new Set([
    ...FIJOS,
    ...AL_LUNES.map(([mes, dia]) => {
      const d = new Date(anio, mes - 1, dia)
      d.setDate(dia + ((8 - d.getDay()) % 7))
      return clave(d)
    }),
    ...DESDE_PASCUA.map((n) =>
      clave(new Date(anio, p.getMonth(), p.getDate() + n))
    ),
  ])
  porAnio.set(anio, dias)
  return dias
}

export const esFestivo = (d: Date) => festivosDe(d.getFullYear()).has(clave(d))

/** De lunes a viernes, sin festivos. */
export const esHabil = (d: Date) => d.getDay() % 6 !== 0 && !esFestivo(d)

/** La misma hora, `n` días hábiles después. */
export function masHabiles(desde: string, n: number) {
  const d = new Date(desde)
  while (n > 0) {
    d.setDate(d.getDate() + 1)
    if (esHabil(d)) n--
  }
  return d
}
