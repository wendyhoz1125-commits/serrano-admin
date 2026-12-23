"use client"

import { Plus } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import {
  AREA,
  normal,
  PRECIO,
  type Filtros,
} from "@/components/panel/inmuebles-filtros"
import { enMillones } from "@/components/panel/inmuebles-mapa"
import { Inventario, type Ordenes } from "@/components/panel/inventario"
import { PageHead } from "@/components/panel/page-head"
import {
  AccionesProyecto,
  ReasignarProyecto,
} from "@/components/panel/proyecto-acciones"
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
import { pesos } from "@/lib/inmuebles"
import {
  anioEntrega,
  desdePrecio,
  ETAPAS_PROYECTO,
  insigniaEtapa,
  medidasProyecto,
  permisosProyectos,
  proyectos,
  unidades,
  type Proyecto,
} from "@/lib/proyectos"
import { useSesion } from "@/lib/session"

const ficha = (p: Proyecto) => `/proyectos/ficha?id=${p.id}`
/* Lo que está listo para entregar va primero. */
const cercania = (p: Proyecto) => -ETAPAS_PROYECTO.indexOf(p.etapa)

const ORDENES: Ordenes<Proyecto> = {
  "Más recientes": (a, b) => b.orden - a.orden,
  "Precio: menor a mayor": (a, b) => desdePrecio(a) - desdePrecio(b),
  "Precio: mayor a menor": (a, b) => desdePrecio(b) - desdePrecio(a),
  "Entrega más próxima": (a, b) => cercania(a) - cercania(b),
  "Más visitados": (a, b) => b.visitas - a.visitas,
}

/** Un proyecto cumple si alguna de sus tipologías cumple. */
const cumple = (p: Proyecto, f: Filtros) => {
  const hab = parseInt(f.hab)
  return (
    normal(`${p.nombre}|${p.constructora}|${p.direccion}`).includes(
      normal(f.texto)
    ) &&
    (!f.ciudad || p.ciudad === f.ciudad) &&
    (!f.etapa || p.etapa === f.etapa) &&
    (!f.constructora || p.constructora === f.constructora) &&
    (!f.entrega || anioEntrega(p) === f.entrega) &&
    desdePrecio(p) >= f.desde &&
    (f.hasta >= PRECIO.max || desdePrecio(p) <= f.hasta) &&
    p.tipologias.some(
      (t) =>
        (!f.hab ||
          (f.hab.endsWith("+") ? t.alcobas >= hab : t.alcobas === hab)) &&
        (f.areaDesde <= AREA.min || t.area >= f.areaDesde) &&
        (f.areaHasta >= AREA.max || t.area <= f.areaHasta)
    ) &&
    f.car.every((c) => p.zonas.includes(c))
  )
}

const disponibles = (p: Proyecto) => {
  const { libres } = unidades(p)
  return `${libres} ${libres === 1 ? "unidad disponible" : "unidades disponibles"}`
}

export function ProyectosLista() {
  const { usuario: yo, puede } = useSesion()
  const lista = proyectos.useValor()
  const [aviso, setAviso] = useAviso()
  const [reasignando, setReasignando] = useState("")

  const permisos = permisosProyectos(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Proyectos" />

  const libres = lista.reduce((s, p) => s + unidades(p).libres, 0)
  const elegido = lista.find((p) => p.id === reasignando)

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Proyectos"
        subtitle={`Proyectos de constructoras: sobre planos, en construcción y de entrega inmediata. ${libres} unidades disponibles.`}
        actions={
          permisos.crear && (
            <Link href="/proyectos/nuevo" className={buttonVariants()}>
              <Plus aria-hidden />
              Nuevo proyecto
            </Link>
          )
        }
      />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <Inventario
        uno="proyecto"
        varios="proyectos"
        lista={lista}
        cumple={cumple}
        ordenes={ORDENES}
        opciones={{
          proyectos: true,
          constructoras: [...new Set(lista.map((p) => p.constructora))],
          entregas: [...new Set(lista.map(anioEntrega))].filter(Boolean).sort(),
        }}
        sinResultados="Prueba con otro nombre o quita los filtros."
        marcador={(p) => ({
          id: p.id,
          punto: p.punto,
          pin: enMillones(desdePrecio(p)),
          href: ficha(p),
          foto: p.foto,
          lugar: `${p.ciudad} · ${p.etapa}`,
          titulo: p.nombre,
          datos: medidasProyecto(p).join(" · "),
          precio: `Desde ${pesos(desdePrecio(p))}`,
        })}
        tarjeta={(p, seleccionada) => (
          <TarjetaInventario
            id={p.id}
            nombre={p.nombre}
            fotos={p.fotos ?? (p.foto ? [p.foto] : [])}
            ciudad={`${p.ciudad}, Santander`}
            detalle={p.constructora}
            medidas={medidasProyecto(p)}
            entrega={p.entrega}
            unidades={disponibles(p)}
            antesDelPrecio="Desde"
            precio={pesos(desdePrecio(p))}
            seleccionada={seleccionada}
            href={ficha(p)}
            insignias={
              <>
                <Badge variant={insigniaEtapa[p.etapa]}>{p.etapa}</Badge>
                {p.porFirmar && <Badge variant="secondary">Borrador</Badge>}
              </>
            }
            acciones={
              <AccionesProyecto
                proyecto={p}
                className="size-11 rounded-full bg-card shadow-md"
                onReasignar={() => setReasignando(p.id)}
              />
            }
          />
        )}
        tabla={(enPagina) => (
          <Table label="Lista de proyectos">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Proyecto</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Entrega</TableHead>
                <TableHead>Desde</TableHead>
                <TableHead>Disponibles</TableHead>
                <TableHead className="pr-4">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enPagina.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="pl-4">
                    <div className="flex items-center gap-3">
                      <FotoInmueble
                        foto={p.foto}
                        className="size-11 rounded-lg"
                      />
                      <div className="flex flex-col whitespace-normal">
                        <span className="font-semibold">{p.nombre}</span>
                        <span className="text-muted-foreground">
                          {p.constructora} · {p.ciudad}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={insigniaEtapa[p.etapa]}>{p.etapa}</Badge>
                    {p.porFirmar && <Badge variant="secondary">Borrador</Badge>}
                  </TableCell>
                  <TableCell>{p.entrega}</TableCell>
                  <TableCell>{pesos(desdePrecio(p))}</TableCell>
                  <TableCell>
                    {unidades(p).libres} de {unidades(p).total}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <AccionesProyecto
                      proyecto={p}
                      conFicha
                      onReasignar={() => setReasignando(p.id)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      />

      <Dialog
        open={!!elegido}
        onOpenChange={(abierto) => !abierto && setReasignando("")}
      >
        {elegido && (
          <ReasignarProyecto
            proyecto={elegido}
            onListo={(texto) => {
              setReasignando("")
              setAviso(texto)
            }}
          />
        )}
      </Dialog>
    </div>
  )
}
