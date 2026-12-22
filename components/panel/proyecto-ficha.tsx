"use client"

import { Building2, History } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { ReasignarProyecto } from "@/components/panel/proyecto-acciones"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tip } from "@/components/ui/tooltip"
import { useAviso } from "@/lib/aviso"
import { documentosQueFaltan } from "@/lib/configuracion"
import { pesos } from "@/lib/inmuebles"
import {
  desdePrecio,
  guardarProyecto,
  insigniaEtapa,
  permisosProyectos,
  proyectos,
  unidades,
} from "@/lib/proyectos"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

export function ProyectoFicha() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const p = proyectos.useValor().find((x) => x.id === id)
  const equipo = usuarios.useValor()

  const [aviso, setAviso] = useAviso()
  const [reasignando, setReasignando] = useState(false)

  const permisos = permisosProyectos(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Proyectos" />
  if (!p)
    return (
      <EmptyState
        icon={Building2}
        title="No encontramos ese proyecto"
        actions={
          <Link href="/proyectos" className={buttonVariants()}>
            Ver proyectos
          </Link>
        }
      >
        Puede que la dirección esté mal escrita.
      </EmptyState>
    )

  const asesor = equipo.find((u) => u.id === p.asesor)
  const { total, libres } = unidades(p)
  const faltan = documentosQueFaltan(p.documentos, "Proyectos", "Constructoras")
  const datos: [string, string][] = [
    ["Constructora", p.constructora],
    ["Entrega", p.entrega],
    ["Torres", String(p.torres)],
    ["Pisos por torre", String(p.pisos)],
    ["Estrato", String(p.estrato)],
    ["Barrio", p.barrio],
    ...(p.comuna ? [["Comuna", p.comuna] as [string, string]] : []),
    ["Dirección", p.direccion],
    ["Unidades disponibles", `${libres} de ${total}`],
    ["Asesoría", asesor ? nombreCompleto(asesor) : "Sin asignar"],
    ["Visitas en la web", String(p.visitas)],
  ]

  return (
    <>
      <Volver href="/proyectos" texto="Volver a proyectos" />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[clamp(26px,3.1vw,34px)] leading-tight">
            {p.nombre}
          </h1>
          <p className="text-lg text-muted-foreground">
            {p.id} · {p.ciudad}, Santander
          </p>
          <p className="flex flex-wrap gap-2">
            <Badge variant={insigniaEtapa[p.etapa]}>{p.etapa}</Badge>
            {p.porFirmar && <Badge variant="secondary">Borrador</Badge>}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Tip label="Trazabilidad">
            <Link
              href={`/proyectos/trazabilidad?id=${p.id}`}
              aria-label="Trazabilidad"
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              <History aria-hidden />
            </Link>
          </Tip>
          {permisos.asignar && (
            <Button variant="outline" onClick={() => setReasignando(true)}>
              Reasignar
            </Button>
          )}
          {permisos.modificar(p) && (
            <Link
              href={`/proyectos/modificar?id=${p.id}`}
              className={buttonVariants()}
            >
              Editar
            </Link>
          )}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="overflow-hidden p-0">
            <FotoInmueble
              foto={p.foto}
              alt={`Fachada de ${p.nombre}`}
              className="h-[300px] w-full"
            />
          </Card>
          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Tipologías</h2>
            <Table label={`Tipologías de ${p.nombre}`}>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Área</TableHead>
                  <TableHead>Alcobas</TableHead>
                  <TableHead>Baños</TableHead>
                  <TableHead>Precio</TableHead>
                  <TableHead>Disponibles</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.tipologias.map((t) => (
                  <TableRow key={t.nombre}>
                    <TableCell className="font-semibold">{t.nombre}</TableCell>
                    <TableCell>{t.area} m²</TableCell>
                    <TableCell>{t.alcobas}</TableCell>
                    <TableCell>{t.banos}</TableCell>
                    <TableCell>{pesos(t.precio)}</TableCell>
                    <TableCell>
                      {t.disponibles} de {t.unidades}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Zonas comunes</h2>
            <ul className="flex flex-wrap gap-2">
              {p.zonas.map((z) => (
                <li key={z}>
                  <Badge variant="outline" className="h-7 bg-muted px-3">
                    {z}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Descripción</h2>
            <p className="text-sm">{p.descripcion}</p>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {p.porFirmar && (
            <Card className="gap-3 p-6">
              <h2 className="text-[22px]">Para publicarlo</h2>
              <p className="text-sm text-muted-foreground">
                {faltan
                  ? `${faltan === 1 ? "Falta 1 documento" : `Faltan ${faltan} documentos`}. La IA los valida y después firma el representante legal.`
                  : "Falta que el representante legal firme el contrato desde su cuenta. Al firmar se publica solo."}
              </p>
              {!faltan && permisos.modificar(p) && (
                <Button
                  variant="ghost"
                  className="h-auto min-h-8 whitespace-normal"
                  onClick={() =>
                    setAviso(
                      guardarProyecto(
                        { ...p, porFirmar: undefined },
                        `Firmó ${p.constructora}.`
                      )
                        ? `${p.constructora} firmó y el proyecto se publicó solo.`
                        : "No pudimos guardar: el navegador no tiene espacio."
                    )
                  }
                >
                  Modo de prueba: el representante legal firma
                </Button>
              )}
            </Card>
          )}
          <Card className="gap-2 p-6">
            <h2 className="text-[22px]">Precio</h2>
            <p className="font-heading text-[28px] leading-tight font-semibold">
              Desde {pesos(desdePrecio(p))}
            </p>
          </Card>
          {[
            {
              titulo: "Información financiera",
              filas: [
                ["Separación", pesos(p.separacion)],
                ["Cuota inicial", p.cuotaInicial],
                ["Cuotas durante la obra", p.cuotasObra],
                ["Fiduciaria", p.fiduciaria || "—"],
                ["Crédito hipotecario", p.credito ? "Sí" : "No"],
                ["Leasing habitacional", p.leasing ? "Sí" : "No"],
                ["Subsidios de vivienda", p.subsidios ? "Sí" : "No"],
                ["Ahorro programado (AFC)", p.ahorro ? "Sí" : "No"],
              ],
            },
            {
              titulo: "Representante legal",
              filas: [
                ["Nombre", `${p.contacto.nombre} ${p.contacto.apellido}`],
                ["Teléfono", p.contacto.telefono],
                ["Correo", p.contacto.correo || "—"],
              ],
            },
          ].map(({ titulo, filas }) => (
            <Card key={titulo} className="gap-2 p-6">
              <h2 className="text-[22px]">{titulo}</h2>
              <dl className="flex flex-col text-sm">
                {filas.map(([dato, valor]) => (
                  <div
                    key={dato}
                    className="flex flex-wrap justify-between gap-x-4 border-b border-border py-3 last:border-0"
                  >
                    <dt className="text-muted-foreground">{dato}</dt>
                    <dd className="ml-auto text-right font-semibold">
                      {valor}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          ))}
          <Card className="gap-2 p-6">
            <h2 className="text-[22px]">Documentos recibidos</h2>
            <p className="text-sm">
              {p.documentos.length ? p.documentos.join(" · ") : "Ninguno"}
            </p>
            {p.observaciones && (
              <p className="text-sm text-muted-foreground">{p.observaciones}</p>
            )}
          </Card>
          <Card className="gap-2 p-6">
            <h2 className="text-[22px]">Datos del proyecto</h2>
            <dl className="flex flex-col text-sm">
              {datos.map(([dato, valor]) => (
                <div
                  key={dato}
                  className="flex flex-wrap justify-between gap-x-4 border-b border-border py-3 last:border-0"
                >
                  <dt className="text-muted-foreground">{dato}</dt>
                  <dd className="ml-auto text-right font-semibold">{valor}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      <Dialog open={reasignando} onOpenChange={setReasignando}>
        {reasignando && (
          <ReasignarProyecto
            proyecto={p}
            onListo={(texto) => {
              setReasignando(false)
              setAviso(texto)
            }}
          />
        )}
      </Dialog>
    </>
  )
}
