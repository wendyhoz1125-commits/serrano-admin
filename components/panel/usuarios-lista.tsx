"use client"

import { Plus, Search, SearchX, UserPlus } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { PersonaAvatar } from "@/components/panel/persona-avatar"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { UsuariosTabs } from "@/components/panel/usuarios-tabs"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAviso } from "@/lib/aviso"
import { ADMINISTRADOR, tipos } from "@/lib/permisos"
import { sedes } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import {
  borrarUsuario,
  ESTADOS,
  nombreCompleto,
  usuarios,
  type EstadoUsuario,
  type Usuario,
} from "@/lib/usuarios"

const insigniaEstado: Record<EstadoUsuario, "success" | "info" | "secondary"> =
  { Activo: "success", Invitado: "info", Inactivo: "secondary" }

/** Compara sin tildes, mayúsculas ni espacios. */
const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, "")
    .toLowerCase()

/* Se conserva al ir a una acción y volver. */
let recordado = {
  texto: "",
  tipo: "",
  sede: "",
  estado: "",
  porPagina: 10,
  pagina: 0,
}

export function UsuariosLista() {
  const { usuario: yo, puede } = useSesion()
  const lista = usuarios.useValor()
  const listaTipos = tipos.useValor()
  const listaSedes = sedes.useValor()
  const [texto, setTexto] = useState(recordado.texto)
  const [tipo, setTipo] = useState(recordado.tipo)
  const [sede, setSede] = useState(recordado.sede)
  const [estado, setEstado] = useState(recordado.estado)
  const [porPagina, setPorPagina] = useState(recordado.porPagina)
  const [pagina, setPagina] = useState(recordado.pagina)
  const [aBorrar, setABorrar] = useState<Usuario | null>(null)

  useEffect(() => {
    recordado = { texto, tipo, sede, estado, porPagina, pagina }
  })
  const [aviso, setAviso] = useAviso()

  if (!puede("ver-la-lista-de-usuarios"))
    return <SinPermiso seccion="Usuarios y permisos" />

  const crear = puede("crear-y-modificar-usuarios")
  const borrar = puede("desactivar-o-borrar-usuarios")
  const reenviar = puede("reenviar-invitaciones")
  const soyAdmin = yo?.tipos.includes(ADMINISTRADOR)

  const buscado = normal(texto)
  const filtrados = lista.filter(
    (u) =>
      (!buscado ||
        normal(`${nombreCompleto(u)}|${u.correo}|${u.movil}`).includes(
          buscado
        )) &&
      (!tipo || u.tipos.includes(tipo)) &&
      (!sede || u.sede === sede) &&
      (!estado || u.estado === estado)
  )
  const paginas = Math.max(1, Math.ceil(filtrados.length / porPagina))
  const actual = Math.min(pagina, paginas - 1)
  const desde = actual * porPagina
  const visibles = filtrados.slice(desde, desde + porPagina)
  const pendientes = lista.filter((u) => u.estado === "Invitado").length
  const hayFiltros = !!(texto || tipo || sede || estado)

  function filtrar(poner: (v: string) => void) {
    return (e: { target: { value: string } }) => {
      poner(e.target.value)
      setPagina(0)
    }
  }

  function quitarFiltros() {
    setTexto("")
    setTipo("")
    setSede("")
    setEstado("")
    setPagina(0)
  }

  const nuevo = crear && (
    <Link href="/usuarios/nuevo" className={buttonVariants()}>
      <Plus aria-hidden />
      Nuevo usuario
    </Link>
  )

  return (
    <>
      <PageHead
        title="Usuarios"
        subtitle="Las personas del equipo que entran al panel y lo que cada una puede hacer."
        actions={
          <>
            <span className="text-muted-foreground">
              {lista.length} {lista.length === 1 ? "usuario" : "usuarios"}
              {pendientes > 0 &&
                ` · ${pendientes} ${pendientes === 1 ? "invitación pendiente" : "invitaciones pendientes"}`}
            </span>
            {nuevo}
          </>
        }
      />
      <UsuariosTabs actual="/usuarios" />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      {lista.length <= 1 ? (
        <EmptyState
          icon={UserPlus}
          title="Aún no has invitado a nadie más"
          actions={
            <>
              {nuevo}
              <Link
                href="/permisos"
                className={buttonVariants({ variant: "outline" })}
              >
                Ver tipos y permisos
              </Link>
            </>
          }
        >
          Invita a tu equipo para repartir el trabajo. Cada persona recibe un
          correo para crear su contraseña y entra con el tipo de usuario que
          elijas.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap gap-3.5">
            <div className="relative min-w-60 flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label="Buscar usuarios"
                placeholder="Buscar por nombre, correo o teléfono"
                value={texto}
                onChange={filtrar(setTexto)}
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                aria-label="Tipo de usuario"
                value={tipo}
                onChange={filtrar(setTipo)}
              >
                <option value="">Todos los tipos</option>
                {listaTipos.map((t) => (
                  <option key={t.nombre} value={t.nombre}>
                    {t.nombre}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <Select
                aria-label="Sede"
                value={sede}
                onChange={filtrar(setSede)}
              >
                <option value="">Todas las sedes</option>
                {listaSedes.map((s) => (
                  <option key={s.id} value={s.nombre}>
                    {s.nombre}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-full sm:w-52">
              <Select
                aria-label="Estado"
                value={estado}
                onChange={filtrar(setEstado)}
              >
                <option value="">Todos los estados</option>
                {ESTADOS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {filtrados.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No encontramos usuarios con esa búsqueda"
              actions={
                <Button variant="outline" onClick={quitarFiltros}>
                  Quitar filtros
                </Button>
              }
            >
              Prueba con otro nombre, correo o teléfono, o quita los filtros.
            </EmptyState>
          ) : (
            <Table label="Lista de usuarios">
              <TableHeader>
                <TableRow>
                  <TableHead>Foto</TableHead>
                  <TableHead>Datos generales</TableHead>
                  <TableHead>Tipo de usuario</TableHead>
                  <TableHead className="max-[1439px]:hidden">Sede</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Último ingreso</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibles.map((u) => {
                  const nombre = nombreCompleto(u)
                  /* Solo un administrador cambia a otro administrador. */
                  const protegido = !soyAdmin && u.tipos.includes(ADMINISTRADOR)
                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <PersonaAvatar usuario={u} />
                      </TableCell>
                      <TableCell>
                        <b className="block">{nombre}</b>
                        <span className="block text-muted-foreground">
                          {u.correo}
                          <br />
                          {u.movil}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {u.tipos.map((t) => (
                            <Badge
                              key={t}
                              variant={
                                t === ADMINISTRADOR || t === "Director"
                                  ? "brand"
                                  : "secondary"
                              }
                            >
                              {t}
                            </Badge>
                          ))}
                        </span>
                        <span className="mt-1 block text-muted-foreground min-[1440px]:hidden">
                          {u.sede}
                        </span>
                      </TableCell>
                      <TableCell className="max-[1439px]:hidden">
                        {u.sede}
                      </TableCell>
                      <TableCell>
                        <Badge variant={insigniaEstado[u.estado]}>
                          {u.estado}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-[1439px]:whitespace-normal">
                        {u.ultimoIngreso}
                      </TableCell>
                      <TableCell>
                        {/* En pantallas medianas los botones van uno sobre otro. */}
                        <div className="flex justify-end gap-2 max-[1439px]:flex-col max-[1439px]:items-end">
                          {crear && !protegido && (
                            <Link
                              href={`/usuarios/modificar?id=${u.id}`}
                              aria-label={`Modificar a ${nombre}`}
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Modificar
                            </Link>
                          )}
                          {u.estado === "Invitado"
                            ? reenviar && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  aria-label={`Reenviar invitación a ${nombre}`}
                                  onClick={() =>
                                    setAviso(
                                      `Reenviamos la invitación a ${u.correo}. El enlace vence en 48 horas. (Modo de prueba: no se envían correos.)`
                                    )
                                  }
                                >
                                  Reenviar invitación
                                </Button>
                              )
                            : borrar &&
                              !protegido &&
                              u.id !== yo?.id && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  aria-label={`Borrar a ${nombre}`}
                                  onClick={() => setABorrar(u)}
                                >
                                  Borrar
                                </Button>
                              )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {filtrados.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-muted-foreground">
              <span aria-live="polite">
                {desde + 1} a {desde + visibles.length} de {filtrados.length}{" "}
                {hayFiltros ? "usuarios encontrados" : "usuarios"}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {paginas > 1 && (
                  <>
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
                      disabled={actual === paginas - 1}
                      onClick={() => setPagina(actual + 1)}
                    >
                      Siguiente
                    </Button>
                  </>
                )}
                <span aria-hidden>Usuarios por página</span>
                <div className="w-24">
                  <Select
                    aria-label="Usuarios por página"
                    value={String(porPagina)}
                    onChange={(e) => {
                      setPorPagina(Number(e.target.value))
                      setPagina(0)
                    }}
                  >
                    {[10, 25, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <Dialog
        open={!!aBorrar}
        onOpenChange={(abierto) => !abierto && setABorrar(null)}
      >
        {aBorrar && (
          <DialogContent
            title={`¿Borrar a ${nombreCompleto(aBorrar)}?`}
            description="Dejará de entrar al panel y saldrá de la lista. Esta acción no se puede deshacer. Si solo quieres quitarle el acceso, modifícalo y déjalo Inactivo."
          >
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => {
                  borrarUsuario(aBorrar.id)
                  setAviso(`Borraste a ${nombreCompleto(aBorrar)}.`)
                  setABorrar(null)
                }}
              >
                Borrar usuario
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
