"use client"

/* Todo lo que envió el propietario, para revisarlo antes de decidir. */
import Link from "next/link"
import { useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { DatosPropietario, Filas } from "@/components/panel/inmueble-cliente"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { Publicacion } from "@/lib/casos"
import { configuracion, pct } from "@/lib/configuracion"
import { pesos } from "@/lib/inmuebles"
import { proyectos, unidades } from "@/lib/proyectos"
import { detalleDe } from "@/lib/publicacion-detalle"
import { cn } from "@/lib/utils"

function Grupo({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4">
      <h3 className="text-[19px]">{titulo}</h3>
      {children}
    </section>
  )
}

export function InformacionPublicacion({ p }: { p: Publicacion }) {
  const i = detalleDe(p)
  const fotos = i.fotos ?? []
  const [foto, setFoto] = useState(0)
  const config = configuracion.useValor()
  const proyecto = proyectos.useValor().find((x) => x.nombre === p.titulo)
  const esProyecto = p.tipo === "Proyecto"
  const si = (v: unknown, texto: string): [string, string][] =>
    v === undefined ? [] : [[texto, String(v)]]

  return (
    <Card className="gap-4 p-5">
      <h2 className="text-[22px]">Lo que envió</h2>
      <FotoInmueble
        foto={fotos[foto]}
        className="aspect-[16/9] w-full rounded-lg object-cover"
      />
      <div className="grid grid-cols-5 gap-2">
        {fotos.map((f, k) => (
          <button
            key={f.id}
            type="button"
            aria-label={`Ver foto ${k + 1}`}
            aria-pressed={k === foto}
            onClick={() => setFoto(k)}
            className={cn(
              "cursor-pointer overflow-hidden rounded-md border-2 border-transparent",
              k === foto && "border-primary"
            )}
          >
            <FotoInmueble
              foto={f}
              className="aspect-[4/3] w-full object-cover"
            />
          </button>
        ))}
      </div>

      {esProyecto ? (
        <Grupo titulo="Proyecto">
          {proyecto ? (
            <>
              <Filas
                filas={[
                  ["Constructora", proyecto.constructora],
                  ["Ciudad", proyecto.ciudad],
                  ["Barrio", proyecto.barrio],
                  ["Dirección", proyecto.direccion],
                  ["Etapa", proyecto.etapa],
                  ["Entrega", proyecto.entrega],
                  ["Unidades", String(unidades(proyecto).total)],
                  ["Precio desde", pesos(p.precio)],
                  ["Amenidades", proyecto.zonas.join(", ")],
                  ["Descripción", proyecto.descripcion],
                ]}
              />
              <Link
                href={`/proyectos/ficha?id=${proyecto.id}`}
                className={buttonVariants({
                  variant: "outline",
                  className: "self-start",
                })}
              >
                Ver ficha completa del proyecto
              </Link>
            </>
          ) : (
            <Filas
              filas={[
                ["Constructora", p.cliente],
                ["Ciudad", p.ciudad],
                ["Precio desde", pesos(p.precio)],
              ]}
            />
          )}
        </Grupo>
      ) : (
        <>
          <Grupo titulo="Inmueble">
            <Filas
              filas={[
                ["Tipo", i.tipo],
                ["Estado", i.estado],
                ...si(i.alcobas, "Habitaciones"),
                ...si(i.banos, "Baños"),
                ...si(i.garajes, "Parqueaderos"),
                ["Área total", `${i.areaTotal} m²`],
                ...si(
                  i.areaConstruida && `${i.areaConstruida} m²`,
                  "Área construida"
                ),
                ...si(i.areaPrivada && `${i.areaPrivada} m²`, "Área privada"),
                ["Estrato", String(i.estrato)],
                ...si(i.piso, "Piso"),
                ...si(i.anio, "Año de construcción"),
                ...si(
                  i.caracteristicas.join(", ") || undefined,
                  "Características"
                ),
              ]}
            />
          </Grupo>
          <Grupo titulo="Ubicación">
            <Filas
              filas={[
                ["Ciudad", i.ciudad],
                ["Barrio", i.zona],
                ...si(i.conjunto, "Conjunto"),
                ...si(i.numero, "Número"),
                ["Dirección", i.direccion],
                ["Sitios cercanos", i.cercanos?.split("\n").join(", ")],
              ]}
            />
          </Grupo>
          <Grupo titulo="Precio y disponibilidad">
            <Filas
              filas={[
                ["Precio de venta", pesos(p.precio)],
                ...si(
                  i.administracion && pesos(i.administracion),
                  "Administración"
                ),
                [
                  `Gastos notariales, ${pct(config.gastos.notaria)}`,
                  pesos(Math.round(p.precio * config.gastos.notaria)),
                ],
                [
                  `Retención en la fuente, ${pct(config.gastos.retencion)}`,
                  pesos(Math.round(p.precio * config.gastos.retencion)),
                ],
                ["Situación", i.gravamen],
                ["Ocupación", i.ocupacion],
              ]}
            />
          </Grupo>
          <Grupo titulo="Propietario">
            <b>{i.propietario}</b>
            <DatosPropietario i={i} />
          </Grupo>
          <Grupo titulo="Descripción">
            <p>{i.descripcion}</p>
          </Grupo>
        </>
      )}
    </Card>
  )
}
