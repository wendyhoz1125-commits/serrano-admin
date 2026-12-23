"use client"

/* Un día con sus tramos de horas: horario de visitas y agenda del fotógrafo. */
import { Plus, X } from "lucide-react"

import { Casilla } from "@/components/panel/campo"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/input"
import { Tip } from "@/components/ui/tooltip"
import type { Tramo } from "@/lib/configuracion"
import { errorDe, horaCorta } from "@/lib/sesiones"

const HORAS = Array.from(
  { length: 13 },
  (_, n) => `${String(n + 7).padStart(2, "0")}:00`
)

export function DiaTramos({
  nombre,
  tramos,
  edita,
  onChange,
}: {
  nombre: string
  tramos: Tramo[]
  edita: boolean
  onChange: (t: Tramo[]) => void
}) {
  const error = errorDe(tramos)
  const hora = (n: number, cual: keyof Tramo) => (
    <Select
      aria-label={`${nombre}, tramo ${n + 1}, ${cual === "inicio" ? "desde" : "hasta"}`}
      className="w-[7.25rem]"
      disabled={!edita}
      value={tramos[n][cual]}
      onChange={(e) =>
        onChange(
          tramos.map((t, k) => (k === n ? { ...t, [cual]: e.target.value } : t))
        )
      }
    >
      {HORAS.map((h) => (
        <option key={h} value={h}>
          {horaCorta(h)}
        </option>
      ))}
    </Select>
  )
  /* El tramo nuevo empieza donde termina el último, si cabe. */
  const ultimo = tramos.at(-1)?.fin
  const siguiente = HORAS.indexOf(ultimo ?? "") + 1
  return (
    <li className="relative flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
      <div className="w-24">
        <Casilla
          label={nombre}
          checked={tramos.length > 0}
          disabled={!edita}
          onChange={(si) =>
            onChange(si ? [{ inicio: "09:00", fin: "12:00" }] : [])
          }
        />
      </div>
      <div className="flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-x-2 gap-y-1.5">
        {!tramos.length && (
          <span className="flex min-h-7 items-center text-muted-foreground">
            Cerrado
          </span>
        )}
        {tramos.map((_, n) => (
          <div key={n} className="flex items-center gap-1.5">
            {hora(n, "inicio")}
            <span>a</span>
            {hora(n, "fin")}
            {edita && (
              <Tip label="Quitar tramo">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Quitar el tramo ${n + 1} del ${nombre.toLowerCase()}`}
                  onClick={() => onChange(tramos.filter((_, k) => k !== n))}
                >
                  <X aria-hidden />
                </Button>
              </Tip>
            )}
          </div>
        ))}
        {error && (
          <p
            role="alert"
            className="order-last w-full text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {edita && tramos.length > 0 && siguiente < HORAS.length && (
          <Tip label="Añadir tramo">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="max-sm:absolute max-sm:top-1 max-sm:right-0"
              aria-label={`Añadir tramo al ${nombre.toLowerCase()}`}
              onClick={() =>
                onChange([
                  ...tramos,
                  {
                    inicio: HORAS[Math.min(siguiente, HORAS.length - 2)],
                    fin: HORAS[Math.min(siguiente + 2, HORAS.length - 1)],
                  },
                ])
              }
            >
              <Plus aria-hidden />
            </Button>
          </Tip>
        )}
      </div>
    </li>
  )
}
