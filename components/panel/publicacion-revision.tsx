"use client"

/* Una publicación: todo lo que envió el propietario, en solo consulta. Si la
   validación no pudo decidir, aquí se resuelve la excepción. */
import { ChartLine, FileText, History, Tag } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { EmptyState } from "@/components/panel/empty-state"
import { TablaOfertas, useOfertas } from "@/components/panel/ofertas-view"
import { PageHead } from "@/components/panel/page-head"
import { ContratoPublicacion } from "@/components/panel/publicacion-contrato"
import { DocumentosPublicacion } from "@/components/panel/publicacion-documentos"
import {
  DetalleExcepcion,
  ResolverExcepcion,
} from "@/components/panel/publicacion-excepcion"
import { FotografiasPublicacion } from "@/components/panel/publicacion-fotografias"
import { InformacionPublicacion } from "@/components/panel/publicacion-informacion"
import { MetricasPublicacion } from "@/components/panel/publicacion-metricas"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Label, Select } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Tip } from "@/components/ui/tooltip"
import { alcanza, ofertas, type Oferta, type Publicacion } from "@/lib/casos"
import { configuracion, habiles } from "@/lib/configuracion"
import { contratoGeneral, llenarContrato } from "@/lib/contrato"
import { useResumen } from "@/lib/inicio"
import { asesoresDe, inmuebles, pesos } from "@/lib/inmuebles"
import { metricasDe } from "@/lib/metricas"
import { firmarYPublicar, guardarEquipo } from "@/lib/publicar"
import { insigniaPublicacion } from "@/lib/publicaciones"
import { useSesion } from "@/lib/session"
import { guardarPublicacion } from "@/lib/trazabilidad"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

type Prueba = [etiqueta: string, al: () => void]

const LLENO = "No pudimos guardar: el navegador no tiene espacio."

export function PublicacionRevision() {
  const id = useSearchParams().get("id")
  const { publicaciones: lista } = useResumen()
  if (!lista) return <SinPermiso seccion="Publicaciones" />
  const p = lista.find((x) => x.id === id)
  if (!p)
    return (
      <EmptyState
        icon={FileText}
        titleAs="h1"
        title="No encontramos esa publicación"
        actions={
          <Link href="/publicaciones" className={buttonVariants()}>
            Ver publicaciones
          </Link>
        }
      >
        Puede que la lleve otra persona o que ya no exista.
      </EmptyState>
    )
  return <Detalle key={p.id} p={p} />
}

