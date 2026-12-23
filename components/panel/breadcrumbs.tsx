"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense } from "react"

import { PESTANAS } from "@/components/panel/configuracion-pestanas"
import { cambios } from "@/lib/casos"
import { clientes, nombreCliente, permisosClientes } from "@/lib/clientes"
import { inmuebles } from "@/lib/inmuebles"
import { proyectos } from "@/lib/proyectos"
import { useSesion } from "@/lib/session"
import { PAGINAS } from "@/lib/sitio-paginas"

type Tramo = { label: string; href?: string }

const pestanas: Record<string, string> = {
  nuevo: "Nuevo usuario",
  modificar: "Modificar usuario",
  sedes: "Sedes",
  turnos: "Turnos",
  asistencia: "Asistencia",
}

function tramos(pathname: string): Tramo[] {
  const [, a = "", b = ""] = pathname.split("/")
  const inicio: Tramo = { label: "Escritorio", href: "/" }
  if (!a) return []
  if (a === "usuarios")
    return b
      ? [
          inicio,
          { label: "Usuarios", href: "/usuarios" },
          { label: pestanas[b] },
        ]
      : [inicio, { label: "Usuarios" }]
  if (a === "inmuebles")
    return [inicio, { label: "Inventario" }, { label: "Usados" }]
  if (a === "proyectos")
    return [inicio, { label: "Inventario" }, { label: "Proyectos" }]
  if (a === "permisos") return [inicio, { label: "Permisos" }]
  if (a === "configuracion")
    return b
      ? [
          inicio,
          { label: "Configuración", href: "/configuracion" },
          {
            label:
              PESTANAS.find((p) => p.id === b)?.label ??
              (b === "lista" ? "Lista de configuración" : "Trazabilidad"),
          },
        ]
      : [inicio, { label: "Configuración" }]
  if (a === "clientes")
    return b
      ? [inicio, { label: "Clientes", href: "/clientes" }, { label: "Embudo" }]
      : [inicio, { label: "Clientes" }]
  if (a === "informes")
    return b
      ? [
          inicio,
          { label: "Informes", href: "/informes" },
          { label: "Inventario" },
        ]
      : [inicio, { label: "Informes" }]
  if (a === "sitio-web")
    return b
      ? [
          inicio,
          { label: "Sitio web", href: "/sitio-web" },
          { label: b === "textos" ? "Textos" : "Trazabilidad" },
        ]
      : [inicio, { label: "Sitio web" }]
  if (a === "conversaciones")
    return b
      ? [
          inicio,
          { label: "Conversaciones", href: "/conversaciones" },
          {
            label:
              {
                asistente: "Chat del asistente",
                reglas: "Reglas del asistente",
              }[b] ?? "Trazabilidad",
          },
        ]
      : [inicio, { label: "Conversaciones" }]
  if (a === "publicaciones" && b)
    return [
      inicio,
      { label: "Publicaciones y ofertas", href: "/publicaciones" },
      {
        label:
          {
            contrato: "Contrato general",
            sesiones: "Sesiones de fotos",
            trazabilidad: "Trazabilidad",
          }[b] ?? "Detalle",
      },
    ]
  const vista = {
    proyectos: "Proyectos",
    publicaciones: "Publicaciones y ofertas",
    ofertas: "Ofertas y cierres",
    "creditos-seguros": "Créditos y seguros",
    agenda: "Agenda",
    notificaciones: "Notificaciones",
    ayuda: "Ayuda",
    tareas: "Mis tareas",
  }[a]
  if (vista) return [inicio, { label: vista }]
  if (a === "mi-cuenta")
    return b
      ? [
          inicio,
          { label: "Mi cuenta", href: "/mi-cuenta" },
          { label: "Mi asistencia" },
        ]
      : [inicio, { label: "Mi cuenta" }]
  return [inicio, { label: "Página no encontrada" }]
}

function MigasProyecto() {
  const id = useSearchParams().get("id") ?? ""
  const nombre = proyectos.useValor().find((p) => p.id === id)?.nombre
  return (
    <Migas
      lista={[
        { label: "Escritorio", href: "/" },
        { label: "Inventario" },
        { label: "Proyectos", href: "/proyectos" },
        { label: nombre ?? "Proyecto" },
      ]}
    />
  )
}

