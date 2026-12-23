"use client"

import { Upload, History } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { Filas } from "@/components/panel/formulario"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { Volver } from "@/components/panel/volver"
import { Reasignar } from "@/components/panel/inmueble-dialogos"
import {
  DatosPropietario,
  DocumentosInmueble,
} from "@/components/panel/inmueble-cliente"
import { SinInmueble } from "@/components/panel/sin-inmueble"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tip } from "@/components/ui/tooltip"
import { useAviso } from "@/lib/aviso"
import { chats } from "@/lib/asistente-ia"
import { clientes, nombreCliente, permisosClientes } from "@/lib/clientes"
import { conversaciones, permisosConversaciones } from "@/lib/conversaciones"
import { useResumen } from "@/lib/inicio"
import {
  estaPublicado,
  guardarInmueble,
  insigniaDisponibilidad,
  insigniaSitio,
  inmuebles,
  noSeVe,
  permisosInmuebles,
  pesos,
  precioDe,
  requisitos,
  TOTAL_PORTALES,
  type Inmueble,
} from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const enlace =
  "font-semibold underline underline-offset-4 hover:text-muted-foreground"

const ACCIONES = {
  oferta: ["Ver oferta", "/ofertas"],
  agenda: ["Agenda", "/agenda"],
  chat: ["Abrir", "/conversaciones"],
} as const

function Seccion({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <Card className="gap-3 p-5">
      <h2 className="text-xl">{titulo}</h2>
      {children}
    </Card>
  )
}

function Persona({
  nombre,
  detalle,
  accion,
}: {
  nombre: string
  detalle: string
  accion?: React.ReactNode
}) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-border py-2 text-sm last:border-0">
      <span className="flex flex-col">
        <span className="font-semibold">{nombre}</span>
        <span className="text-muted-foreground">{detalle}</span>
      </span>
      {accion}
    </li>
  )
}

export function InmuebleFicha() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const inmueble = inmuebles.useValor().find((i) => i.id === id)
  const permisos = permisosInmuebles(yo, puede)

  if (!permisos.seccion) return <SinPermiso seccion="Usados" />
  if (!inmueble) return <SinInmueble />
  if (!permisos.ver(inmueble)) return <SinPermiso seccion="Usados" />
  return <Ficha key={inmueble.id} i={inmueble} />
}

