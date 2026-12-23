"use client"

/* Las personas que compran o venden con Serrano, en lista. */
import {
  EllipsisVertical,
  Eye,
  History,
  Pencil,
  Trash2,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  BorrarCliente,
  ClienteFormulario,
  useCasos,
  useEmbudos,
} from "@/components/panel/cliente-ventanas"
import { Casilla } from "@/components/panel/campo"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { llano } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { NavTabs } from "@/components/ui/tabs"
import { Tip } from "@/components/ui/tooltip"
import { dejarAviso, useAviso } from "@/lib/aviso"
import {
  abierto,
  casosDe,
  clientes,
  DIAS_SIN_CONTACTO,
  digitos,
  ETAPAS_CLIENTE,
  haceCuanto,
  inicialesCliente,
  insigniaEtapaCliente,
  nombreCliente,
  olvidado,
  ORIGENES,
  permisosClientes,
  ultimoContacto,
  type Cliente,
} from "@/lib/clientes"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const POR_PAGINA = 10
const SIN_ASIGNAR = "nadie"
const SIN_FILTROS = {
  buscar: "",
  etapa: "",
  origen: "",
  asesor: "",
  embudo: "",
  interes: "",
  abiertos: false,
  olvidados: false,
}
/* Al volver de una ficha la lista sigue como estaba. */
const recordado = { filtros: SIN_FILTROS, pagina: 0 }

/** Título, pestañas y «Nuevo cliente», iguales en la lista y en el embudo. */
export function ClientesCabecera({ actual }: { actual: string }) {
  const { usuario: yo, puede } = useSesion()
  const router = useRouter()
  const permisos = permisosClientes(yo, puede)
  const suyos = clientes.useValor().filter(permisos.ver)
  const sinContacto = suyos.filter(olvidado).length
  const [creando, setCreando] = useState(false)

  return (
    <>
      <PageHead
        title="Clientes"
        subtitle={
          suyos.length
            ? `${suyos.length} ${suyos.length === 1 ? "cliente" : "clientes"} · ${sinContacto} sin contacto en ${DIAS_SIN_CONTACTO} días`
            : "Personas que compran o venden con Serrano."
        }
        actions={
          <>
            <NavTabs
              label="Vista de clientes"
              actual={actual}
              items={[
                { label: "Lista", href: "/clientes" },
                { label: "Embudo", href: "/clientes/embudo" },
              ]}
            />
            {permisos.crear && (
              <Button onClick={() => setCreando(true)}>Nuevo cliente</Button>
            )}
          </>
        }
      />
      {creando && (
        <ClienteFormulario
          onCerrar={() => setCreando(false)}
          onListo={(aviso, id) => {
            dejarAviso(aviso)
            router.push(`/clientes/ficha?id=${id}`)
          }}
        />
      )}
    </>
  )
}

export const SinClientes = () => (
  <EmptyState icon={Users} title="Todavía no hay clientes">
    Aparecen cuando alguien crea su cuenta, escribe desde el sitio o llega por
    un portal. También puedes crearlos a mano.
  </EmptyState>
)

export function ClienteAvatar({ c }: { c: Cliente }) {
  return (
    <Avatar size="lg" aria-hidden>
      <AvatarFallback className="font-bold text-foreground">
        {inicialesCliente(c)}
      </AvatarFallback>
    </Avatar>
  )
}

