"use client"

/* Métricas de una publicación: las mismas que ve el propietario en su cuenta. */
import { useEffect, useRef, useState } from "react"

import { Card } from "@/components/ui/card"
import type { Dia, Metricas } from "@/lib/metricas"
import { pesos } from "@/lib/inmuebles"
import { cn } from "@/lib/utils"

const n = (v: number) => v.toLocaleString("es-CO")
/** Por debajo de 1 % lleva un decimal, para que no diga cero. */
const pct = (v: number, t: number) => {
  const p = t ? (v / t) * 100 : 0
  return p > 0 && p < 1 ? p.toFixed(1).replace(".", ",") : Math.round(p)
}

/** Un tramo de color por serie: el texto y las formas llevan la misma información. */
const colores = [
  "text-primary",
  "text-success",
  "text-muted-foreground",
  "text-border",
]

function Tarjeta({
  titulo,
  texto,
  children,
}: {
  titulo: string
  texto?: string
  children: React.ReactNode
}) {
  return (
    <Card className="gap-4 p-5">
      <div>
        <h2 className="text-xl">{titulo}</h2>
        {texto && (
          <p className="mt-0.5 text-sm text-muted-foreground">{texto}</p>
        )}
      </div>
      {children}
    </Card>
  )
}

/** Barras horizontales con su número y porcentaje al lado. */
function Barras({
  items,
  total,
  formato = n,
}: {
  items: [string, number][]
  total: number
  formato?: (v: number) => string
}) {
  const max = Math.max(1, ...items.map(([, v]) => v))
  return (
    <ul className="flex flex-col gap-3">
      {items.map(([k, v], i) => (
        <li key={k} className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span>{k}</span>
            <b>
              {formato(v)}{" "}
              <span className="font-normal text-muted-foreground">
                · {pct(v, total)} %
              </span>
            </b>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full bg-current", colores[i % 2])}
              style={{ width: `${(v / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Línea de vistas por día, con una tabla de respaldo para quien no ve el gráfico. */
function Linea({ dias }: { dias: Dia[] }) {
  /* Se dibuja al ancho real: los textos miden lo mismo en toda pantalla. */
  const caja = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(640)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width))
    if (caja.current) o.observe(caja.current)
    return () => o.disconnect()
  }, [])
  const H = 220
  const m = { t: 12, r: 12, b: 28, l: 40 }
  const max = Math.max(10, ...dias.map((d) => d.vistas))
  const paso = max > 100 ? 50 : 10
  const tope = Math.ceil(max / paso) * paso
  const x = (i: number) =>
    m.l + (dias.length === 1 ? 0 : (i / (dias.length - 1)) * (W - m.l - m.r))
  const y = (v: number) => m.t + (1 - v / tope) * (H - m.t - m.b)
  const camino = dias
    .map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.vistas)}`)
    .join(" ")
  const area = `${camino} L${x(dias.length - 1)},${H - m.b} L${x(0)},${H - m.b} Z`
  const guias = [0, 0.5, 1].map((f) => Math.round(tope * f))
  const marcas =
    dias.length <= 8
      ? dias.map((_, i) => i)
      : [0, Math.floor((dias.length - 1) / 2), dias.length - 1]
  const mejor = dias.reduce((a, d) => (d.vistas > a.vistas ? d : a), dias[0])

  return (
    <div ref={caja} className="flex min-w-0 flex-col gap-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Vistas por día. Total ${n(dias.reduce((a, d) => a + d.vistas, 0))}. El mejor día fue ${mejor.fecha} con ${n(mejor.vistas)} vistas.`}
        className="h-[220px] w-full text-primary"
      >
        {guias.map((g) => (
          <g key={g}>
            <line
              x1={m.l}
              x2={W - m.r}
              y1={y(g)}
              y2={y(g)}
              className="stroke-border"
              strokeDasharray={g ? "3 4" : undefined}
            />
            <text
              x={m.l - 8}
              y={y(g) + 4}
              textAnchor="end"
              className="fill-muted-foreground text-[12px]"
            >
              {n(g)}
            </text>
          </g>
        ))}
        <path d={area} className="fill-current opacity-10" />
        <path
          d={camino}
          fill="none"
          className="stroke-current"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {dias.map((d, i) => (
          <circle
            key={d.fecha}
            cx={x(i)}
            cy={y(d.vistas)}
            r={dias.length > 60 ? 0 : dias.length > 14 ? 2.5 : 4}
            className="fill-background stroke-current"
            strokeWidth="2"
          >
            <title>{`${d.fecha}: ${n(d.vistas)} vistas`}</title>
          </circle>
        ))}
        {marcas.map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 8}
            textAnchor={
              i === 0 ? "start" : i === dias.length - 1 ? "end" : "middle"
            }
            className="fill-muted-foreground text-[12px]"
          >
            {dias[i].fecha}
          </text>
        ))}
      </svg>
      <details className="text-sm">
        <summary className="w-fit cursor-pointer font-semibold underline">
          Ver los datos en una tabla
        </summary>
        <table className="mt-2 w-full">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium">Día</th>
              <th className="py-1 text-right font-medium">Vistas</th>
            </tr>
          </thead>
          <tbody>
            {dias.map((d) => (
              <tr key={d.fecha} className="border-t border-border">
                <td className="py-1">{d.fecha}</td>
                <td className="py-1 text-right font-semibold">{n(d.vistas)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

/** Dona con la leyenda al lado. */
function Dona({ items }: { items: [string, number][] }) {
  const total = items.reduce((a, [, v]) => a + v, 0)
  const r = 54
  const c = 2 * Math.PI * r
  const antes = items.map((_, i) =>
    items.slice(0, i).reduce((t, [, x]) => t + (x / total) * c, 0)
  )
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg
        viewBox="0 0 140 140"
        role="img"
        aria-label={items.map(([k, v]) => `${k} ${pct(v, total)} %`).join(", ")}
        className="size-36 shrink-0 -rotate-90"
      >
        {items.map(([k, v], i) => {
          const largo = (v / total) * c
          return (
            <circle
              key={k}
              cx="70"
              cy="70"
              r={r}
              fill="none"
              strokeWidth="22"
              strokeDasharray={`${Math.max(0, largo - 2)} ${c}`}
              strokeDashoffset={-antes[i]}
              className={cn("stroke-current", colores[i])}
            />
          )
        })}
      </svg>
      <ul className="flex flex-col gap-2">
        {items.map(([k, v], i) => (
          <li key={k} className="flex items-center gap-2.5">
            <i
              aria-hidden
              className={cn("size-3 rounded-sm bg-current", colores[i])}
            />
            <span>{k}</span>
            <b className="ml-auto pl-4">{pct(v, total)} %</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Columnas por día de la semana. */
function Columnas({ items }: { items: [string, number][] }) {
  const max = Math.max(1, ...items.map(([, v]) => v))
  const mejor = items.reduce((a, b) => (b[1] > a[1] ? b : a))
  return (
    <ul
      aria-label="Vistas por día de la semana"
      className="grid h-44 grid-cols-7 items-end gap-2"
    >
      {items.map(([k, v]) => (
        <li
          key={k}
          className="flex h-full flex-col items-center justify-end gap-1.5"
        >
          <span className="text-sm font-semibold">{n(v)}</span>
          <div
            className={cn(
              "w-full rounded-t-md bg-current",
              k === mejor[0] ? "text-primary" : "text-muted-foreground/45"
            )}
            style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
          />
          <span className="text-sm text-muted-foreground">{k}</span>
        </li>
      ))}
    </ul>
  )
}

export function MetricasPublicacion({
  e,
  precio,
  proyecto,
  conOfertas,
}: {
  e: Metricas
  precio: number
  proyecto: boolean
  /** Muestra quién ofertó y cuánto. */
  conOfertas: boolean
}) {
  const [rango, setRango] = useState<7 | 30 | 0>(e.dias.length > 30 ? 30 : 0)
  const dias = rango && e.dias.length > rango ? e.dias.slice(-rango) : e.dias
  const embudo: [string, number][] = [
    ["Vieron la publicación", e.vistas],
    ["Pidieron una visita", e.visitas.pedidas],
    ["Hicieron una oferta", e.ofertas],
  ]
  const rangos = (
    [
      [7, "Últimos 7 días"],
      [30, "Últimos 30 días"],
      [0, "Desde que se publicó"],
    ] as const
  ).filter(([v]) => !v || e.dias.length > v)

  return (
    <>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(
          [
            ["Vistas", e.vistas],
            ["Personas distintas", e.unicos],
            ["Visitas pedidas", e.visitas.pedidas],
            ["Ofertas", e.ofertas],
          ] as const
        ).map(([titulo, valor]) => (
          <Card key={titulo} className="gap-0.5 p-5">
            <dt className="text-sm text-muted-foreground">{titulo}</dt>
            <dd className="text-[28px] leading-tight font-semibold">
              {n(valor)}
            </dd>
          </Card>
        ))}
      </dl>

      <Tarjeta
        titulo="Vistas por día"
        texto={`Cuántas veces abrieron el ${proyecto ? "proyecto" : "usado"} cada día.`}
      >
        {rangos.length > 1 && (
          <div
            role="group"
            aria-label="Periodo"
            className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1"
          >
            {rangos.map(([v, t]) => (
              <button
                key={v}
                type="button"
                aria-pressed={rango === v}
                onClick={() => setRango(v)}
                className={cn(
                  "cursor-pointer rounded-md px-3 py-1.5 text-sm font-semibold",
                  rango === v
                    ? "bg-background shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <Linea dias={dias} />
      </Tarjeta>

      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta
          titulo="Del interés a la oferta"
          texto={`De cada 100 personas que lo vieron, ${e.conversion.toFixed(1).replace(".", ",")} hicieron una oferta.`}
        >
          <Barras items={embudo} total={e.vistas} />
        </Tarjeta>

        <Tarjeta
          titulo="De dónde llegan"
          texto="Cómo encontraron la publicación."
        >
          <Barras items={e.origen} total={e.vistas} />
        </Tarjeta>

        <Tarjeta
          titulo="Desde qué aparato"
          texto="Con qué dispositivo la abrieron."
        >
          <Dona items={e.dispositivo} />
        </Tarjeta>

        <Tarjeta
          titulo="Qué días la ven más"
          texto="Vistas según el día de la semana."
        >
          <Columnas items={e.porSemana} />
        </Tarjeta>

        <Tarjeta titulo="Visitas" texto="Cómo van las visitas que pidieron.">
          <Barras
            total={e.visitas.pedidas}
            items={[
              ["Confirmadas", e.visitas.confirmadas],
              ["Realizadas", e.visitas.realizadas],
              ["Canceladas", e.visitas.canceladas],
            ]}
          />
        </Tarjeta>

        {conOfertas && (
          <Tarjeta
            titulo="Ofertas frente al precio"
            texto={`Cada oferta comparada con el precio publicado (${pesos(precio)}).`}
          >
            {e.ofertasVsPrecio.length === 0 ? (
              <p className="text-muted-foreground">Todavía no hay ofertas.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {e.ofertasVsPrecio.map((o) => (
                  <li key={o.id} className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span>{o.quien}</span>
                      <b>
                        {pesos(o.monto)}{" "}
                        <span className="font-normal text-muted-foreground">
                          · {Math.round(o.pct)} % del precio
                        </span>
                      </b>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-success"
                        style={{ width: `${Math.min(100, o.pct)}%` }}
                      />
                      <i
                        aria-hidden
                        className="absolute -top-1 right-0 h-[18px] w-0.5 bg-foreground"
                      />
                    </div>
                  </li>
                ))}
                <li className="text-sm text-muted-foreground">
                  La marca negra es el 100 % del precio publicado.
                </li>
              </ul>
            )}
          </Tarjeta>
        )}
      </div>
    </>
  )
}
