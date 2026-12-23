/* Métricas de una publicación, las mismas que ve el propietario en su cuenta.
   Sin servidor, las vistas son de ejemplo; las ofertas son las que hay guardadas. */
import type { Oferta, Publicacion } from "@/lib/casos"
import { acordado } from "@/lib/ofertas"

/** Vistas y visitas pedidas de los ejemplos. Lo que se publica en pruebas empieza en cero. */
const EJEMPLOS: Record<string, [vistas: number, visitas: number]> = {
  "PB-08": [1980, 7],
  "PB-09": [640, 3],
  "PB-10": [910, 5],
  "PB-11": [1240, 4],
  "PB-12": [215, 2],
  "PB-13": [860, 5],
  "PB-14": [730, 4],
}

const SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]

/** Números fijos según el texto: el ejemplo no cambia entre cargas. */
function semilla(texto: string) {
  let h = 2166136261
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h += 0x6d2b79f5
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Reparte un total entero; lo que sobra queda en la primera parte. */
function reparte(total: number, partes: [string, number][]) {
  const r = partes.map(([k, f]): [string, number] => [k, Math.round(total * f)])
  r[0][1] += total - r.reduce((a, [, v]) => a + v, 0)
  return r
}

export type Dia = { fecha: string; vistas: number; semana: number }

export function metricasDe(p: Publicacion, ofertas: Oferta[]) {
  const [vistas, visitas] = EJEMPLOS[p.id] ?? [0, 0]
  const azar = semilla(p.id)
  const n = Math.max(1, Math.round(p.horas / 24))
  const pesos = Array.from({ length: n }, (_, k) => {
    const dia = new Date()
    dia.setDate(dia.getDate() - (n - 1 - k))
    const semana = (dia.getDay() + 6) % 7
    const lanzamiento = 1 + 1.6 * Math.exp(-k / 3)
    return {
      fecha: dia.toLocaleDateString("es-CO", {
        day: "numeric",
        month: "short",
      }),
      semana,
      peso: lanzamiento * (semana >= 5 ? 0.72 : 1) * (0.75 + azar() * 0.5),
    }
  })
  const suma = pesos.reduce((a, d) => a + d.peso, 0)
  /* Se redondea el acumulado: así los días suman justo el total. */
  let acumulado = 0
  const dias: Dia[] = pesos.map(({ fecha, semana, peso }) => {
    const antes = Math.round((acumulado / suma) * vistas)
    acumulado += peso
    return {
      fecha,
      semana,
      vistas: Math.round((acumulado / suma) * vistas) - antes,
    }
  })

  const realizadas = Math.floor(visitas * 0.45)
  const canceladas = visitas >= 5 ? 1 : 0

  return {
    dias,
    vistas,
    unicos: Math.round(vistas * 0.62),
    visitas: {
      pedidas: visitas,
      confirmadas: visitas - realizadas - canceladas,
      realizadas,
      canceladas,
    },
    ofertas: ofertas.length,
    conversion: vistas ? (ofertas.length / vistas) * 100 : 0,
    origen: reparte(vistas, [
      ["Buscador de Serrano", 0.46],
      ["Mapa", 0.18],
      ["Enlace compartido", 0.14],
      ["Directo", 0.12],
      ["Redes sociales", 0.1],
    ]),
    dispositivo: reparte(vistas, [
      ["Celular", 0.68],
      ["Computador", 0.27],
      ["Tableta", 0.05],
    ]),
    porSemana: SEMANA.map((s, i): [string, number] => [
      s,
      dias.filter((d) => d.semana === i).reduce((a, d) => a + d.vistas, 0),
    ]),
    ofertasVsPrecio: ofertas.map((o) => ({
      id: o.id,
      quien: o.comprador,
      monto: acordado(o),
      pct: (acordado(o) / o.precio) * 100,
    })),
  }
}

export type Metricas = ReturnType<typeof metricasDe>