function Ficha({ i }: { i: Inmueble }) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosInmuebles(yo, puede)
  const asesor = usuarios.useValor().find((u) => u.id === i.asesor)
  const personas = clientes.useValor().filter(permisosClientes(yo, puede).ver)
  const dueno = personas.find((c) => c.clave === i.propietario)
  const charlas = conversaciones.useValor()
  const losChats = chats.useValor()
  const veChats = permisosConversaciones(yo, puede)
  function chatDe(nombre: string) {
    const charla = charlas.find((c) => c.cliente === nombre && veChats.ver(c))
    if (charla) return `/conversaciones?id=${charla.id}`
    const chat = veChats.asistente && losChats.find((c) => c.cliente === nombre)
    return chat ? `/conversaciones/asistente?id=${chat.id}` : ""
  }
  /* Los que llegaron por la plataforma y los que vinculó el equipo. */
  const deLaPlataforma = i.interesados ?? []
  const interesados = [
    ...deLaPlataforma.map((c) => ({
      ...c,
      texto: ACCIONES[c.accion][0] as string,
      href:
        c.accion === "chat"
          ? chatDe(c.nombre)
          : (ACCIONES[c.accion][1] as string),
    })),
    ...personas.flatMap((c) => {
      const v = c.vinculos.find((x) => x.inmueble === i.id)
      return v && !deLaPlataforma.some((x) => x.nombre === c.clave)
        ? [
            {
              nombre: nombreCliente(c),
              detalle: v.relacion,
              texto: "Ver",
              href: `/clientes/ficha?id=${c.id}`,
            },
          ]
        : []
    }),
  ]
  /* Lo que cambió el propietario y todavía no se aplica. */
  const porDecidir = useResumen().cambios?.filter(
    (c) =>
      c.inmueble === i.id &&
      (c.estado === "No pasó" || c.estado === "Espera soporte")
  )
  const [aviso, setAviso] = useAviso()
  const [dialogo, setDialogo] = useState<"reasignar" | null>(null)

  const modificar = permisos.modificar(i)
  const lista = requisitos(i)
  const faltan = lista.filter((r) => !r.listo)
  const porPublicar =
    !estaPublicado(i.sitio) && !noSeVe(i.disponibilidad) && faltan.length > 0
  /* Solo queda la firma. */
  const porFirmar = !!i.porFirmar && faltan.length === 1

  function cerrar(texto: string) {
    setDialogo(null)
    setAviso(texto)
  }

  /* Sin servidor, la firma del propietario se simula. */
  function firmar() {
    setAviso(
      guardarInmueble(
        { ...i, porFirmar: undefined },
        `${i.propietario} firmó el contrato.`
      )
        ? `${i.propietario} firmó y se publicó solo.`
        : "No pudimos guardar: el navegador no tiene espacio."
    )
  }

  const editar = modificar && (
    <Link href={`/inmuebles/modificar?id=${i.id}`} className={buttonVariants()}>
      Editar
    </Link>
  )

  const paraPublicar = (
    <Seccion titulo="Para publicarlo">
      <ul className="flex flex-col">
        {lista.map((r) => (
          <Persona
            key={r.nombre}
            nombre={r.nombre}
            detalle={r.detalle ?? ""}
            accion={
              <Badge variant={r.listo ? "success" : "secondary"}>
                {r.listo ? "Listo" : "Pendiente"}
              </Badge>
            }
          />
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        {porFirmar
          ? `Falta que ${i.propietario} firme el contrato desde su cuenta. Al firmar se publica solo.`
          : "La IA valida los documentos. Después el propietario firma y se publica solo."}
      </p>
      {porFirmar && modificar && (
        <Button
          variant="ghost"
          className="h-auto min-h-8 whitespace-normal"
          onClick={firmar}
        >
          Modo de prueba: el propietario firma
        </Button>
      )}
    </Seccion>
  )

  return (
    <>
      <Volver href="/inmuebles" texto="Volver a usados" />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      {porDecidir?.map((c) => (
        <Card key={c.id} className="gap-3 border-l-[6px] border-primary p-5">
          <h2 className="text-xl">
            {c.estado === "No pasó"
              ? "Un cambio del propietario no pasó la validación"
              : "Un cambio del propietario espera un soporte"}
          </h2>
          <p>
            {c.resumen}: {c.problema} El sitio sigue mostrando los datos de
            antes.
          </p>
          <Link
            href={`/inmuebles/cambio?id=${c.id}`}
            className={buttonVariants({
              variant: c.estado === "No pasó" ? "default" : "outline",
              className: "self-start",
            })}
          >
            {c.estado === "No pasó" ? "Resolver" : "Ver el cambio"}
          </Link>
        </Card>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <FotoInmueble
            foto={i.fotos[0]}
            className="size-[72px] rounded-xl max-sm:hidden"
          />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[clamp(26px,3.1vw,34px)] leading-tight">
              {i.titulo}
            </h1>
            <p className="text-lg text-muted-foreground">
              {i.id} · {i.ciudad}, Santander · Estrato {i.estrato}
            </p>
            <p className="flex flex-wrap gap-2">
              <Badge variant={insigniaDisponibilidad[i.disponibilidad]}>
                {i.disponibilidad}
              </Badge>
              <Badge variant={insigniaSitio[i.sitio]}>{i.sitio}</Badge>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Tip label="Trazabilidad">
            <Link
              href={`/inmuebles/trazabilidad?id=${i.id}`}
              aria-label="Trazabilidad"
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              <History aria-hidden />
            </Link>
          </Tip>
          {permisos.asignar && (
            <Button variant="outline" onClick={() => setDialogo("reasignar")}>
              Reasignar
            </Button>
          )}
          {editar}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Seccion titulo={`Fotos · ${i.fotos.length}`}>
            {!i.fotos.length ? (
              <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-input bg-muted/40 px-4 py-8 text-center">
                <Upload aria-hidden className="size-[22px]" />
                <p className="font-semibold">Todavía no tiene fotos</p>
                <p className="text-sm text-muted-foreground">
                  Son opcionales: sin ellas se ve una imagen genérica. JPG o
                  PNG, hasta 10 MB cada una.
                </p>
                {modificar && (
                  <Link
                    href={`/inmuebles/fotos?id=${i.id}`}
                    className={buttonVariants()}
                  >
                    Subir fotos
                  </Link>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2 sm:h-[300px] sm:grid-rows-2">
                  {i.fotos.slice(0, 5).map((foto, n) => (
                    <FotoInmueble
                      key={foto.id}
                      foto={foto}
                      alt={`Foto ${n + 1}`}
                      className={
                        n === 0
                          ? "col-span-4 h-[220px] w-full rounded-lg sm:col-span-2 sm:row-span-2 sm:h-full sm:min-h-0"
                          : "h-16 w-full rounded-lg sm:h-full sm:min-h-0"
                      }
                    />
                  ))}
                </div>
                {modificar && (
                  <Link
                    href={`/inmuebles/fotos?id=${i.id}`}
                    className={`${buttonVariants({ variant: "outline", size: "sm" })} self-start`}
                  >
                    Gestionar fotos
                  </Link>
                )}
              </>
            )}
          </Seccion>

          <Detalles i={i} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {porPublicar && paraPublicar}
          <>
            <Seccion titulo="Precio">
              <p className="font-heading text-[28px] leading-tight font-semibold">
                {precioDe(i)}
              </p>
              {i.administracion && (
                <p className="text-sm text-muted-foreground">
                  Administración {pesos(i.administracion)} al mes
                </p>
              )}
            </Seccion>

            <Seccion titulo="Publicación">
              <Filas
                filas={[
                  [
                    "En el sitio",
                    estaPublicado(i.sitio) ? "Publicado" : i.sitio,
                  ],
                  ...(i.etiqueta
                    ? [["Etiqueta", i.etiqueta] as [string, string]]
                    : []),
                  ["Exclusividad", i.exclusiva ? "Sí" : "No"],
                  ["Visitas en la web", i.visitas],
                  [
                    "Portales",
                    i.portales ? (
                      <span className="flex gap-4">
                        {i.portales} de {TOTAL_PORTALES}
                        <Link href="/configuracion/portales" className={enlace}>
                          Ver
                        </Link>
                      </span>
                    ) : i.aPortales && estaPublicado(i.sitio) ? (
                      "Por enviar"
                    ) : (
                      "Ninguno"
                    ),
                  ],
                ]}
              />
            </Seccion>

            <Seccion titulo="Datos del propietario">
              <DatosPropietario i={i} />
            </Seccion>

            <Seccion titulo="Responsables">
              <ul className="flex flex-col">
                <Persona
                  nombre={i.propietario}
                  detalle="Propietaria o propietario"
                  accion={
                    dueno && (
                      <Link
                        href={`/clientes/ficha?id=${dueno.id}`}
                        className={`${enlace} text-sm`}
                      >
                        Ver
                      </Link>
                    )
                  }
                />
                <Persona
                  nombre={asesor ? nombreCompleto(asesor) : "Sin asignar"}
                  detalle="Asesoría asignada"
                  accion={
                    permisos.asignar && (
                      <button
                        type="button"
                        onClick={() => setDialogo("reasignar")}
                        className={`${enlace} cursor-pointer text-sm`}
                      >
                        Cambiar
                      </button>
                    )
                  }
                />
              </ul>
            </Seccion>

            {interesados.length > 0 && (
              <Seccion titulo={`Clientes interesados · ${interesados.length}`}>
                <ul className="flex flex-col">
                  {interesados.map((c) => (
                    <Persona
                      key={c.nombre}
                      nombre={c.nombre}
                      detalle={c.detalle}
                      accion={
                        c.href && (
                          <Link href={c.href} className={`${enlace} text-sm`}>
                            {c.texto}
                          </Link>
                        )
                      }
                    />
                  ))}
                </ul>
              </Seccion>
            )}

            {i.nota && (
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Nota interna:
                </span>{" "}
                {i.nota}
              </p>
            )}
            {i.publicadoPor && (
              <p className="text-sm text-muted-foreground">
                Entró solo al inventario al firmar {i.publicadoPor}.{" "}
                <Link href="/publicaciones" className={enlace}>
                  Ver la publicación
                </Link>
              </p>
            )}
          </>
        </div>
      </div>

      <Dialog
        open={!!dialogo}
        onOpenChange={(abierto) => !abierto && setDialogo(null)}
      >
        {dialogo === "reasignar" && <Reasignar inmueble={i} onListo={cerrar} />}
      </Dialog>
    </>
  )
}

function Detalles({ i }: { i: Inmueble }) {
  const m2 = (n?: number) => (n ? `${n} m²` : undefined)
  const ficha = (
    [
      ["Tipo", i.tipo],
      ["Área construida", m2(i.areaConstruida)],
      ["Área privada", m2(i.areaPrivada)],
      ["Área total", m2(i.areaTotal)],
      ["Alcobas", i.alcobas],
      ["Baños", i.banos],
      ["Garajes", i.garajes],
      ["Estrato", i.estrato],
      ["Año de construcción", i.anio],
      ["Piso", i.piso],
      ["Administración", i.administracion && pesos(i.administracion)],
      ["Dirección", i.direccion],
      ["Comuna", i.comuna],
      ["Conjunto", i.conjunto],
      ["Número del inmueble", i.numero],
      ["Vista", i.vista],
      ["Deuda", i.gravamen],
      ["Entidad financiera", i.entidad],
      ["Valor de la deuda", i.deuda && pesos(i.deuda)],
      ["Ocupación", i.ocupacion],
      ["Fecha de entrega", i.entrega?.split("-").reverse().join("/")],
      ["Canon que paga hoy", i.canonActual && pesos(i.canonActual)],
    ] as [string, string | number | undefined][]
  ).filter((f): f is [string, string | number] => f[1] !== undefined)

  return (
    <>
      <Seccion titulo="Ficha técnica">
        <Filas filas={ficha} />
      </Seccion>

      {i.caracteristicas.length > 0 && (
        <Seccion titulo="Características">
          <ul className="flex flex-wrap gap-2">
            {i.caracteristicas.map((c) => (
              <li key={c}>
                <Badge variant="outline" className="h-7 bg-muted px-3">
                  {c}
                </Badge>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      {i.cercanos && (
        <Seccion titulo="Sitios cercanos">
          <ul className="list-inside list-disc text-sm">
            {i.cercanos.split("\n").map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Seccion>
      )}

      <Seccion titulo="Documentos">
        <DocumentosInmueble i={i} />
      </Seccion>

      {i.observaciones && (
        <Seccion titulo="Observaciones del cliente">
          <p className="text-sm whitespace-pre-line">{i.observaciones}</p>
        </Seccion>
      )}

      <Seccion titulo="Descripción">
        <Tabs defaultValue="es" className="flex flex-col gap-4">
          <TabsList aria-label="Idioma de la descripción">
            <TabsTrigger value="es">Español</TabsTrigger>
            <TabsTrigger value="en">Inglés</TabsTrigger>
          </TabsList>
          <TabsContent value="es">
            <p className="text-sm whitespace-pre-line">{i.descripcion}</p>
          </TabsContent>
          <TabsContent value="en">
            {i.descripcionEn ? (
              <p lang="en" className="text-sm whitespace-pre-line">
                {i.descripcionEn}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Sin descripción en inglés: el sitio en inglés muestra la de
                español.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </Seccion>
    </>
  )
}
