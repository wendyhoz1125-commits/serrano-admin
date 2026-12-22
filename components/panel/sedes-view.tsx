"use client"

import { Building2 } from "lucide-react"
import { useState } from "react"

import { Campo, Etiqueta } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { MapaSede } from "@/components/panel/mapa-sede"
import { PageHead } from "@/components/panel/page-head"
import { PersonaAvatar } from "@/components/panel/persona-avatar"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { UsuariosTabs } from "@/components/panel/usuarios-tabs"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ciudadesActivas, configuracion } from "@/lib/configuracion"
import { guardarSede, sedes, type Sede } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import { partirTelefono, telefonoValido } from "@/lib/telefono"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const cuantas = (n: number) =>
  n === 0 ? "Sin personas" : n === 1 ? "1 persona" : `${n} personas`

export function SedesView() {
  const { puede } = useSesion()
  const lista = sedes.useValor()
  const equipo = usuarios.useValor()
  /* `null`: cerrada; "nueva" o la sede que se modifica. */
  const [editando, setEditando] = useState<Sede | "nueva" | null>(null)
  const [aviso, setAviso] = useState("")
  const editar = puede("crear-y-modificar-sedes")

  if (!editar && !puede("ver-la-lista-de-usuarios"))
    return <SinPermiso seccion="Usuarios y permisos" />

  const nueva = editar && (
    <Button onClick={() => setEditando("nueva")}>Nueva sede</Button>
  )

  return (
    <>
      <PageHead
        title="Usuarios"
        subtitle="Las oficinas de la inmobiliaria y quién coordina cada una."
        actions={nueva}
      />
      <UsuariosTabs actual="/usuarios/sedes" />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      {lista.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Todavía no hay sedes"
          actions={nueva}
        >
          Crea la primera oficina para asignarle personas y turnos.
        </EmptyState>
      ) : (
        <>
          <Table label="Sedes">
            <TableHeader>
              <TableRow>
                <TableHead>Sede</TableHead>
                <TableHead className="max-[1439px]:hidden">Ciudad</TableHead>
                <TableHead>Dirección</TableHead>
                <TableHead className="max-[1439px]:hidden">Teléfono</TableHead>
                <TableHead>Coordinación</TableHead>
                <TableHead>Equipo</TableHead>
                <TableHead>Estado</TableHead>
                {editar && (
                  <TableHead>
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((s) => {
                const jefe = equipo.find((u) => u.id === s.coordinacion)
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <b>{s.nombre}</b>
                      <span className="block text-muted-foreground min-[1440px]:hidden">
                        {s.ciudad}
                      </span>
                    </TableCell>
                    <TableCell className="max-[1439px]:hidden">
                      {s.ciudad}
                    </TableCell>
                    <TableCell>
                      {s.direccion}
                      <span className="block text-muted-foreground min-[1440px]:hidden">
                        {s.telefono}
                      </span>
                    </TableCell>
                    <TableCell className="max-[1439px]:hidden">
                      {s.telefono}
                    </TableCell>
                    <TableCell>
                      {jefe ? (
                        <span className="flex items-center gap-3">
                          <PersonaAvatar usuario={jefe} />
                          <span>
                            <b className="block">{nombreCompleto(jefe)}</b>
                            <span className="text-muted-foreground">
                              {jefe.tipos.join(", ")}
                            </span>
                          </span>
                        </span>
                      ) : (
                        "Sin coordinación"
                      )}
                    </TableCell>
                    <TableCell>
                      {cuantas(
                        equipo.filter((u) => u.sede === s.nombre).length
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.activa ? "success" : "secondary"}>
                        {s.activa ? "Activa" : "Inactiva"}
                      </Badge>
                    </TableCell>
                    {editar && (
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Modificar ${s.nombre}`}
                          onClick={() => setEditando(s)}
                        >
                          Modificar
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <p className="text-muted-foreground">
            La sede se usa en los usuarios, los embudos, los turnos y la
            asistencia.
          </p>
        </>
      )}

      <Dialog
        open={editando !== null}
        onOpenChange={(abierto) => !abierto && setEditando(null)}
      >
        {editando !== null && (
          <DialogContent
            className="max-w-[640px]"
            title={editando === "nueva" ? "Nueva sede" : "Modificar sede"}
            description={
              editando === "nueva"
                ? "Para modificar una sede se usa este mismo formulario."
                : "Los cambios se ven en los usuarios y turnos de la sede."
            }
          >
            <FormularioSede
              sede={editando === "nueva" ? undefined : editando}
              onGuardada={(s) => {
                setAviso(`Guardamos la sede ${s.nombre}.`)
                setEditando(null)
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}

type Errores = Partial<
  Record<"nombre" | "direccion" | "telefono" | "estado", string>
>

function FormularioSede({
  sede,
  onGuardada,
}: {
  sede?: Sede
  onGuardada: (s: Sede) => void
}) {
  const lista = sedes.useValor()
  const equipo = usuarios.useValor()
  const [nombre, setNombre] = useState(sede?.nombre ?? "")
  const ciudades = ciudadesActivas(configuracion.useValor(), sede?.ciudad)
  const [ciudad, setCiudad] = useState(sede?.ciudad ?? ciudades[0])
  const [direccion, setDireccion] = useState(sede?.direccion ?? "")
  const [telefono, setTelefono] = useState(partirTelefono(sede?.telefono))
  const [coordinacion, setCoordinacion] = useState(sede?.coordinacion ?? "")
  const [activa, setActiva] = useState(sede?.activa ?? true)
  const [punto, setPunto] = useState(sede?.punto)
  const [errores, setErrores] = useState<Errores>({})

  const candidatos = equipo.filter(
    (u) => u.estado === "Activo" || u.id === sede?.coordinacion
  )
  const personas = sede
    ? equipo.filter((u) => u.sede === sede.nombre).length
    : 0

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const limpio = nombre.trim().replace(/\s+/g, " ")
    const nuevos: Errores = {}
    if (!limpio) nuevos.nombre = "Escribe el nombre de la sede."
    else if (
      lista.some(
        (s) =>
          s.id !== sede?.id &&
          s.nombre.toLocaleLowerCase() === limpio.toLocaleLowerCase()
      )
    )
      nuevos.nombre = "Ya hay una sede con ese nombre."
    if (!direccion.trim()) nuevos.direccion = "Escribe la dirección."
    if (!telefonoValido(telefono.codigo, telefono.numero))
      nuevos.telefono = "Revisa el teléfono: en Colombia son 10 dígitos."
    if (!activa && personas > 0)
      nuevos.estado = `Esta sede tiene ${cuantas(personas)}. Pásalas a otra antes de desactivarla.`
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return

    const guardada: Sede = {
      id: sede?.id ?? crypto.randomUUID(),
      nombre: limpio,
      ciudad,
      direccion: direccion.trim(),
      telefono: `${telefono.codigo} ${telefono.numero.trim()}`,
      coordinacion: coordinacion || undefined,
      activa,
      punto,
    }
    guardarSede(guardada)
    onGuardada(guardada)
  }

  return (
    <form noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="sede-nombre"
          label="Nombre"
          placeholder="Ej. Piedecuesta"
          autoComplete="off"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={errores.nombre}
        />
        <Field>
          <Label htmlFor="sede-ciudad">Ciudad</Label>
          <Select
            id="sede-ciudad"
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
          >
            {ciudades.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Campo
        id="sede-direccion"
        label="Dirección"
        placeholder="Calle, carrera y número"
        autoComplete="off"
        value={direccion}
        onChange={(e) => setDireccion(e.target.value)}
        error={errores.direccion}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="sede-telefono"
          label="Teléfono"
          type="tel"
          placeholder="300 555 0100"
          indicativo={telefono.codigo}
          onIndicativo={(codigo) => setTelefono((x) => ({ ...x, codigo }))}
          value={telefono.numero}
          onChange={(e) =>
            setTelefono((x) => ({ ...x, numero: e.target.value }))
          }
          error={errores.telefono}
        />
        <Field>
          <Label htmlFor="sede-coordinacion">
            <Etiqueta texto="Coordinación (opcional)" />
          </Label>
          <Select
            id="sede-coordinacion"
            value={coordinacion}
            onChange={(e) => setCoordinacion(e.target.value)}
          >
            <option value="">Sin coordinación</option>
            {candidatos.map((u) => (
              <option key={u.id} value={u.id}>
                {nombreCompleto(u)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field>
        <Label htmlFor="sede-estado">Estado</Label>
        <Select
          id="sede-estado"
          aria-invalid={!!errores.estado}
          aria-describedby="sede-estado-ayuda"
          value={activa ? "Activa" : "Inactiva"}
          onChange={(e) => setActiva(e.target.value === "Activa")}
        >
          <option value="Activa">Activa</option>
          <option value="Inactiva">Inactiva</option>
        </Select>
        <span
          id="sede-estado-ayuda"
          role={errores.estado ? "alert" : undefined}
          className={
            errores.estado
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {errores.estado ??
            "Antes de desactivar una sede, pasa sus usuarios a otra."}
        </span>
      </Field>
      <Field>
        <span className="font-semibold">
          <Etiqueta texto="Ubicación en el mapa (opcional)" />
        </span>
        <MapaSede punto={punto} onChange={setPunto} />
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button type="submit">Guardar sede</Button>
      </DialogFooter>
    </form>
  )
}
