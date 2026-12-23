"use client"

import { Plus } from "lucide-react"
import { useEffect, useState } from "react"

import { Campo, Casilla } from "@/components/panel/campo"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label, Select } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ADMINISTRADOR, alternarPermiso, tipos } from "@/lib/permisos"
import { GRUPOS } from "@/lib/permisos-datos"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const mismos = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x))

export function PermisosView() {
  const { puede } = useSesion()
  const listaTipos = tipos.useValor()
  const lista = usuarios.useValor()
  const [nombre, setNombre] = useState("Asesor")
  /* `null` mientras no haya cambios sin guardar. */
  const [borrador, setBorrador] = useState<string[] | null>(null)
  const [cambiarA, setCambiarA] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const [aviso, setAviso] = useState("")

  const tipo = listaTipos.find((t) => t.nombre === nombre) ?? listaTipos[0]
  const esAdmin = tipo.nombre === ADMINISTRADOR
  const marcados = borrador ?? tipo.permisos
  const cambiado = !!borrador && !mismos(borrador, tipo.permisos)

  useEffect(() => {
    if (!cambiado) return
    const salir = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", salir)
    return () => window.removeEventListener("beforeunload", salir)
  }, [cambiado])

  if (!puede("crear-y-modificar-tipos-de-usuario-y-permisos"))
    return <SinPermiso seccion="Usuarios y permisos" />

  const con = lista.filter((u) => u.tipos.includes(tipo.nombre))
  const nombres = con.slice(0, 4).map(nombreCompleto).join(", ")

  function cambiarTipo(nuevo: string) {
    setNombre(nuevo)
    setBorrador(null)
    setAviso("")
  }

  function guardar() {
    tipos.guardar(
      listaTipos.map((t) =>
        t.nombre === tipo.nombre ? { ...t, permisos: marcados } : t
      )
    )
    setBorrador(null)
    setAviso(`Guardamos los permisos de ${tipo.nombre}.`)
  }

  return (
    <>
      <PageHead
        title="Tipos de usuario y permisos"
        subtitle="Define qué puede hacer cada tipo de usuario. Los cambios aplican a todas las personas de ese tipo."
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div
          data-recorrido="tipo"
          className="flex flex-wrap items-end gap-3 max-sm:w-full"
        >
          <Field className="w-full sm:w-64">
            <Label htmlFor="tipo">Tipo de usuario</Label>
            <Select
              id="tipo"
              value={tipo.nombre}
              onChange={(e) =>
                cambiado
                  ? setCambiarA(e.target.value)
                  : cambiarTipo(e.target.value)
              }
            >
              {listaTipos.map((t) => (
                <option key={t.nombre} value={t.nombre}>
                  {t.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Button variant="outline" onClick={() => setCreando(true)}>
            <Plus aria-hidden />
            Crear tipo de usuario
          </Button>
        </div>
        <p className="text-muted-foreground">
          {con.length === 0
            ? "Ningún usuario tiene este tipo."
            : `${con.length} ${con.length === 1 ? "usuario" : "usuarios"} con este tipo: ${nombres}${con.length > 4 ? ` y ${con.length - 4} más` : ""}`}
        </p>
      </div>

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <Tabs defaultValue="globales" className="flex flex-col gap-6">
        <TabsList>
          <TabsTrigger value="globales">Privilegios globales</TabsTrigger>
          <TabsTrigger value="especificos">Privilegios específicos</TabsTrigger>
        </TabsList>

        <TabsContent value="globales" className="flex flex-col gap-6">
          {esAdmin && (
            <Alert variant="info">
              El administrador siempre tiene todos los permisos.
            </Alert>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {[0, 1].map((columna) => (
              <div key={columna} className="flex flex-col gap-5">
                {GRUPOS.filter((g) => g.columna === columna).map((g) => (
                  <Card key={g.id} className="p-5">
                    <fieldset
                      className="flex flex-col gap-1"
                      aria-describedby={`${g.id}-desc`}
                    >
                      <legend className="float-left mb-1 w-full font-heading text-lg font-semibold">
                        {g.titulo}
                      </legend>
                      <p
                        id={`${g.id}-desc`}
                        className="mb-1 text-sm text-muted-foreground"
                      >
                        {g.descripcion}
                      </p>
                      <div className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
                        {g.permisos.map(([id, texto]) => (
                          <Casilla
                            key={id}
                            label={texto}
                            disabled={esAdmin}
                            checked={marcados.includes(id)}
                            onChange={(marcar) => {
                              setAviso("")
                              setBorrador(alternarPermiso(marcados, id, marcar))
                            }}
                          />
                        ))}
                      </div>
                    </fieldset>
                  </Card>
                ))}
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="especificos">
          <Card className="p-5">
            <p className="text-muted-foreground">
              Los privilegios específicos aún no están diseñados.
            </p>
          </Card>
        </TabsContent>
      </Tabs>

      {!esAdmin && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
          <span className="mr-auto text-muted-foreground" aria-live="polite">
            {cambiado ? "Tienes cambios sin guardar." : ""}
          </span>
          <Button
            variant="outline"
            disabled={!cambiado}
            onClick={() => setBorrador(null)}
          >
            Descartar cambios
          </Button>
          <Button disabled={!cambiado} onClick={guardar}>
            Guardar permisos
          </Button>
        </div>
      )}

      <Dialog
        open={cambiarA !== null}
        onOpenChange={(abierto) => !abierto && setCambiarA(null)}
      >
        <DialogContent
          title="Tienes cambios sin guardar"
          description={`Si cambias de tipo, se pierden los cambios de ${tipo.nombre}.`}
        >
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Seguir editando
            </DialogClose>
            <Button
              onClick={() => {
                if (cambiarA) cambiarTipo(cambiarA)
                setCambiarA(null)
              }}
            >
              Descartar y cambiar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={creando} onOpenChange={setCreando}>
        <DialogContent
          title="Crear tipo de usuario"
          description="Dale un nombre y elige desde qué tipo empezar. Después ajustas los permisos."
        >
          <CrearTipo
            onCreado={(creado) => {
              cambiarTipo(creado)
              setCreando(false)
              setAviso(`Creamos el tipo ${creado}. Ajusta sus permisos.`)
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Formulario de la ventana: se vacía cada vez que se abre. */
function CrearTipo({ onCreado }: { onCreado: (nombre: string) => void }) {
  const listaTipos = tipos.useValor()
  const [nombre, setNombre] = useState("")
  const [base, setBase] = useState("Asesor")
  const [error, setError] = useState("")

  function crear(e: React.FormEvent) {
    e.preventDefault()
    const limpio = nombre.trim().replace(/\s+/g, " ")
    if (!limpio) return setError("Escribe el nombre del tipo.")
    if (
      listaTipos.some(
        (t) => t.nombre.toLocaleLowerCase() === limpio.toLocaleLowerCase()
      )
    )
      return setError("Ya hay un tipo con ese nombre.")
    const origen = listaTipos.find((t) => t.nombre === base)
    tipos.guardar([
      ...listaTipos,
      { nombre: limpio, permisos: [...(origen?.permisos ?? [])] },
    ])
    onCreado(limpio)
  }

  return (
    <form noValidate onSubmit={crear} className="rejilla-ventana">
      <Campo
        id="nombre-tipo"
        label="Nombre del tipo"
        placeholder="Ej. Coordinador comercial"
        autoComplete="off"
        maxLength={40}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={error}
      />
      <Field>
        <Label htmlFor="copiar">Copiar permisos de</Label>
        <Select
          id="copiar"
          value={base}
          onChange={(e) => setBase(e.target.value)}
        >
          {listaTipos.map((t) => (
            <option key={t.nombre} value={t.nombre}>
              {t.nombre}
            </option>
          ))}
        </Select>
        <span className="text-sm text-muted-foreground">
          Puedes cambiarlos todos después.
        </span>
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button type="submit">Crear tipo</Button>
      </DialogFooter>
    </form>
  )
}