/** Qué pasa ahora y quién lo hace. */
function Siguiente({ p }: { p: Publicacion }) {
  const publicado = p.estado === "Publicado"
  const frenada = p.estado === "Ajustes" || p.estado === "Rechazado"
  const vencido = p.estado === "Borrador"
  const validada = publicado || vencido || p.estado === "Contrato"
  const plazo = habiles(configuracion.useValor().plazos.firma[0])
  const pasos: [string, string, boolean][] = [
    ["Enviada", `${p.cliente} · ${p.cuando}`, true],
    [
      "Validación",
      validada
        ? "Automática"
        : p.excepcion
          ? "No pudo decidir"
          : frenada
            ? (p.mensaje ?? "Con observaciones")
            : "En curso",
      validada,
    ],
    [
      "Contrato",
      publicado
        ? "Firmado"
        : p.bloqueada
          ? "No puede firmar: identidad sin confirmar"
          : vencido
            ? "Se venció sin firma: el propietario genera otro desde su cuenta"
            : p.estado === "Contrato"
              ? `Falta la firma del propietario, en ${plazo}. Si no firma, vuelve a Borrador`
              : "Se envía solo al validar",
      publicado,
    ],
    [
      "Publicada",
      publicado
        ? `Al firmar${p.inmueble ? ` · ${p.inmueble}` : ""}`
        : "Sale sola al firmar",
      publicado,
    ],
  ]
  return (
    <Card className="gap-3 p-5">
      <h2 className="text-xl">{publicado ? "Cómo se publicó" : "Qué sigue"}</h2>
      <ol className="flex flex-col gap-3.5">
        {pasos.map(([paso, detalle, hecho], n) => (
          <li key={paso} className="flex gap-3">
            <span
              className={
                hecho
                  ? "grid size-7 shrink-0 place-items-center rounded-full bg-success text-sm font-semibold text-background"
                  : "grid size-7 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold text-muted-foreground"
              }
            >
              {hecho ? "✓" : n + 1}
            </span>
            <span className="min-w-0">
              <b className="block">{paso}</b>
              <span className="text-muted-foreground">{detalle}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

/** Ya publicada, suma las ofertas que recibió y sus métricas. */
function EnPestanas({
  p,
  children,
}: {
  p: Publicacion
  children: React.ReactNode
}) {
  const parametros = useSearchParams()
  const todas = useOfertas()
  const esProyecto = p.tipo === "Proyecto"
  const ficha = inmuebles.useValor().find((i) => i.id === p.inmueble)
  const nombre = ficha?.titulo ?? p.titulo
  const suya = (o: Oferta) =>
    esProyecto ? o.inmueble.startsWith(`${nombre} · `) : o.inmueble === nombre
  const recibidas = todas?.filter(suya)
  /* La cuenta es de todas; quién ofertó y cuánto, solo con permiso. */
  const contadas = ofertas.useValor().filter(suya)
  const pestanas = [
    "publicacion",
    ...(recibidas ? ["ofertas"] : []),
    "metricas",
  ]
  const pedida = parametros.get("ver") ?? ""
  const [ver, setVer] = useState(
    pestanas.includes(pedida) ? pedida : "publicacion"
  )
  if (p.estado !== "Publicado") return children

  const metricas = metricasDe(p, recibidas ?? contadas)
  return (
    <Tabs
      value={ver}
      onValueChange={(v) => {
        setVer(v)
        window.history.replaceState(
          null,
          "",
          `?id=${p.id}${v === "publicacion" ? "" : `&ver=${v}`}`
        )
      }}
      className="flex flex-col gap-5"
    >
      <TabsList aria-label="Qué se ve de la publicación">
        <TabsTrigger value="publicacion">Publicación</TabsTrigger>
        {recibidas && (
          <TabsTrigger value="ofertas">
            Ofertas ({recibidas.length})
          </TabsTrigger>
        )}
        <TabsTrigger value="metricas">Métricas</TabsTrigger>
      </TabsList>
      <TabsContent value="publicacion">{children}</TabsContent>
      {recibidas && (
        <TabsContent value="ofertas">
          {recibidas.length ? (
            <TablaOfertas lista={recibidas} unidades={esProyecto} />
          ) : (
            <EmptyState icon={Tag} title="Todavía no hay ofertas">
              Aquí aparecen las que reciba.
            </EmptyState>
          )}
        </TabsContent>
      )}
      <TabsContent value="metricas" className="flex flex-col gap-5">
        {metricas.vistas ? (
          <MetricasPublicacion
            e={metricas}
            precio={p.precio}
            proyecto={esProyecto}
            conOfertas={!!recibidas}
          />
        ) : (
          <EmptyState icon={ChartLine} title="Todavía no hay métricas">
            Aparecen cuando alguien vea la publicación en el sitio.
          </EmptyState>
        )}
      </TabsContent>
    </Tabs>
  )
}

function Detalle({ p }: { p: Publicacion }) {
  const { usuario, puede } = useSesion()
  const equipo = usuarios.useValor()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const [asesor, setAsesor] = useState(p.asesor)
  const [nota, setNota] = useState(p.nota ?? "")
  const [motivo, setMotivo] = useState("")
  const [aviso, setAviso] = useState("")
  const [estadoEquipo, setEstadoEquipo] = useState("")
  const plazoFirma = habiles(configuracion.useValor().plazos.firma[0])

  const permitido = alcanza(usuario?.id, puede)(
    "aprobar-o-devolver-cualquier-publicacion",
    "aprobar-o-devolver-solo-sus-publicaciones"
  )(p)
  const asigna =
    puede("asignar-cualquier-publicacion-a-otro-usuario") ||
    puede("asignar-sus-publicaciones-a-otro-usuario")
  const anota =
    permitido ||
    alcanza(usuario?.id, puede)(
      "modificar-cualquier-publicacion",
      "modificar-solo-sus-publicaciones"
    )(p)
  const cambiado = asesor !== p.asesor || nota.trim() !== (p.nota ?? "")
  /* Poner el primer asesor o la primera nota no es corregir nada. */
  const pideMotivo =
    (!!p.asesor && asesor !== p.asesor) || (!!p.nota && nota.trim() !== p.nota)
  /* Quien ya la lleva sigue en la lista aunque no sea asesor. */
  const elegibles = asesoresDe(equipo)
  const asesores = [
    ...elegibles,
    ...equipo.filter((u) => u.id === p.asesor && !elegibles.includes(u)),
  ]

  function guardar() {
    if (pideMotivo && !motivo.trim())
      return setEstadoEquipo("Escribe por qué haces el cambio.")
    const guardado = guardarEquipo(
      p,
      { asesor, nota: nota.trim() || undefined },
      quien,
      motivo
    )
    if (guardado) setMotivo("")
    setEstadoEquipo(guardado ? "Guardamos los cambios." : LLENO)
  }

  /* Sin servidor, lo que hacen la plataforma y el propietario se simula. */
  const pruebas: Partial<Record<Publicacion["estado"], Prueba[]>> = {
    Validación: [
      [
        "la validación termina",
        () => {
          guardarPublicacion(
            { ...p, estado: "Contrato" },
            "Validación automática"
          )
          setAviso(`Documentos validados: ${p.cliente} ya puede firmar.`)
        },
      ],
    ],
    Ajustes: [
      [
        "llega la corrección",
        () => {
          guardarPublicacion(
            { ...p, estado: "Contrato", mensaje: undefined },
            "Validación automática"
          )
          setAviso(`La corrección pasó: ${p.cliente} ya puede firmar.`)
        },
      ],
    ],
    Contrato: [
      [
        "el propietario firma",
        () => {
          const listo = firmarYPublicar(p)
          setAviso(
            listo
              ? `${p.cliente} firmó y se publicó sola${listo.inmueble ? `, con el código ${listo.inmueble}` : ""}.`
              : LLENO
          )
        },
      ],
      [
        "se vence el plazo sin firma",
        () =>
          setAviso(
            guardarPublicacion(
              {
                ...p,
                estado: "Borrador",
                contrato: undefined,
                mensaje: `No se firmó el contrato en ${plazoFirma}.`,
              },
              "Plataforma"
            )
              ? `Volvió a Borrador y le avisamos a ${p.cliente}. Sus datos y documentos se conservan.`
              : LLENO
          ),
      ],
    ],
    Borrador: [
      [
        "el propietario genera otro contrato",
        () =>
          setAviso(
            guardarPublicacion(
              {
                ...p,
                estado: "Contrato",
                mensaje: undefined,
                contrato: llenarContrato(contratoGeneral.leer(), p),
              },
              p.cliente
            )
              ? `Contrato nuevo: ${p.cliente} tiene otros ${plazoFirma} para firmar.`
              : LLENO
          ),
      ],
    ],
  }
  const simular =
    !p.excepcion && !p.bloqueada && permitido ? pruebas[p.estado] : undefined

  return (
    <>
      <Volver href="/publicaciones" />
      <PageHead
        title={p.titulo}
        subtitle={`${p.ciudad} · ${pesos(p.precio)} · enviada ${p.cuando} por ${p.cliente}`}
        actions={
          <>
            {p.excepcion && <Badge variant="info">Excepción</Badge>}
            <Badge variant={insigniaPublicacion[p.estado]}>{p.estado}</Badge>
            <Tip label="Trazabilidad">
              <Link
                href={`/publicaciones/trazabilidad?id=${p.id}`}
                aria-label="Trazabilidad"
                className={buttonVariants({
                  variant: "outline",
                  size: "icon-sm",
                })}
              >
                <History aria-hidden />
              </Link>
            </Tip>
          </>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <EnPestanas p={p}>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-5">
            {p.excepcion && <DetalleExcepcion p={p} />}
            {(p.pideFotos || p.sesion) && (
              <FotografiasPublicacion p={p} puede={anota} />
            )}
            <InformacionPublicacion p={p} />
            <DocumentosPublicacion p={p} />
            <ContratoPublicacion p={p} />
          </div>

          <aside className="flex min-w-0 flex-col gap-5">
            {p.excepcion && (
              <Card className="gap-3 p-5">
                <h2 className="text-xl">Qué hacer</h2>
                {permitido ? (
                  <ResolverExcepcion p={p} quien={quien} onListo={setAviso} />
                ) : (
                  <p className="text-muted-foreground">
                    Tu tipo de usuario no puede resolver esta excepción.
                  </p>
                )}
              </Card>
            )}
            <Siguiente p={p} />
            {simular?.map(([etiqueta, al]) => (
              <Button
                key={etiqueta}
                variant="ghost"
                className="h-auto min-h-8 whitespace-normal"
                onClick={al}
              >
                Modo de prueba: {etiqueta}
              </Button>
            ))}
            <Card className="gap-3 p-5">
              <h2 className="text-xl">Equipo</h2>
              <Field>
                <Label htmlFor="asesor">Asesor responsable</Label>
                <Select
                  id="asesor"
                  value={asesor}
                  disabled={!asigna}
                  onChange={(e) => {
                    setAsesor(e.target.value)
                    setEstadoEquipo("")
                  }}
                >
                  {!p.asesor && <option value="">Sin asignar</option>}
                  {asesores.map((u) => (
                    <option key={u.id} value={u.id}>
                      {nombreCompleto(u)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field>
                <Label htmlFor="nota">Nota interna (opcional)</Label>
                <Textarea
                  id="nota"
                  rows={3}
                  placeholder="Solo la ve el equipo de Serrano"
                  value={nota}
                  disabled={!anota}
                  onChange={(e) => {
                    setNota(e.target.value)
                    setEstadoEquipo("")
                  }}
                />
              </Field>
              {pideMotivo && (
                <CampoMotivo
                  id="motivo-cambio"
                  value={motivo}
                  onChange={(v) => {
                    setMotivo(v)
                    setEstadoEquipo("")
                  }}
                />
              )}
              {(asigna || anota) && (
                <Button
                  variant="outline"
                  disabled={!cambiado}
                  onClick={guardar}
                >
                  Guardar cambios
                </Button>
              )}
              <p
                role="status"
                className="text-sm text-muted-foreground empty:hidden"
              >
                {estadoEquipo}
              </p>
            </Card>
          </aside>
        </div>
      </EnPestanas>
    </>
  )
}