export function ClientesView() {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosClientes(yo, puede)
  const lista = clientes.useValor()
  const equipo = usuarios.useValor()
  const losEmbudos = useEmbudos()
  const casos = useCasos()
  const [f, setF] = useState(recordado.filtros)
  const [pagina, setPagina] = useState(recordado.pagina)
  const [aviso, setAviso] = useAviso()
  const [ventana, setVentana] = useState<{
    tipo: "modificar" | "borrar"
    id: string
  }>()

  if (!permisos.seccion) return <SinPermiso seccion="Clientes" />

  const suyos = lista.filter(permisos.ver)
  const nombreAsesor = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const buscado = llano(f.buscar.trim())
  const numeros = digitos(f.buscar)
  const filtrados = suyos.filter(
    (c) =>
      (!buscado ||
        llano(`${nombreCliente(c)} ${c.correo ?? ""}`).includes(buscado) ||
        (numeros.length > 2 && digitos(c.movil).includes(numeros))) &&
      (!f.etapa || c.etapa === f.etapa) &&
      (!f.origen || c.origen === f.origen) &&
      (!f.asesor || c.asesor === (f.asesor === SIN_ASIGNAR ? "" : f.asesor)) &&
      (!f.embudo || c.embudo === f.embudo) &&
      (!f.interes || c.interes.toLowerCase().includes(f.interes)) &&
      (!f.abiertos || abierto(c)) &&
      (!f.olvidados || olvidado(c))
  )
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const visibles = filtrados.slice(
    actual * POR_PAGINA,
    (actual + 1) * POR_PAGINA
  )
  const elegido = suyos.find((c) => c.id === ventana?.id)

  const irA = (n: number) => {
    recordado.pagina = n
    setPagina(n)
  }
  const filtrar = (cambio: Partial<typeof f>) => {
    recordado.filtros = { ...f, ...cambio }
    setF(recordado.filtros)
    irA(0)
  }
  const cierre = {
    onCerrar: () => setVentana(undefined),
    onListo: (texto: string) => {
      setVentana(undefined)
      setAviso(texto)
    },
  }
  const asesores = [...new Set(suyos.map((c) => c.asesor).filter(Boolean))]

  return (
    <>
      <ClientesCabecera actual="/clientes" />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      {!suyos.length ? (
        <SinClientes />
      ) : (
        <>
          <div
            data-recorrido="filtros"
            className="flex flex-wrap items-center gap-3"
          >
            <Input
              type="search"
              aria-label="Buscar clientes"
              placeholder="Buscar por nombre, correo o teléfono"
              className="h-9 w-full lg:w-[380px]"
              value={f.buscar}
              onChange={(e) => filtrar({ buscar: e.target.value })}
            />
            <Filtro
              label="Etapa"
              todos="Todas las etapas"
              valor={f.etapa}
              opciones={ETAPAS_CLIENTE.map((e) => [e, e])}
              onChange={(etapa) => filtrar({ etapa })}
            />
            <Filtro
              label="Origen"
              todos="Todos los orígenes"
              valor={f.origen}
              opciones={ORIGENES.map((o) => [o, o])}
              onChange={(origen) => filtrar({ origen })}
            />
            {puede("ver-cualquier-cliente") && (
              <Filtro
                label="Asesor"
                todos="Todos los asesores"
                valor={f.asesor}
                opciones={[
                  [SIN_ASIGNAR, "Sin asignar"],
                  ...asesores.map((id): [string, string] => [
                    id,
                    nombreAsesor(id),
                  ]),
                ]}
                onChange={(asesor) => filtrar({ asesor })}
              />
            )}
            <Filtro
              label="Embudo"
              todos="Todos los embudos"
              valor={f.embudo}
              opciones={losEmbudos.map((e) => [e.id, e.nombre])}
              onChange={(embudo) => filtrar({ embudo })}
            />
            <Filtro
              label="Interés"
              todos="Compra y venta"
              valor={f.interes}
              opciones={[
                ["compra", "Quiere comprar"],
                ["venta", "Quiere vender"],
              ]}
              onChange={(interes) => filtrar({ interes })}
            />
            <Casilla
              label="Solo abiertos"
              checked={f.abiertos}
              onChange={(abiertos) => filtrar({ abiertos })}
            />
            <Casilla
              label={`Sin contacto en ${DIAS_SIN_CONTACTO} días`}
              checked={f.olvidados}
              onChange={(olvidados) => filtrar({ olvidados })}
            />
          </div>
          <Table label="Clientes">
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Interés</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Asesor</TableHead>
                <TableHead>Último contacto</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibles.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link
                      href={`/clientes/ficha?id=${c.id}`}
                      className="group flex items-center gap-3"
                    >
                      <ClienteAvatar c={c} />
                      <span>
                        <b className="block underline-offset-4 group-hover:underline">
                          {nombreCliente(c)}
                        </b>
                        <span className="text-muted-foreground">{c.movil}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>{c.interes}</TableCell>
                  <TableCell>
                    <Badge variant={insigniaEtapaCliente[c.etapa]}>
                      {c.etapa}
                    </Badge>
                  </TableCell>
                  <TableCell>{c.origen}</TableCell>
                  <TableCell>{nombreAsesor(c.asesor)}</TableCell>
                  <TableCell>
                    <Contacto c={c} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Acciones
                      c={c}
                      modifica={permisos.modificar(c)}
                      borra={permisos.eliminar(c)}
                      onVentana={(tipo) => setVentana({ tipo, id: c.id })}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {!visibles.length && (
                <TableRow>
                  <TableCell colSpan={7}>
                    No hay clientes con esos filtros.{" "}
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => filtrar(SIN_FILTROS)}
                    >
                      Quitar filtros
                    </Button>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Mostrando {visibles.length} de {filtrados.length}{" "}
              {filtrados.length === 1 ? "cliente" : "clientes"}
            </p>
            {paginas > 1 && (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actual === 0}
                  onClick={() => irA(actual - 1)}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actual >= paginas - 1}
                  onClick={() => irA(actual + 1)}
                >
                  Siguiente
                </Button>
              </div>
            )}
          </div>
        </>
      )}
      {elegido && ventana?.tipo === "modificar" && (
        <ClienteFormulario c={elegido} {...cierre} />
      )}
      {elegido && ventana?.tipo === "borrar" && (
        <BorrarCliente c={elegido} de={casosDe(elegido, casos)} {...cierre} />
      )}
    </>
  )
}

