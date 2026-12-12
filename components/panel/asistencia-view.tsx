"use client"

import { CalendarX } from "lucide-react"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { MapaEquipo, MapaLugar } from "@/components/panel/mapa"
import { PageHead } from "@/components/panel/page-head"
import { PersonaAvatar } from "@/components/panel/persona-avatar"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { UsuariosTabs } from "@/components/panel/usuarios-tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAhora } from "@/lib/ahora"
import {
  aCsv,
  conEjemplos,
  diaCorto,
  diaSemana,
  entradaDeTurno,
  estadoDe,
  fechaDe,
  fechaLarga,
  marcas,
  minutosTarde,
  registros,
  sumarDias,
  type Registro,
} from "@/lib/asistencia"
import { sedes } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import {
  aLas,
  DIAS,
  hora12,
  porHora,
  rango,
  turnos,
  type Cuadro,
} from "@/lib/turnos"
import { nombreCompleto, usuarios, type Usuario } from "@/lib/usuarios"

const POR_PAGINA = 10

export function AsistenciaView() {
  const { puede } = useSesion()
  const ahora = useAhora()
  const hoy = fechaDe(ahora)
  const equipo = usuarios.useValor()
  const cuadro = turnos.useValor()
  const listaSedes = sedes.useValor()
  const lista = conEjemplos(marcas.useValor(), ahora)
  const [desde, setDesde] = useState(() => sumarDias(fechaDe(new Date()), -6))
  const [hasta, setHasta] = useState(() => fechaDe(new Date()))
  const [sede, setSede] = useState("")
  const [quien, setQuien] = useState("")
  const [pagina, setPagina] = useState(0)
  const [viendo, setViendo] = useState<Registro | null>(null)

  if (!puede("ver-la-asistencia-de-todo-el-equipo"))
    return <SinPermiso seccion="Usuarios y permisos" />

  /* Entran quienes pueden marcar y quienes ya marcaron alguna vez. */
  const conMarcas = new Set(lista.map((m) => m.usuario))
  const posibles = equipo.filter(
    (u) => u.estado === "Activo" || conMarcas.has(u.id)
  )
  const personas = posibles.filter(
    (u) => (!sede || u.sede === sede) && (!quien || u.id === quien)
  )

  const error =
    !desde || !hasta
      ? "Elige la fecha inicial y la final."
      : desde > hasta
        ? "La fecha inicial no puede ser posterior a la final."
        : ""
  const filas = error
    ? []
    : registros({ personas, cuadro, lista, desde, hasta, ahora })
  const hayMarcas = filas.some((r) => r.marca)
  const paginas = Math.max(1, Math.ceil(filas.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const visibles = filas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA)
  const treinta = sumarDias(hoy, -29)
  const yaTreinta = desde <= treinta && hasta >= hoy

  /** Cualquier cambio de filtro vuelve a la primera página. */
  function filtrar<T>(cambiar: (v: T) => void, valor: T) {
    cambiar(valor)
    setPagina(0)
  }

  function descargar() {
    const enlace = document.createElement("a")
    enlace.href = URL.createObjectURL(
      /* La marca inicial hace que Excel lea bien las tildes. */
      new Blob(["\uFEFF", aCsv(filas)], { type: "text/csv;charset=utf-8" })
    )
    enlace.download = `asistencia-${desde}-a-${hasta}.csv`
    enlace.click()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
  }

  const dia = (fecha: string) =>
    fecha === hoy
      ? "Hoy"
      : fecha === sumarDias(hoy, -1)
        ? "Ayer"
        : diaCorto(fecha, hoy)

  return (
    <>
      <PageHead
        title="Usuarios"
        subtitle="Quién marcó su entrada, a qué hora y desde dónde."
        actions={
          <Button variant="outline" disabled={!hayMarcas} onClick={descargar}>
            Descargar
          </Button>
        }
      />
      <UsuariosTabs actual="/usuarios/asistencia" />

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {(
            [
              ["desde", "Desde", desde, setDesde],
              ["hasta", "Hasta", hasta, setHasta],
            ] as const
          ).map(([id, texto, valor, cambiar]) => (
            <div key={id} className="flex w-full items-center gap-2 sm:w-auto">
              <Label htmlFor={id} className="w-12 sm:w-auto">
                {texto}
              </Label>
              <Input
                id={id}
                type="date"
                value={valor}
                max={hoy}
                aria-invalid={!!error}
                aria-describedby={error ? "fechas-error" : undefined}
                onChange={(e) => filtrar(cambiar, e.target.value)}
                className="flex-1 sm:w-40 sm:flex-none"
              />
            </div>
          ))}
          <div className="w-full sm:w-48">
            <Select
              aria-label="Sede"
              value={sede}
              onChange={(e) => filtrar(setSede, e.target.value)}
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
          <div className="w-full sm:w-48">
            <Select
              aria-label="Persona"
              value={quien}
              onChange={(e) => filtrar(setQuien, e.target.value)}
            >
              <option value="">Todo el equipo</option>
              {posibles.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompleto(u)}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {error && (
          <p
            id="fechas-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      {error ? null : !hayMarcas ? (
        <EmptyState
          icon={CalendarX}
          title="No hay marcaciones en estas fechas"
          actions={
            yaTreinta && (sede || quien) ? (
              <Button
                onClick={() => {
                  setSede("")
                  filtrar(setQuien, "")
                }}
              >
                Ver todo el equipo
              </Button>
            ) : yaTreinta ? null : (
              <Button
                onClick={() => {
                  setDesde(treinta)
                  filtrar(setHasta, hoy)
                }}
              >
                Ver últimos 30 días
              </Button>
            )
          }
        >
          Cada persona marca su entrada en Mi cuenta → Mi asistencia.
          {!yaTreinta && " Prueba con un periodo más largo."}
        </EmptyState>
      ) : (
        <>
          <Resumen
            personas={personas}
            equipo={equipo}
            cuadro={cuadro}
            deHoy={registros({
              personas,
              cuadro,
              lista,
              desde: hoy,
              hasta: hoy,
              ahora,
            })}
            tarde={filas.filter((r) => minutosTarde(r) > 0).length}
            ahora={ahora}
          />

          <Table label="Historial de asistencia">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-3.5">Persona</TableHead>
                <TableHead>Día</TableHead>
                <TableHead>Turno desde</TableHead>
                <TableHead>Entrada</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Lugar</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibles.map((r) => {
                const estado = estadoDe(r)
                return (
                  <TableRow key={`${r.persona.id}-${r.fecha}`}>
                    <TableCell className="pl-3.5">
                      <span className="flex items-center gap-3">
                        <PersonaAvatar usuario={r.persona} />
                        <span>
                          <b className="block">{nombreCompleto(r.persona)}</b>
                          <span className="text-xs text-muted-foreground">
                            {r.persona.sede}
                          </span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell>{dia(r.fecha)}</TableCell>
                    <TableCell>{r.desde ? hora12(r.desde) : "—"}</TableCell>
                    <TableCell>
                      {r.marca ? hora12(r.marca.hora) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={estado.variante}>{estado.texto}</Badge>
                    </TableCell>
                    <TableCell className="min-w-36 whitespace-normal">
                      {r.marca?.lugar ?? "—"}
                    </TableCell>
                    <TableCell className="pr-3.5 text-right">
                      {r.marca && (
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Ver en el mapa la entrada de ${nombreCompleto(r.persona)}, ${dia(r.fecha)}`}
                          onClick={() => setViendo(r)}
                        >
                          Ver en el mapa
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              Mostrando {visibles.length} de {filas.length}{" "}
              {filas.length === 1 ? "registro" : "registros"}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={actual === 0}
                onClick={() => setPagina(actual - 1)}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={actual >= paginas - 1}
                onClick={() => setPagina(actual + 1)}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog
        open={viendo !== null}
        onOpenChange={(abierto) => !abierto && setViendo(null)}
      >
        {viendo?.marca && (
          <DialogContent
            title={`Entrada de ${nombreCompleto(viendo.persona)}`}
            description={`${fechaLarga(viendo.fecha)}, ${hora12(viendo.marca.hora)} · ${estadoDe(viendo).texto}`}
          >
            <MapaLugar lugar={viendo.marca.lugar} />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cerrar
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}

/** Cifras y mapa del día; las llegadas tarde son de las fechas elegidas. */
function Resumen({
  personas,
  equipo,
  cuadro,
  deHoy,
  tarde,
  ahora,
}: {
  personas: Usuario[]
  equipo: Usuario[]
  cuadro: Cuadro
  deHoy: Registro[]
  tarde: number
  ahora: Date
}) {
  const hoy = fechaDe(ahora)
  const conTurno = personas.filter(
    (u) => u.estado === "Activo" && entradaDeTurno(cuadro, u.id, hoy)
  )
  const marcaron = deHoy.filter(
    (r) => r.marca && conTurno.some((u) => u.id === r.persona.id)
  )
  const faltan = deHoy.filter((r) => !r.marca)
  const primero = faltan[0]
  const guardias = equipo
    .filter((u) => u.estado !== "Inactivo")
    .flatMap((persona) =>
      (cuadro[persona.id] ?? [])
        .filter((f) => f.tipo === "guardia" && f.dia === diaSemana(hoy))
        .map((franja) => ({ persona, franja }))
    )
    .sort((a, b) => porHora(a.franja, b.franja))
  const guardia = guardias[0]
  const nombreDia = DIAS[diaSemana(hoy)].toLowerCase()

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Cifra
          titulo="Marcaron hoy"
          valor={
            conTurno.length ? `${marcaron.length} de ${conTurno.length}` : "—"
          }
          detalle={
            conTurno.length
              ? `Personas con turno el ${nombreDia}`
              : `Nadie tiene turno el ${nombreDia}`
          }
        />
        <Cifra
          titulo="Sin marcar hoy"
          valor={String(faltan.length)}
          detalle={
            !primero
              ? "Nadie pendiente a esta hora"
              : faltan.length > 1
                ? `${nombreCompleto(primero.persona)} y ${faltan.length - 1} más`
                : `${nombreCompleto(primero.persona)}, entraba ${aLas(primero.desde!)}`
          }
        />
        <Cifra
          titulo="Llegadas tarde"
          valor={String(tarde)}
          detalle="En las fechas elegidas"
        />
        <Cifra
          titulo="Guardia de hoy"
          valor={guardia ? nombreCompleto(guardia.persona) : "Nadie"}
          detalle={
            guardia
              ? `${rango(guardia.franja.inicio, guardia.franja.fin)}${
                  guardias.length > 1 ? ` · ${guardias.length - 1} más` : ""
                }`
              : "No hay guardia asignada"
          }
        />
      </div>

      <Card className="gap-3.5 p-6">
        <h2 className="text-[22px]">Dónde marcaron hoy</h2>
        <MapaEquipo
          pines={deHoy.flatMap((r) =>
            r.marca
              ? [
                  {
                    id: r.persona.id,
                    rotulo: `${r.persona.nombre} · ${hora12(r.marca.hora).replace(/ .*/, "")}`,
                    descripcion: `${nombreCompleto(r.persona)}, ${hora12(r.marca.hora)}, ${r.marca.lugar}`,
                    punto: r.marca.punto,
                  },
                ]
              : []
          )}
        />
      </Card>
    </>
  )
}

function Cifra({
  titulo,
  valor,
  detalle,
}: {
  titulo: string
  valor: string
  detalle: string
}) {
  return (
    <Card className="gap-1.5 p-5">
      <h2 className="font-sans text-sm font-normal text-muted-foreground">
        {titulo}
      </h2>
      <p className="text-[28px] leading-tight font-bold">{valor}</p>
      <p className="text-xs text-muted-foreground">{detalle}</p>
    </Card>
  )
}
