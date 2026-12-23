"use client"

/* El embudo: una columna por etapa. Se arrastra una tarjeta o se usa «Mover». */
import Link from "next/link"
import { useState } from "react"

import { Campo, Casilla, MensajeError } from "@/components/panel/campo"
import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MoverEtapa, useEmbudos } from "@/components/panel/cliente-ventanas"
import {
  ClientesCabecera,
  Filtro,
  SinClientes,
} from "@/components/panel/clientes-view"
import {
  VentanaConfig,
  type Cambio,
} from "@/components/panel/configuracion-partes"
import { llano } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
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
  clientes,
  DIAS_SIN_CONTACTO,
  diasSinContacto,
  embudos,
  ETAPAS_CLIENTE,
  haceCuanto,
  moverCliente,
  nombreCliente,
  olvidado,
  permisosClientes,
  ultimoContacto,
  type Cliente,
  type Embudo,
  type EtapaCliente,
} from "@/lib/clientes"
import { anotarAjuste } from "@/lib/historial-ajustes"
import { ADMINISTRADOR, tipos } from "@/lib/permisos"
import { sedeConCiudad, sedes } from "@/lib/sedes"
import { nombreDeSesion, useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const POR_COLUMNA = 5

export function ClientesEmbudo() {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosClientes(yo, puede)
  const lista = clientes.useValor()
  const equipo = usuarios.useValor()
  const losEmbudos = useEmbudos()
  const [elegido, setElegido] = useState("")
  const [buscar, setBuscar] = useState("")
  const [asesor, setAsesor] = useState("")
  const [soloOlvidados, setSoloOlvidados] = useState(false)
  const [completas, setCompletas] = useState<EtapaCliente[]>([])
  const [arrastra, setArrastra] = useState("")
  const [sobre, setSobre] = useState<EtapaCliente>()
  const [mover, setMover] = useState<{ id: string; hacia?: EtapaCliente }>()
  const [gestiona, setGestiona] = useState(false)
  const [aviso, setAviso] = useState("")

  if (!permisos.seccion) return <SinPermiso seccion="Clientes" />

  const suyos = lista.filter(permisos.ver)
  const embudo = losEmbudos.find((e) => e.id === elegido) ?? losEmbudos[0]
  const persona = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const visibles = suyos
    .filter(
      (c) =>
        c.embudo === embudo?.id &&
        llano(nombreCliente(c)).includes(llano(buscar.trim())) &&
        (!asesor || c.asesor === asesor) &&
        (!soloOlvidados || olvidado(c))
    )
    .sort((a, b) =>
      (ultimoContacto(b) ?? b.llego).localeCompare(ultimoContacto(a) ?? a.llego)
    )
  const enMovimiento = suyos.find((c) => c.id === mover?.id)
  const asesores = [...new Set(suyos.map((c) => c.asesor).filter(Boolean))]

  function soltar(etapa: EtapaCliente) {
    const c = suyos.find((x) => x.id === arrastra)
    setArrastra("")
    setSobre(undefined)
    if (!c || !embudo || c.etapa === etapa || !permisos.modificar(c)) return
    /* Para perder a alguien hay que decir por qué. */
    if (etapa === "Perdido") return setMover({ id: c.id, hacia: etapa })
    setAviso(
      moverCliente(c, { etapa, embudo })
        ? `${nombreCliente(c)} pasó a ${etapa}.`
        : "No pudimos guardar: el navegador no tiene espacio."
    )
  }

  return (
    <>
      <ClientesCabecera actual="/clientes/embudo" />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      {!suyos.length ? (
        <SinClientes />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Filtro
              label="Embudo"
              valor={embudo?.id ?? ""}
              opciones={losEmbudos.map((e) => [e.id, e.nombre])}
              onChange={setElegido}
            />
            <Input
              type="search"
              aria-label="Buscar en el embudo"
              placeholder="Buscar en el embudo"
              className="h-9 w-full sm:w-64"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
            />
            {puede("ver-cualquier-cliente") && (
              <Filtro
                label="Asesor"
                todos="Todos los asesores"
                valor={asesor}
                opciones={asesores.map((id) => [id, persona(id)])}
                onChange={setAsesor}
              />
            )}
            <Casilla
              label={`Sin contacto en ${DIAS_SIN_CONTACTO} días`}
              checked={soloOlvidados}
              onChange={setSoloOlvidados}
            />
            {permisos.embudos && (
              <Button
                variant="outline"
                className="sm:ml-auto"
                onClick={() => setGestiona(true)}
              >
                Gestionar embudos
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Arrastra una tarjeta a otra columna, o usa «Mover».
          </p>
          <div
            role="region"
            aria-label="Columnas del embudo"
            tabIndex={0}
            className="overflow-x-auto pb-2"
          >
            <div className="grid min-w-[1080px] grid-cols-5 items-start gap-3">
              {ETAPAS_CLIENTE.map((etapa) => {
                const suyosAqui = visibles.filter((c) => c.etapa === etapa)
                const todas = completas.includes(etapa)
                const resto = suyosAqui.length - POR_COLUMNA
                return (
                  <section
                    key={etapa}
                    aria-label={`${etapa}: ${suyosAqui.length}`}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setSobre(etapa)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      soltar(etapa)
                    }}
                    className={cn(
                      "flex min-h-40 flex-col gap-2 rounded-xl bg-muted p-2",
                      arrastra && sobre === etapa && "ring-2 ring-ring"
                    )}
                  >
                    <div className="flex items-center justify-between px-2 py-1">
                      <h2 className="text-lg">{etapa}</h2>
                      <span className="text-sm text-muted-foreground">
                        {suyosAqui.length}
                      </span>
                    </div>
                    {suyosAqui
                      .slice(0, todas ? undefined : POR_COLUMNA)
                      .map((c) => (
                        <Tarjeta
                          key={c.id}
                          c={c}
                          asesor={persona(c.asesor)}
                          mueve={permisos.modificar(c)}
                          onArrastrar={setArrastra}
                          onMover={() => {
                            setAviso("")
                            setMover({ id: c.id })
                          }}
                        />
                      ))}
                    {!suyosAqui.length && (
                      <p className="px-2 pb-2 text-sm text-muted-foreground">
                        Nadie en esta etapa.
                      </p>
                    )}
                    {resto > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setCompletas((x) =>
                            todas ? x.filter((e) => e !== etapa) : [...x, etapa]
                          )
                        }
                      >
                        {todas ? "Ver menos" : `Ver ${resto} más`}
                      </Button>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
        </>
      )}
      {enMovimiento && (
        <MoverEtapa
          c={enMovimiento}
          hacia={mover?.hacia}
          onCerrar={() => setMover(undefined)}
          onListo={(texto) => {
            setMover(undefined)
            setAviso(texto)
          }}
        />
      )}
      <Dialog open={gestiona} onOpenChange={setGestiona}>
        {gestiona && <Embudos />}
      </Dialog>
    </>
  )
}

function Tarjeta({
  c,
  asesor,
  mueve,
  onArrastrar,
  onMover,
}: {
  c: Cliente
  asesor: string
  mueve: boolean
  onArrastrar: (id: string) => void
  onMover: () => void
}) {
  const contacto = ultimoContacto(c)
  return (
    <Card
      className={cn("gap-1 p-3", mueve && "cursor-grab")}
      draggable={mueve}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", c.id)
        onArrastrar(c.id)
      }}
      onDragEnd={() => onArrastrar("")}
    >
      <Link
        href={`/clientes/ficha?id=${c.id}`}
        draggable={false}
        className="font-semibold underline-offset-4 hover:underline"
      >
        {nombreCliente(c)}
      </Link>
      <span>
        {c.interes}
        {c.busca.tipo && ` · ${c.busca.tipo.toLowerCase()}`}
      </span>
      <span className="text-muted-foreground">
        {asesor} ·{" "}
        {contacto ? haceCuanto(contacto).toLowerCase() : "sin contacto"}
      </span>
      {olvidado(c) && (
        <Badge variant="info">Sin contacto {diasSinContacto(c)} días</Badge>
      )}
      {mueve && (
        <Button
          variant="outline"
          size="sm"
          className="mt-1.5 self-start"
          aria-label={`Mover a ${nombreCliente(c)}`}
          onClick={onMover}
        >
          Mover
        </Button>
      )}
    </Card>
  )
}

const NUEVO: Embudo = { id: "", nombre: "", sede: "", tipos: [] }

/** Crear y modificar embudos. */
function Embudos() {
  const lista = embudos.useValor()
  const personas = clientes.useValor()
  const lasSedes = sedes.useValor()
  const losTipos = tipos
    .useValor()
    .map((t) => t.nombre)
    .filter((t) => t !== ADMINISTRADOR)
  const [d, setD] = useState(NUEVO)
  const [motivo, setMotivo] = useState("")
  const [borra, setBorra] = useState<Embudo>()
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")

  const sede = (id: string) => {
    const s = lasSedes.find((x) => x.id === id)
    return s ? sedeConCiudad(s) : "Toda la empresa"
  }
  const cuantos = (id: string) => personas.filter((c) => c.embudo === id).length
  const quienes = (e: Embudo) =>
    e.tipos.length ? e.tipos.join(", ") : "todos los tipos de usuario"
  /** Devuelve el error, si lo hay. */
  function terminar(
    nueva: Embudo[],
    texto: string,
    accion: string,
    cambios: Cambio[],
    porque = ""
  ) {
    const listo =
      embudos.guardar(nueva) &&
      anotarAjuste("configuracion", nombreDeSesion(), accion, cambios, porque)
    if (!listo) return "No pudimos guardar: el navegador no tiene espacio."
    empezar(NUEVO)
    setBorra(undefined)
    setAviso(texto)
  }
  function empezar(e: Embudo) {
    setD(e)
    setMotivo("")
    setError("")
    setAviso("")
  }
  function guardar() {
    const nombre = d.nombre.trim()
    if (nombre.length < 3) return "Escribe el nombre."
    if (lista.some((e) => e.id !== d.id && llano(e.nombre) === llano(nombre)))
      return "Ya hay un embudo con ese nombre."
    const antes = lista.find((e) => e.id === d.id)
    if (!antes)
      return terminar(
        [...lista, { ...d, nombre, id: `e${Date.now()}` }],
        `Creamos el embudo ${nombre}.`,
        "Creó un embudo",
        [["Embudo", nombre, ""]]
      )
    const cambios = (
      [
        ["Nombre", nombre, antes.nombre],
        ["Sede", sede(d.sede), sede(antes.sede)],
        ["Quién lo ve", quienes(d), quienes(antes)],
      ] as Cambio[]
    ).filter(([, ahora, previo]) => ahora !== previo)
    if (!cambios.length) return "No has cambiado nada."
    if (!motivo.trim()) return "Escribe por qué haces el cambio."
    return terminar(
      lista.map((e) => (e.id === d.id ? { ...d, nombre } : e)),
      `Guardamos el embudo ${nombre}.`,
      `Modificó el embudo ${antes.nombre}`,
      cambios,
      motivo
    )
  }

  return (
    <DialogContent
      title="Embudos"
      description="Cada embudo ordena a los clientes por etapas."
      className="max-w-[640px]"
    >
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <ul className="flex flex-col">
        {lista.map((e) => (
          <li
            key={e.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-2 text-sm last:border-0"
          >
            <span className="flex flex-col">
              <b>{e.nombre}</b>
              <span className="text-muted-foreground">
                {sede(e.sede)} · {quienes(e)} · {cuantos(e.id)}{" "}
                {cuantos(e.id) === 1 ? "cliente" : "clientes"}
              </span>
            </span>
            <span className="flex gap-2.5">
              <Button
                variant="outline"
                size="sm"
                aria-label={`Editar ${e.nombre}`}
                onClick={() => empezar(e)}
              >
                Editar
              </Button>
              {/* Con gente adentro no se puede borrar. */}
              {!cuantos(e.id) && lista.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Borrar ${e.nombre}`}
                  onClick={() => setBorra(e)}
                >
                  Borrar
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault()
          setError(guardar() ?? "")
        }}
      >
        <h3 className="text-xl">{d.id ? "Editar embudo" : "Nuevo embudo"}</h3>
        <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
          <Campo
            id="e-nombre"
            label="Nombre"
            placeholder="Ej. Constructoras"
            value={d.nombre}
            onChange={(e) => {
              setD({ ...d, nombre: e.target.value })
              setError("")
            }}
          />
          <Field>
            <Label htmlFor="e-sede">Sede</Label>
            <Select
              id="e-sede"
              value={d.sede}
              onChange={(e) => setD({ ...d, sede: e.target.value })}
            >
              <option value="">Toda la empresa</option>
              {lasSedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {sedeConCiudad(s)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">
            Quién lo ve{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </legend>
          <div className="grid gap-x-4 sm:grid-cols-3">
            {losTipos.map((t) => (
              <Casilla
                key={t}
                label={t}
                checked={d.tipos.includes(t)}
                onChange={(si) =>
                  setD({
                    ...d,
                    tipos: si
                      ? [...d.tipos, t]
                      : d.tipos.filter((x) => x !== t),
                  })
                }
              />
            ))}
          </div>
          <span className="text-sm text-muted-foreground">
            Si no marcas ninguno, lo ve todo el equipo de la sede.
          </span>
        </fieldset>
        {d.id && (
          <CampoMotivo id="e-motivo" value={motivo} onChange={setMotivo} />
        )}
        <MensajeError id="e-error">{error}</MensajeError>
        <DialogFooter>
          {d.id ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => empezar(NUEVO)}
            >
              Cancelar
            </Button>
          ) : (
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cerrar
            </DialogClose>
          )}
          <Button type="submit">
            {d.id ? "Guardar cambios" : "Crear embudo"}
          </Button>
        </DialogFooter>
      </form>
      {borra && (
        <VentanaConfig
          titulo={`Borrar el embudo ${borra.nombre}`}
          descripcion="No tiene clientes. No se puede deshacer."
          boton="Borrar"
          borrar
          onCerrar={() => setBorra(undefined)}
          onGuardar={(porque) =>
            terminar(
              lista.filter((x) => x.id !== borra.id),
              `Borramos el embudo ${borra.nombre}.`,
              "Borró un embudo",
              [["Embudo", "Borrado", borra.nombre]],
              porque
            )
          }
        />
      )}
    </DialogContent>
  )
}