export function Filtro({
  label,
  todos,
  valor,
  opciones,
  onChange,
}: {
  label: string
  /** Sin él, siempre hay una opción elegida. */
  todos?: string
  valor: string
  opciones: [string, string][]
  onChange: (v: string) => void
}) {
  return (
    <Select
      aria-label={label}
      className="h-9 w-full sm:w-48"
      value={valor}
      onChange={(e) => onChange(e.target.value)}
    >
      {todos && <option value="">{todos}</option>}
      {opciones.map(([v, texto]) => (
        <option key={v} value={v}>
          {texto}
        </option>
      ))}
    </Select>
  )
}

function Contacto({ c }: { c: Cliente }) {
  const ultimo = ultimoContacto(c)
  if (!ultimo) return <Badge variant="info">Sin contacto</Badge>
  const texto = haceCuanto(ultimo)
  return olvidado(c) ? <Badge variant="info">{texto}</Badge> : texto
}

const opcion = "cursor-pointer gap-2 px-2 py-2"

function Acciones({
  c,
  modifica,
  borra,
  onVentana,
}: {
  c: Cliente
  modifica: boolean
  borra: boolean
  onVentana: (tipo: "modificar" | "borrar") => void
}) {
  return (
    <DropdownMenu>
      <Tip label="Acciones">
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Acciones de ${nombreCliente(c)}`}
            />
          }
        >
          <EllipsisVertical aria-hidden />
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/clientes/ficha?id=${c.id}`} />}
        >
          <Eye aria-hidden />
          Ver
        </DropdownMenuItem>
        {modifica && (
          <DropdownMenuItem
            className={opcion}
            onClick={() => onVentana("modificar")}
          >
            <Pencil aria-hidden />
            Modificar
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className={opcion}
          render={<Link href={`/clientes/trazabilidad?id=${c.id}`} />}
        >
          <History aria-hidden />
          Trazabilidad
        </DropdownMenuItem>
        {borra && (
          <DropdownMenuItem
            className={opcion}
            onClick={() => onVentana("borrar")}
          >
            <Trash2 aria-hidden />
            Borrar
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