function MigasSitio() {
  const id = useSearchParams().get("id")
  return (
    <Migas
      lista={[
        { label: "Escritorio", href: "/" },
        { label: "Sitio web", href: "/sitio-web" },
        { label: PAGINAS.find((p) => p.id === id)?.nombre ?? "Página" },
      ]}
    />
  )
}

function MigasCliente({ vista }: { vista: string }) {
  const id = useSearchParams().get("id") ?? ""
  const { usuario, puede } = useSesion()
  /* El nombre de un cliente ajeno no se muestra. */
  const { ver } = permisosClientes(usuario, puede)
  const c = clientes.useValor().find((x) => x.id === id && ver(x))
  const nombre = c ? nombreCliente(c) : "Cliente"
  const base: Tramo[] = [
    { label: "Escritorio", href: "/" },
    { label: "Clientes", href: "/clientes" },
  ]
  return (
    <Migas
      lista={
        vista === "trazabilidad"
          ? [
              ...base,
              { label: nombre, href: `/clientes/ficha?id=${id}` },
              { label: "Trazabilidad" },
            ]
          : [...base, { label: nombre }]
      }
    />
  )
}

/** El nombre del inmueble sale del código que va en la dirección. */
function MigasInmueble({ vista }: { vista: string }) {
  const pedido = useSearchParams().get("id") ?? ""
  const cambio = cambios.useValor().find((c) => c.id === pedido)
  const id = vista === "cambio" ? (cambio?.inmueble ?? "") : pedido
  const titulo = inmuebles.useValor().find((i) => i.id === id)?.titulo
  const base: Tramo[] = [
    { label: "Escritorio", href: "/" },
    { label: "Inventario" },
    { label: "Usados", href: "/inmuebles" },
  ]
  if (vista === "nuevo")
    return <Migas lista={[...base, { label: "Nuevo inmueble" }]} />
  const nombre = titulo ?? "Inmueble"
  return (
    <Migas
      lista={
        vista === "ficha"
          ? [...base, { label: nombre }]
          : [
              ...base,
              { label: nombre, href: `/inmuebles/ficha?id=${id}` },
              {
                label:
                  {
                    fotos: "Fotos",
                    trazabilidad: "Trazabilidad",
                    cambio: "Cambio del propietario",
                  }[vista] ?? "Modificar",
              },
            ]
      }
    />
  )
}

export function Breadcrumbs() {
  const ruta = usePathname().replace(/\/$/, "")
  const [, a, b] = ruta.split("/")
  if (a === "inmuebles" && b)
    return (
      <Suspense>
        <MigasInmueble vista={b} />
      </Suspense>
    )
  if (a === "sitio-web" && b === "pagina")
    return (
      <Suspense>
        <MigasSitio />
      </Suspense>
    )
  if (a === "clientes" && b && b !== "embudo")
    return (
      <Suspense>
        <MigasCliente vista={b} />
      </Suspense>
    )
  if (a === "proyectos" && b === "nuevo")
    return (
      <Migas
        lista={[
          { label: "Escritorio", href: "/" },
          { label: "Inventario" },
          { label: "Proyectos", href: "/proyectos" },
          { label: "Nuevo proyecto" },
        ]}
      />
    )
  if (a === "proyectos" && b)
    return (
      <Suspense>
        <MigasProyecto />
      </Suspense>
    )
  return <Migas lista={tramos(ruta)} />
}

function Migas({ lista }: { lista: Tramo[] }) {
  /* En Inicio no hay migas; el hueco mantiene los botones a la derecha. */
  if (!lista.length) return <span />
  return (
    <nav aria-label="Migas de pan" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-2 text-[14px] text-muted-foreground">
        {lista.map((t, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {t.href ? (
              <Link
                href={t.href}
                className="underline-offset-4 hover:text-foreground hover:underline"
              >
                {t.label}
              </Link>
            ) : i < lista.length - 1 ? (
              <span>{t.label}</span>
            ) : (
              <span
                aria-current="page"
                className="font-semibold text-foreground"
              >
                {t.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
