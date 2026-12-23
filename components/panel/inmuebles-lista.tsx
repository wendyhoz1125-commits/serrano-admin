"use client"

import { House, Plus } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import {
  AccionesInmueble,
  type Accion,
} from "@/components/panel/inmueble-acciones"
import { Reasignar } from "@/components/panel/inmueble-dialogos"
import {
  AREA,
  cuenta,
  normal,
  PRECIO,
  type Filtros,
} from "@/components/panel/inmuebles-filtros"
import { enMillones } from "@/components/panel/inmuebles-mapa"
import { Inventario, type Ordenes } from "@/components/panel/inventario"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { TarjetaInventario } from "@/components/panel/tarjeta-inventario"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAviso } from "@/lib/aviso"
import {
  asesoresDe,
  inmuebles,
  insigniaDisponibilidad,
  insigniaSitio,
  medidas,
  permisosInmuebles,
  precioDe,
  TOTAL_PORTALES,
  type Inmueble,
} from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const precio = (i: Inmueble) => i.precioVenta ?? 0
const ficha = (i: Inmueble) => `/inmuebles/ficha?id=${i.id}`

const ORDENES: Ordenes<Inmueble> = {
  "Más recientes": (a, b) => b.orden - a.orden,
  "Precio: menor a mayor": (a, b) => precio(a) - precio(b),
  "Precio: mayor a menor": (a, b) => precio(b) - precio(a),
  "Más visitados": (a, b) => b.visitas - a.visitas,
}

const cumple = (i: Inmueble, f: Filtros) => {
  const area = i.areaConstruida ?? i.areaTotal
  return (
    normal(`${i.titulo}|${i.direccion}|${i.id}`).includes(normal(f.texto)) &&
    (!f.ciudad || i.ciudad === f.ciudad) &&
    (!f.tipo || i.tipo === f.tipo) &&
    (!f.disponibilidad || i.disponibilidad === f.disponibilidad) &&
    (!f.asesor || i.asesor === f.asesor) &&
    precio(i) >= f.desde &&
    (f.hasta >= PRECIO.max || precio(i) <= f.hasta) &&
    cuenta(i.alcobas ?? 0, f.hab) &&
    cuenta(i.banos ?? 0, f.banos) &&
    (f.areaDesde <= AREA.min || area >= f.areaDesde) &&
    (f.areaHasta >= AREA.max || area <= f.areaHasta) &&
    f.car.every((c) => i.caracteristicas.includes(c))
  )
}

export function InmueblesLista() {
  const { usuario: yo, puede } = useSesion()
  const lista = inmuebles.useValor()
  const equipo = usuarios.useValor()
  const [aviso, setAviso] = useAviso()
  const [dialogo, setDialogo] = useState<{ tipo: Accion; id: string } | null>(
    null
  )

  const permisos = permisosInmuebles(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Usados" />

  const visibles = lista.filter(permisos.ver)
  const nuevo = permisos.crear && (
    <Link href="/inmuebles/nuevo" className={buttonVariants()}>
      <Plus aria-hidden />
      Nuevo inmueble
    </Link>
  )

  if (!visibles.length)
    return (
      <>
        <PageHead title="Usados" subtitle="El inventario de la inmobiliaria." />
        <EmptyState
          icon={House}
          title="Todavía no hay usados"
          actions={
            <>
              <Link
                href="/publicaciones"
                className={buttonVariants({ variant: "outline" })}
              >
                Ver publicaciones
              </Link>
              {nuevo}
            </>
          }
        >
          Crea el primero, o espera a que un propietario firme: su inmueble
          entra solo.
        </EmptyState>
      </>
    )

  const nombreDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  /* Quienes pueden asesorar más quienes ya llevan algún inmueble. */
  const asesores = equipo.filter(
    (u) => asesoresDe([u]).length > 0 || visibles.some((i) => i.asesor === u.id)
  )
  const disponibles = visibles.filter(
    (i) => i.disponibilidad === "Disponible"
  ).length
  const elegido = lista.find((i) => i.id === dialogo?.id)

  function cerrar(texto: string) {
    setDialogo(null)
    setAviso(texto)
  }

  return (
    <div className="flex flex-col gap-6">
      {aviso && <Alert variant="success">{aviso}</Alert>}

      <PageHead
        title="Usados"
        subtitle={`Casas, apartamentos, lotes y locales. ${disponibles} ${disponibles === 1 ? "disponible" : "disponibles"} de ${visibles.length}.`}
        actions={nuevo}
      />

      <Inventario
        uno="usado"
        varios="usados"
        lista={visibles}
        cumple={cumple}
        ordenes={ORDENES}
        opciones={{
          asesores: asesores.map((u) => [u.id, nombreCompleto(u)]),
        }}
        sinResultados="Revisa que esté bien escrito o prueba con el código o la dirección. También puedes quitar los filtros."
        marcador={(i) => ({
          id: i.id,
          punto: i.punto,
          pin: enMillones(precio(i)),
          href: ficha(i),
          foto: i.fotos[0],
          lugar: `${i.zona} · ${i.ciudad}`,
          titulo: i.titulo,
          datos: medidas(i).join(" · "),
          precio: precioDe(i),
        })}
        tarjeta={(i, seleccionada) => (
          <TarjetaInventario
            id={i.id}
            nombre={i.titulo}
            fotos={i.fotos}
            ciudad={`${i.ciudad}, Santander`}
            detalle={`${i.id} · Estrato ${i.estrato}`}
            medidas={medidas(i)}
            precio={precioDe(i)}
            seleccionada={seleccionada}
            href={ficha(i)}
            insignias={
              <Badge variant={insigniaDisponibilidad[i.disponibilidad]}>
                {i.disponibilidad}
              </Badge>
            }
            acciones={
              <AccionesInmueble
                inmueble={i}
                className="size-11 rounded-full bg-card shadow-md"
                onAccion={(tipo) => setDialogo({ tipo, id: i.id })}
              />
            }
          />
        )}
        tabla={(enPagina) => (
          <Table label="Lista de inmuebles">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Inmueble</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Disponibilidad</TableHead>
                <TableHead>En el sitio</TableHead>
                <TableHead>Portales</TableHead>
                <TableHead>Asesor</TableHead>
                <TableHead className="pr-4">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enPagina.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="pl-4">
                    <div className="flex items-center gap-3">
                      <FotoInmueble
                        foto={i.fotos[0]}
                        className="size-11 rounded-lg"
                      />
                      <div className="flex flex-col whitespace-normal">
                        <span className="font-semibold">{i.titulo}</span>
                        <span className="text-muted-foreground">
                          {i.id} · {i.ciudad}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{precioDe(i)}</TableCell>
                  <TableCell>
                    <Badge variant={insigniaDisponibilidad[i.disponibilidad]}>
                      {i.disponibilidad}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={insigniaSitio[i.sitio]}>{i.sitio}</Badge>
                  </TableCell>
                  <TableCell>
                    {i.portales ? `${i.portales} de ${TOTAL_PORTALES}` : "—"}
                  </TableCell>
                  <TableCell>{nombreDe(i.asesor)}</TableCell>
                  <TableCell className="pr-4 text-right">
                    <AccionesInmueble
                      conFicha
                      inmueble={i}
                      onAccion={(tipo) => setDialogo({ tipo, id: i.id })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      />

      <Dialog
        open={!!dialogo}
        onOpenChange={(abierto) => !abierto && setDialogo(null)}
      >
        {dialogo?.tipo === "reasignar" && elegido && (
          <Reasignar inmueble={elegido} onListo={cerrar} />
        )}
      </Dialog>
    </div>
  )
}
