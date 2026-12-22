"use client"

/* Cuándo se pueden pedir visitas desde la web y el chat. */
import Link from "next/link"
import { useState } from "react"

import { Campo, Casilla } from "@/components/panel/campo"
import {
  Alternar,
  FormularioConfig,
  Nota,
  useGuardarConfig,
  type Cambio,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Select } from "@/components/ui/input"
import { visitas, type Visita } from "@/lib/casos"
import type { Horarios as Datos, Tramo } from "@/lib/configuracion"
import { DIAS, horaCorta } from "@/lib/sesiones"

const HORAS = Array.from(
  { length: 13 },
  (_, n) => `${String(n + 7).padStart(2, "0")}:00`
)
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
const aHora = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`

const textoTramos = (t: Tramo[]) =>
  t.length
    ? t.map((x) => `${horaCorta(x.inicio)} a ${horaCorta(x.fin)}`).join(" y ")
    : "Cerrado"
const textoAntelacion = (h: Datos) =>
  h.segunEstado
    ? `Publicado ${h.antelacion.publicado} h, apartado ${h.antelacion.apartado} h`
    : `${h.antelacion.todos} h para todos`

/** El error de un día, si lo hay. */
function errorDe(tramos: Tramo[]) {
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

/** Las horas que ofrece la web en un día. */
const horasDe = (tramos: Tramo[], duracion: number) =>
  tramos.flatMap((t) => {
    const horas: string[] = []
    for (
      let m = minutos(t.inicio);
      m + duracion <= minutos(t.fin);
      m += duracion
    )
      horas.push(horaCorta(aHora(m)))
    return horas
  })

/* «3:00 p. m.» → minutos del día. */
function minutosDe(hora: string) {
  const [, h, m, p] = hora.match(/(\d+):(\d+)\s*(\w)/) ?? []
  return ((Number(h) % 12) + (p === "p" ? 12 : 0)) * 60 + Number(m)
}
const fechaDe = (v: Visita) => {
  if (v.fecha) return new Date(`${v.fecha}T00:00`)
  const d = new Date()
  d.setDate(d.getDate() + v.dia)
  return d
}
const cabe = (h: Datos, v: Visita) => {
  const m = minutosDe(v.hora)
  return h.dias[fechaDe(v).getDay()].some(
    (t) => m >= minutos(t.inicio) && m < minutos(t.fin)
  )
}

export function Horarios(p: Pestana) {
  return <Formulario key={JSON.stringify(p.config.horarios)} {...p} />
}

function Formulario({ config, edita, onListo }: Pestana) {
  const antes = config.horarios
  const guardarConfig = useGuardarConfig()
  const agendadas = visitas.useValor()
  const [d, setD] = useState(antes)
  /* Motivo ya escrito, mientras se confirma que hay visitas por fuera. */
  const [porConfirmar, setPorConfirmar] = useState<string>()
  const [errorFinal, setErrorFinal] = useState<string>()

  const poner = (cambio: Partial<Datos>) => {
    setD({ ...d, ...cambio })
    onListo("")
  }
  const ponerDia = (dia: number, tramos: Tramo[]) =>
    poner({ dias: d.dias.map((t, n) => (n === dia ? tramos : t)) })
  const fuera = agendadas.filter(
    (v) => !v.tipo && v.dia >= 0 && cabe(antes, v) && !cabe(d, v)
  )
  /* El primer día abierto sirve de ejemplo. */
  const muestra = DIAS.find(([n]) => d.dias[n].length)
  const ejemplo = muestra ? horasDe(d.dias[muestra[0]], d.duracion) : []

  function escribir(motivo: string) {
    const error = guardarConfig(
      { horarios: d },
      "Cambió los horarios de visitas",
      [
        ...DIAS.map(([n, nombre]): Cambio => [
          nombre,
          textoTramos(d.dias[n]),
          textoTramos(antes.dias[n]),
        ]),
        ["Antelación", textoAntelacion(d), textoAntelacion(antes)],
        ["Duración de la visita", `${d.duracion} min`, `${antes.duracion} min`],
        [
          "Inmuebles que muestra el asistente",
          `${d.inmuebles}`,
          `${antes.inmuebles}`,
        ],
        ["Horas que propone el asistente", `${d.horas}`, `${antes.horas}`],
      ],
      motivo
    )
    if (!error)
      onListo(
        "Guardamos los horarios. El sitio puede tardar hasta 5 minutos en mostrarlos."
      )
    return error
  }

  function guardar(motivo: string) {
    if (!d.dias.some((t) => t.length)) return "Deja al menos un día abierto."
    if (d.dias.some(errorDe)) return "Revisa los tramos marcados."
    const dentro = (n: number, min: number, max: number) =>
      Number.isInteger(n) && n >= min && n <= max
    if (!Object.values(d.antelacion).every((n) => dentro(n, 1, 168)))
      return "La antelación va de 1 a 168 horas."
    if (!dentro(d.duracion, 15, 180))
      return "La visita dura entre 15 y 180 minutos."
    if (!ejemplo.length)
      return "Con esa duración no cabe ninguna visita en los tramos."
    if (!dentro(d.inmuebles, 1, 6) || !dentro(d.horas, 1, 6))
      return "El asistente propone entre 1 y 6 inmuebles y horas."
    if (fuera.length) return void setPorConfirmar(motivo)
    return escribir(motivo)
  }

  const numero = (
    id: string,
    label: string,
    valor: number,
    onChange: (n: number) => void,
    ayuda?: string
  ) => (
    <Campo
      id={id}
      label={label}
      type="number"
      min={1}
      ayuda={ayuda}
      value={valor || ""}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  )
  const antelacion = (cambio: Partial<Datos["antelacion"]>) =>
    poner({ antelacion: { ...d.antelacion, ...cambio } })

  return (
    <>
      <FormularioConfig
        edita={edita}
        cambiado={JSON.stringify(d) !== JSON.stringify(antes)}
        onGuardar={guardar}
        onDescartar={() => setD(antes)}
      >
        <Nota>
          La web solo ofrece las horas que estén en este horario y libres en la
          agenda de quien atiende. Aplica al formulario de visita y al chat del
          asistente.
        </Nota>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">Horario de visitas</h2>
            <p className="text-muted-foreground">
              Un día puede tener varios tramos. Lo que queda entre ellos no se
              ofrece.
            </p>
            <ul className="flex flex-col divide-y">
              {DIAS.map(([n, nombre]) => (
                <Dia
                  key={n}
                  nombre={nombre}
                  tramos={d.dias[n]}
                  edita={edita}
                  onChange={(t) => ponerDia(n, t)}
                />
              ))}
            </ul>
          </Card>
          <div className="flex flex-col gap-5">
            <Card className="gap-4 p-5">
              <h2 className="text-[22px]">Antelación</h2>
              <p className="text-muted-foreground">
                Con cuánto tiempo se puede pedir una visita.
              </p>
              <Alternar
                label="Antelación"
                valor={d.segunEstado ? "estado" : "igual"}
                opciones={[
                  ["igual", "Igual para todos"],
                  ["estado", "Según el estado"],
                ]}
                onChange={(v) => poner({ segunEstado: v === "estado" })}
              />
              {d.segunEstado ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {numero(
                    "publicado",
                    "Publicado (horas)",
                    d.antelacion.publicado,
                    (publicado) => antelacion({ publicado })
                  )}
                  {numero(
                    "apartado",
                    "Apartado (horas)",
                    d.antelacion.apartado,
                    (apartado) => antelacion({ apartado })
                  )}
                </div>
              ) : (
                numero(
                  "todos",
                  "Horas de antelación",
                  d.antelacion.todos,
                  (todos) => antelacion({ todos }),
                  "Con 24, quien entra hoy a las 3:00 p. m. puede pedir desde mañana a esa hora."
                )
              )}
            </Card>
            <Card className="gap-4 p-5">
              <h2 className="text-[22px]">Duración de cada visita</h2>
              {numero(
                "duracion",
                "Minutos",
                d.duracion,
                (duracion) => poner({ duracion }),
                muestra && ejemplo.length && d.duracion >= 15
                  ? `Un ${muestra[1].toLowerCase()} la web ofrece: ${ejemplo.join(", ")}`
                  : undefined
              )}
            </Card>
            <Card className="gap-4 p-5">
              <h2 className="text-[22px]">Lo que propone el asistente</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {numero(
                  "inmuebles",
                  "Inmuebles que muestra",
                  d.inmuebles,
                  (inmuebles) => poner({ inmuebles })
                )}
                {numero("horas", "Horas que propone", d.horas, (horas) =>
                  poner({ horas })
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Pocas y concretas: «¿Te sirve mañana a las 2:00 o a las 3:30?».
              </p>
            </Card>
          </div>
        </div>
      </FormularioConfig>

      <Dialog
        open={porConfirmar !== undefined}
        onOpenChange={(abierto) => !abierto && setPorConfirmar(undefined)}
      >
        {porConfirmar !== undefined && (
          <DialogContent
            title={
              fuera.length === 1
                ? "Hay 1 visita fuera del horario nuevo"
                : `Hay ${fuera.length} visitas fuera del horario nuevo`
            }
            description="Las visitas no se cancelan. La web deja de ofrecer esas horas desde que guardes."
          >
            <ul className="flex max-h-72 flex-col divide-y overflow-y-auto">
              {fuera.map((v) => (
                <li key={v.id} className="py-2.5">
                  <b className="block first-letter:uppercase">
                    {fechaDe(v).toLocaleDateString("es-CO", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                    , {v.hora}
                  </b>
                  <span className="text-muted-foreground">
                    {v.inmueble} · {v.cliente}
                  </span>
                </li>
              ))}
            </ul>
            {errorFinal && (
              <p role="alert" className="text-sm text-destructive">
                {errorFinal}
              </p>
            )}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Volver
              </DialogClose>
              <Link
                href="/agenda"
                className={buttonVariants({ variant: "outline" })}
              >
                Ver en la agenda
              </Link>
              <Button
                onClick={() => {
                  const error = escribir(porConfirmar)
                  setErrorFinal(error)
                  if (!error) setPorConfirmar(undefined)
                }}
              >
                Guardar horarios
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}

function Dia({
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
