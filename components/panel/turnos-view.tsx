"use client"

import { CalendarClock, Search, SearchX } from "lucide-react"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { EditorTurnos } from "@/components/panel/turnos-editor"
import { UsuariosTabs } from "@/components/panel/usuarios-tabs"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Input, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { sedes } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import {
  DIAS,
  hora12,
  listaDias,
  porHora,
  rango,
  rangoCorto,
  turnos,
  type Cuadro,
  type Franja,
} from "@/lib/turnos"
import { nombreCompleto, usuarios, type Usuario } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

type Ver = "todo" | "turno" | "guardia"

const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

export function TurnosView() {
  const { puede } = useSesion()
  const cuadro = turnos.useValor()
  const equipo = usuarios.useValor()
  const listaSedes = sedes.useValor()
  const [texto, setTexto] = useState("")
  const [sede, setSede] = useState("")
  const [ver, setVer] = useState<Ver>("todo")
  /* Id de la persona que se edita, o "" mientras se elige. */
  const [editando, setEditando] = useState<string | null>(null)
  const [aviso, setAviso] = useState("")
  const definir = puede("definir-turnos-y-guardias")

  if (!definir && !puede("ver-la-lista-de-usuarios"))
    return <SinPermiso seccion="Usuarios y permisos" />

  const disponibles = equipo.filter((u) => u.estado !== "Inactivo")
  const conTurnos = disponibles.filter((u) => cuadro[u.id]?.length)
  const sinTurnos = disponibles.filter((u) => !cuadro[u.id]?.length)
  const filas = conTurnos.filter(
    (u) =>
      normal(nombreCompleto(u)).includes(normal(texto.trim())) &&
      (!sede || u.sede === sede) &&
      (ver !== "guardia" || cuadro[u.id].some((f) => f.tipo === "guardia"))
  )
  const persona = equipo.find((u) => u.id === editando)

  const anadir = definir && (
    <Button onClick={() => setEditando("")}>Añadir turnos</Button>
  )

  function guardar(u: Usuario, franjas: Franja[]) {
    const nuevo: Cuadro = { ...turnos.leer(), [u.id]: franjas }
    if (!franjas.length) delete nuevo[u.id]
    turnos.guardar(nuevo)
    setAviso(
      franjas.length
        ? `Guardamos los turnos de ${nombreCompleto(u)}.`
        : `${nombreCompleto(u)} quedó sin turnos.`
    )
    setEditando(null)
  }

  return (
    <>
      <PageHead
        title="Usuarios"
        subtitle="Cuadro semanal: se repite cada semana hasta que lo cambies."
        actions={conTurnos.length > 0 && anadir}
      />
      <UsuariosTabs actual="/usuarios/turnos" />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      {conTurnos.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nadie tiene turnos todavía"
          actions={anadir}
        >
          Con los turnos la plataforma avisa si agendas fuera de horario y sabe
          quién está de guardia.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap gap-2.5">
            <div className="relative min-w-60 flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Buscar persona"
                placeholder="Buscar persona"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-50">
              <Select
                aria-label="Sede"
                value={sede}
                onChange={(e) => setSede(e.target.value)}
              >
                <option value="">Todas las sedes</option>
                {listaSedes
                  .filter((s) => s.activa)
                  .map((s) => (
                    <option key={s.id} value={s.nombre}>
                      {s.nombre}
                    </option>
                  ))}
              </Select>
            </div>
            <div className="w-full sm:w-50">
              <Select
                aria-label="Ver"
                value={ver}
                onChange={(e) => setVer(e.target.value as Ver)}
              >
                <option value="todo">Turnos y guardias</option>
                <option value="turno">Solo turnos</option>
                <option value="guardia">Solo guardias</option>
              </Select>
            </div>
          </div>

          {filas.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No encontramos turnos con esos filtros"
              actions={
                <Button
                  variant="outline"
                  onClick={() => {
                    setTexto("")
                    setSede("")
                    setVer("todo")
                  }}
                >
                  Quitar filtros
                </Button>
              }
            >
              Prueba con otro nombre o quita los filtros.
            </EmptyState>
          ) : (
            <Table label="Cuadro semanal de turnos">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-3.5">Persona</TableHead>
                  {DIAS.map((d) => (
                    <TableHead key={d} className="text-center">
                      <abbr title={d} className="no-underline">
                        {d.slice(0, 3)}
                      </abbr>
                    </TableHead>
                  ))}
                  {definir && (
                    <TableHead>
                      <span className="sr-only">Acciones</span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="pl-3.5">
                      <b className="block">{nombreCompleto(u)}</b>
                      <span className="text-xs text-muted-foreground">
                        {u.sede}
                      </span>
                    </TableCell>
                    {DIAS.map((d, dia) => (
                      <TableCell key={d} className="px-1 whitespace-normal">
                        <Dia
                          franjas={cuadro[u.id]
                            .filter((f) => f.dia === dia)
                            .sort(porHora)}
                          ver={ver}
                        />
                      </TableCell>
                    ))}
                    {definir && (
                      <TableCell className="pr-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Editar los turnos de ${nombreCompleto(u)}`}
                          onClick={() => setEditando(u.id)}
                        >
                          Editar
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Guardias personas={conTurnos} cuadro={cuadro} />
            <Card className="gap-3.5 p-6">
              <h2 className="text-[22px]">Para qué sirven</h2>
              <p className="text-muted-foreground">
                Quien está de guardia recibe los contactos que llegan fuera de
                horario.
              </p>
              <p className="text-muted-foreground">
                Si agendas una cita fuera del turno de la persona, verás un
                aviso. Puedes guardarla de todas formas.
              </p>
            </Card>
          </div>
        </>
      )}

      <Dialog
        open={editando !== null}
        onOpenChange={(abierto) => !abierto && setEditando(null)}
        disablePointerDismissal
      >
        {editando !== null &&
          (persona ? (
            <DialogContent
              key={persona.id}
              className="max-w-[920px]"
              title={`Turnos de ${nombreCompleto(persona)}`}
              description={`${persona.sede}. El cuadro se repite cada semana.`}
            >
              <EditorTurnos
                iniciales={cuadro[persona.id] ?? []}
                onGuardar={(franjas) => guardar(persona, franjas)}
              />
            </DialogContent>
          ) : (
            <DialogContent
              key="elegir"
              title="Añadir turnos"
              description={
                sinTurnos.length
                  ? "Elige a quién le vas a poner turnos."
                  : "Todas las personas ya tienen turnos. Usa «Editar» en su fila para cambiarlos."
              }
            >
              <Elegir personas={sinTurnos} onElegir={setEditando} />
            </DialogContent>
          ))}
      </Dialog>
    </>
  )
}

/** Franjas de un día en el cuadro. */
function Dia({ franjas, ver }: { franjas: Franja[]; ver: Ver }) {
  const visibles = franjas.filter((f) => ver === "todo" || f.tipo === ver)
  if (!visibles.length)
    return (
      <span className="block text-center text-xs text-muted-foreground">
        {franjas.length === 0 ? (
          "Descansa"
        ) : (
          <>
            <span aria-hidden>—</span>
            <span className="sr-only">
              {ver === "guardia" ? "Sin guardia" : "Sin turno"}
            </span>
          </>
        )}
      </span>
    )
  return (
    <span className="flex flex-col gap-1">
      {visibles.map((f) => (
        <span
          key={`${f.tipo}-${f.inicio}`}
          className={cn(
            "block rounded-md px-1 py-0.5 text-center text-xs",
            f.tipo === "turno"
              ? "bg-muted whitespace-nowrap"
              : "bg-info-soft font-semibold text-info"
          )}
        >
          {f.tipo === "guardia" && <span className="block">Guardia</span>}
          <span aria-hidden className="whitespace-nowrap">
            {rangoCorto(f)}
          </span>
          <span className="sr-only">
            {hora12(f.inicio)} a {hora12(f.fin)}
          </span>
        </span>
      ))}
    </span>
  )
}

/** Resumen de quién está de guardia y qué días quedan sin nadie. */
function Guardias({
  personas,
  cuadro,
}: {
  personas: Usuario[]
  cuadro: Cuadro
}) {
  const grupos = new Map<
    string,
    { persona: Usuario; franja: Franja; dias: number[] }
  >()
  const todas = personas
    .flatMap((persona) =>
      cuadro[persona.id]
        .filter((f) => f.tipo === "guardia")
        .map((franja) => ({ persona, franja }))
    )
    .sort((a, b) => porHora(a.franja, b.franja))
  for (const { persona, franja } of todas) {
    const clave = `${persona.id}|${franja.inicio}|${franja.fin}`
    const grupo = grupos.get(clave)
    if (grupo) grupo.dias.push(franja.dia)
    else grupos.set(clave, { persona, franja, dias: [franja.dia] })
  }
  const libres = DIAS.map((_, i) => i).filter(
    (dia) => !todas.some((x) => x.franja.dia === dia)
  )

  return (
    <Card className="gap-3.5 p-6">
      <h2 className="text-[22px]">Guardias</h2>
      <ul className="flex flex-col divide-y divide-border">
        {[...grupos.entries()].map(([clave, g]) => (
          <li
            key={clave}
            className="flex items-center justify-between gap-3 py-3"
          >
            <span>
              <span className="block font-semibold">{listaDias(g.dias)}</span>
              <span className="text-muted-foreground">
                {rango(g.franja.inicio, g.franja.fin)}
              </span>
            </span>
            <b>{nombreCompleto(g.persona)}</b>
          </li>
        ))}
        {libres.length > 0 && (
          <li className="flex items-center justify-between gap-3 py-3">
            <span>
              <span className="block font-semibold">{listaDias(libres)}</span>
              <span className="text-muted-foreground">
                Sin guardia: lo que llegue fuera de turno queda sin asignar.
              </span>
            </span>
            <Badge variant="info">Revisar</Badge>
          </li>
        )}
      </ul>
    </Card>
  )
}

function Elegir({
  personas,
  onElegir,
}: {
  personas: Usuario[]
  onElegir: (id: string) => void
}) {
  const [id, setId] = useState(personas[0]?.id ?? "")
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (id) onElegir(id)
      }}
      className="flex flex-col gap-4"
    >
      {personas.length > 0 && (
        <Field>
          <Label htmlFor="turnos-persona">Persona</Label>
          <Select
            id="turnos-persona"
            value={id}
            onChange={(e) => setId(e.target.value)}
          >
            {personas.map((u) => (
              <option key={u.id} value={u.id}>
                {nombreCompleto(u)}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          {personas.length ? "Cancelar" : "Entendido"}
        </DialogClose>
        {personas.length > 0 && <Button type="submit">Continuar</Button>}
      </DialogFooter>
    </form>
  )
}
