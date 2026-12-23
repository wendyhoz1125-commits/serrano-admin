"use client"

/* Un día con sus tramos de horas: horario de visitas y agenda del fotógrafo. */
import { Casilla } from "@/components/panel/campo"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/input"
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
      className="w-32"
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
    <li className="flex flex-wrap gap-x-6 gap-y-2 py-3">
      <div className="w-32">
        <Casilla
          label={nombre}
          checked={tramos.length > 0}
          disabled={!edita}
          onChange={(si) =>
            onChange(si ? [{ inicio: "09:00", fin: "12:00" }] : [])
          }
        />
      </div>
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-2">
        {!tramos.length && (
          <span className="flex min-h-7 items-center text-muted-foreground">
            Cerrado
          </span>
        )}
        {tramos.map((_, n) => (
          <div key={n} className="flex flex-wrap items-center gap-2">
            {hora(n, "inicio")}
            <span>a</span>
            {hora(n, "fin")}
            {edita && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Quitar el tramo ${n + 1} del ${nombre.toLowerCase()}`}
                onClick={() => onChange(tramos.filter((_, k) => k !== n))}
              >
                Quitar
              </Button>
            )}
          </div>
        ))}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {edita && tramos.length > 0 && siguiente < HORAS.length && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="self-start px-0"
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
            Añadir tramo
          </Button>
        )}
      </div>
    </li>
  )
}
