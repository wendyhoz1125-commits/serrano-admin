"use client"

import { Plus, X } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { DialogClose, DialogFooter } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  DIAS,
  porHora,
  revisarDia,
  type Franja,
  type TipoFranja,
} from "@/lib/turnos"
import { cn } from "@/lib/utils"

type Fila = Franja & { clave: number }

const propuestas: Record<TipoFranja, [string, string][]> = {
  turno: [
    ["08:00", "12:00"],
    ["14:00", "18:00"],
  ],
  guardia: [["18:00", "22:00"]],
}

/* Sin el icono del reloj para que quepa «08:00 a. m.». */
const hora =
  "h-7 w-28 bg-card px-2 [&::-webkit-calendar-picker-indicator]:hidden"

let siguiente = 0
const conClave = (f: Franja): Fila => ({ ...f, clave: ++siguiente })

/** Edita la semana de una persona. */
export function EditorTurnos({
  iniciales,
  onGuardar,
}: {
  iniciales: Franja[]
  onGuardar: (franjas: Franja[]) => void
}) {
  const [filas, setFilas] = useState(() =>
    [...iniciales].sort(porHora).map(conClave)
  )
  const [errores, setErrores] = useState<string[]>([])

  const delDia = (dia: number) => filas.filter((f) => f.dia === dia)

  function anadir(dia: number, tipo: TipoFranja) {
    /* Propone un horario libre; si no hay, la deja en blanco. */
    const libre = propuestas[tipo].find(([inicio, fin]) =>
      delDia(dia).every((f) => fin <= f.inicio || inicio >= f.fin)
    )
    const [inicio, fin] = libre ?? ["", ""]
    setFilas((x) => [...x, conClave({ dia, tipo, inicio, fin })])
  }

  function cambiar(clave: number, campo: "inicio" | "fin", valor: string) {
    setFilas((x) =>
      x.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f))
    )
  }

  /* Copia los turnos del lunes; las guardias de cada día se conservan. */
  function copiarLunes() {
    const lunes = delDia(0).filter((f) => f.tipo === "turno")
    setFilas((x) => [
      ...x.filter((f) => f.dia < 1 || f.dia > 4 || f.tipo === "guardia"),
      ...[1, 2, 3, 4].flatMap((dia) =>
        lunes.map((f) => conClave({ ...f, dia }))
      ),
    ])
    setErrores([])
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const nuevos = DIAS.map((_, dia) => revisarDia(delDia(dia)))
    setErrores(nuevos)
    if (nuevos.some(Boolean)) return
    onGuardar(
      filas
        .map(({ dia, tipo, inicio, fin }) => ({ dia, tipo, inicio, fin }))
        .sort(porHora)
    )
  }

  return (
    <form noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <div className="flex flex-col">
        {DIAS.map((nombre, dia) => (
          <fieldset
            key={nombre}
            className="border-t border-border py-2"
            aria-describedby={errores[dia] ? `dia-${dia}-error` : undefined}
          >
            <legend className="sr-only">{nombre}</legend>
            <div className="grid items-start gap-x-3 gap-y-1 sm:grid-cols-[96px_minmax(0,1fr)]">
              <b aria-hidden className="leading-9">
                {nombre}
              </b>
              <div className="flex flex-wrap items-center gap-2">
                {delDia(dia).map((f) => {
                  const que = f.tipo === "turno" ? "Turno" : "Guardia"
                  return (
                    <div
                      key={f.clave}
                      className={cn(
                        "flex flex-wrap items-center gap-1.5 rounded-lg py-1 pr-1 pl-2 text-xs",
                        f.tipo === "turno"
                          ? "bg-muted"
                          : "bg-info-soft text-info"
                      )}
                    >
                      {/* En móvil va en su línea para que la «×» no salte. */}
                      <span className="w-full font-semibold sm:w-auto sm:min-w-11">
                        {que}
                      </span>
                      <Input
                        type="time"
                        aria-label={`${que} del ${nombre.toLowerCase()}: empieza`}
                        aria-invalid={!!errores[dia]}
                        value={f.inicio}
                        onChange={(e) =>
                          cambiar(f.clave, "inicio", e.target.value)
                        }
                        className={hora}
                      />
                      <span aria-hidden>a</span>
                      <Input
                        type="time"
                        aria-label={`${que} del ${nombre.toLowerCase()}: termina`}
                        aria-invalid={!!errores[dia]}
                        value={f.fin}
                        onChange={(e) =>
                          cambiar(f.clave, "fin", e.target.value)
                        }
                        className={hora}
                      />
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Quitar ${que.toLowerCase()} del ${nombre.toLowerCase()}`}
                        onClick={() =>
                          setFilas((x) => x.filter((y) => y.clave !== f.clave))
                        }
                      >
                        <X aria-hidden />
                      </Button>
                    </div>
                  )
                })}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Añadir franja el ${nombre.toLowerCase()}`}
                      />
                    }
                  >
                    <Plus aria-hidden />
                    Franja
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-36">
                    <DropdownMenuItem onClick={() => anadir(dia, "turno")}>
                      Turno
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => anadir(dia, "guardia")}>
                      Guardia
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {errores[dia] && (
                  <p
                    id={`dia-${dia}-error`}
                    role="alert"
                    className="w-full text-sm text-destructive"
                  >
                    {errores[dia]}
                  </p>
                )}
              </div>
            </div>
          </fieldset>
        ))}
      </div>
      <DialogFooter className="sm:items-center">
        <Button
          variant="ghost"
          size="sm"
          className="sm:mr-auto"
          disabled={!delDia(0).some((f) => f.tipo === "turno")}
          onClick={copiarLunes}
        >
          Copiar el lunes a martes–viernes
        </Button>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button type="submit">Guardar cuadro</Button>
      </DialogFooter>
    </form>
  )
}
