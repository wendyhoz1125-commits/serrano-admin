"use client"

/* La ficha de un cliente: qué sigue, qué ha pasado y qué tiene en la plataforma. */
import { History, UserX } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import {
  CambiarAsesor,
  CambiarFecha,
  ClienteFormulario,
  MoverEtapa,
  QueBusca,
  QuitarVinculo,
  RegistrarGestion,
  useCasos,
  VincularInmueble,
  type Ventana,
} from "@/components/panel/cliente-ventanas"
import { ClienteAvatar } from "@/components/panel/clientes-view"
import { EmptyState } from "@/components/panel/empty-state"
import { Filas } from "@/components/panel/inmueble-cliente"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tip } from "@/components/ui/tooltip"
import { dejarAviso, useAviso } from "@/lib/aviso"
import { abierta, alcanza } from "@/lib/casos"
import {
  casosDe,
  clientes,
  cuandoEs,
  cuantosDias,
  diasDesde,
  digitos,
  embudos,
  guardarCliente,
  haceCuanto,
  insigniaEtapaCliente,
  movimientosDe,
  nombreCliente,
  permisosClientes,
  ultimoContacto,
  vinculadosDe,
  type Cliente,
} from "@/lib/clientes"
import { cierreDe } from "@/lib/conversaciones"
import { permisosInmuebles, pesos } from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const enlace =
  "cursor-pointer text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"
const EN_FICHA = 6
const CLASES = ["Todo", "Gestiones", "Plataforma"] as const

const QUIERE = {
  Compra: "Quiere comprar",
  Venta: "Quiere vender",
  "Compra y venta": "Quiere comprar y vender",
}

function Seccion({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <Card className="gap-4 p-6">
      <h2 className="text-[22px]">{titulo}</h2>
      {children}
    </Card>
  )
}

function Fila({
  titulo,
  detalle,
  children,
}: {
  titulo: string
  detalle: string
  children?: React.ReactNode
}) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-border py-3 text-sm first:pt-0 last:border-0 last:pb-0">
      <span className="flex min-w-0 flex-col">
        <b>{titulo}</b>
        <span className="break-words text-muted-foreground">{detalle}</span>
      </span>
      {children && <span className="flex shrink-0 gap-4">{children}</span>}
    </li>
  )
}

export function ClienteFicha() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const permisos = permisosClientes(yo, puede)
  const c = clientes.useValor().find((x) => x.id === id)

  if (!permisos.seccion || (c && !permisos.ver(c)))
    return <SinPermiso seccion="Clientes" />
  if (!c)
    return (
      <>
        <Volver href="/clientes" />
        <EmptyState icon={UserX} title="No encontramos ese cliente">
          Puede que lo hayan borrado. Vuelve a la lista y elige otro.
        </EmptyState>
      </>
    )
  return <Ficha key={c.id} c={c} />
}

function Ficha({ c }: { c: Cliente }) {
  const { usuario: yo, puede } = useSesion()
  const router = useRouter()
  const permisos = permisosClientes(yo, puede)
  const equipo = usuarios.useValor()
  const casos = useCasos()
  const de = casosDe(c, casos)
  const embudo = embudos.useValor().find((e) => e.id === c.embudo)
  const [aviso, setAviso] = useAviso()
  const [ventana, setVentana] = useState<Ventana>()
  const [quitar, setQuitar] = useState<{ inmueble: string; titulo: string }>()

  const modifica = permisos.modificar(c)
  const persona = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const cierre = {
    onCerrar: () => {
      setVentana(undefined)
      setQuitar(undefined)
    },
    onListo: (texto: string) => {
      setVentana(undefined)
      setQuitar(undefined)
      setAviso(texto)
    },
  }
  const abrir = (v: Ventana) => {
    setAviso("")
    setVentana(v)
  }

  const contacto = ultimoContacto(c)
  const vinculados = vinculadosDe(c, de, casos.inmuebles)
  const veInmueble = permisosInmuebles(yo, puede).ver
  const veCaso = alcanza(yo?.id, puede)
  const veOferta = veCaso("ver-cualquier-oferta", "ver-solo-sus-ofertas")
  const veSolicitud = veCaso(
    "ver-cualquier-solicitud",
    "ver-solo-sus-solicitudes"
  )
  const veVisita = veCaso("ver-cualquier-evento", "ver-solo-sus-eventos")
  const veChat = veCaso(
    "ver-cualquier-conversacion",
    "ver-solo-sus-conversaciones"
  )
  const charlas = de.conversaciones.filter((v) => !cierreDe(v))
  const ofertas = de.ofertas.filter((o) => !o.cierre)
  const creditos = de.solicitudes.filter(
    (s) => s.clase === "credito" && abierta(s)
  )
  const seguros = de.solicitudes.filter(
    (s) => s.clase === "seguro" && abierta(s)
  )
  const busca = [
    ["Tipo", c.busca.tipo],
    ["Zona", c.busca.zona],
    ["Alcobas", c.busca.alcobas],
    [
      "Presupuesto",
      c.busca.presupuesto && `Hasta ${pesos(c.busca.presupuesto)}`,
    ],
    ["Forma de pago", c.busca.pago],
  ].filter((f): f is [string, string] => !!f[1])
  const vencido =
    c.siguiente &&
    new Date(`${c.siguiente.fecha}T${c.siguiente.hora}`) < new Date()

  function enviarAcceso() {
    const texto = c.cuenta
      ? "Envió el enlace de acceso"
      : "Lo invitó a crear su cuenta"
    if (guardarCliente(c, {}, [{ texto }]))
      setAviso(
        `${c.cuenta ? "Enlace de acceso enviado" : "Invitación enviada"} a ${c.correo}. (Modo de prueba: no se envía nada.)`
      )
  }

  return (
    <>
      <Volver href="/clientes" />
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex items-center gap-4">
          <ClienteAvatar c={c} />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[clamp(26px,3.1vw,34px)] leading-tight">
              {nombreCliente(c)}
            </h1>
            <p className="text-muted-foreground">
              {QUIERE[c.interes]} · {c.origen} · llegó{" "}
              {haceCuanto(c.llego).toLowerCase()}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant={insigniaEtapaCliente[c.etapa]}>{c.etapa}</Badge>
              <Badge variant={c.cuenta ? "success" : "brand"}>
                {c.cuenta ? "Con cuenta" : "Sin cuenta"}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 max-sm:w-full">
          <a
            href={`https://wa.me/${digitos(c.movil)}`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            WhatsApp
          </a>
          {modifica && (
            <>
              <Button variant="outline" onClick={() => abrir("mover")}>
                Mover de etapa
              </Button>
              <Button onClick={() => abrir("gestion")}>
                Registrar gestión
              </Button>
            </>
          )}
          <Tip label="Trazabilidad">
            <Link
              href={`/clientes/trazabilidad?id=${c.id}`}
              aria-label="Trazabilidad"
              className={buttonVariants({
                variant: "outline",
                size: "icon",
                className: "max-sm:ml-auto",
              })}
            >
              <History aria-hidden />
            </Link>
          </Tip>
        </div>
      </div>
      {aviso && <Alert variant="success">{aviso}</Alert>}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_394px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Seccion titulo="Siguiente paso">
            {c.siguiente ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <span className="flex flex-col">
                  <b>{c.siguiente.texto}</b>
                  <span className="text-muted-foreground">
                    {cuandoEs(c.siguiente)} · {persona(c.siguiente.asesor)}
                  </span>
                  {vencido && (
                    <Badge variant="info" className="mt-1.5">
                      Atrasado
                    </Badge>
                  )}
                </span>
                {modifica && (
                  <span className="flex gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => abrir("hecho")}
                    >
                      Marcar hecho
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => abrir("fecha")}
                    >
                      Cambiar fecha
                    </Button>
                  </span>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No hay nada programado.
                {modifica && " Prográmalo al registrar una gestión."}
              </p>
            )}
          </Seccion>

          <Historial c={c} lista={movimientosDe(c, de)} />

          <Seccion titulo={`Inmuebles vinculados · ${vinculados.length}`}>
            {vinculados.length ? (
              <ul className="flex flex-col">
                {vinculados.map((v) => {
                  const i = casos.inmuebles.find((x) => x.id === v.codigo)
                  return (
                    <Fila
                      key={v.titulo}
                      titulo={v.titulo}
                      detalle={[v.codigo, v.detalle]
                        .filter(Boolean)
                        .join(" · ")}
                    >
                      {v.manual && modifica && v.codigo && (
                        <button
                          type="button"
                          className={enlace}
                          onClick={() =>
                            setQuitar({
                              inmueble: v.codigo!,
                              titulo: v.titulo,
                            })
                          }
                        >
                          Quitar
                        </button>
                      )}
                      {v.oferta && veOferta(v.oferta) ? (
                        <Link
                          href={`/ofertas?id=${v.oferta.id}`}
                          className={enlace}
                        >
                          Ver oferta
                        </Link>
                      ) : (
                        i &&
                        veInmueble(i) && (
                          <Link
                            href={`/inmuebles/ficha?id=${i.id}`}
                            className={enlace}
                          >
                            Ver ficha
                          </Link>
                        )
                      )}
                    </Fila>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Todavía no hay inmuebles que le interesen.
              </p>
            )}
            {modifica && (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => abrir("vincular")}
              >
                Vincular inmueble
              </Button>
            )}
          </Seccion>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Seccion titulo="Datos">
            <Filas
              filas={[
                ["Celular", c.movil],
                ["Correo", c.correo],
                ["Documento", c.verificado ? "Verificado" : "Sin verificar"],
                ["Ciudad", c.ciudad],
                [
                  "Asesor",
                  <span key="asesor" className="flex gap-4">
                    {persona(c.asesor)}
                    {permisos.asignar(c) && (
                      <button
                        type="button"
                        className={enlace}
                        onClick={() => abrir("asesor")}
                      >
                        {c.asesor ? "Cambiar" : "Asignar"}
                      </button>
                    )}
                  </span>,
                ],
                ["Embudo", embudo?.nombre],
                [
                  "Último contacto",
                  contacto ? haceCuanto(contacto) : "Sin contacto",
                ],
                ["En esta etapa", cuantosDias(diasDesde(c.enEtapa))],
                ...(c.perdida
                  ? [["Motivo de la pérdida", c.perdida] as [string, string]]
                  : []),
              ]}
            />
            {modifica && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => abrir("modificar")}
              >
                Editar datos
              </Button>
            )}
          </Seccion>

          <Seccion titulo="Qué busca">
            {busca.length > 0 && <Filas filas={busca} />}
            {c.busca.nota && <p className="text-sm">{c.busca.nota}</p>}
            {!busca.length && !c.busca.nota && (
              <p className="text-sm text-muted-foreground">
                Todavía no sabemos qué busca.
              </p>
            )}
            {modifica && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => abrir("busca")}
              >
                Editar lo que busca
              </Button>
            )}
          </Seccion>

          <Seccion titulo="En la plataforma">
            <ul className="flex flex-col">
              {(
                [
                  ["Ofertas", ofertas, "abierta", ofertas.filter(veOferta)],
                  [
                    "Créditos",
                    creditos,
                    "abierto",
                    creditos.filter(veSolicitud),
                  ],
                  ["Seguros", seguros, "abierto", seguros.filter(veSolicitud)],
                  [
                    "Visitas",
                    de.visitas,
                    "agendada",
                    de.visitas.filter(veVisita),
                  ],
                  [
                    "Conversaciones",
                    charlas,
                    "abierta",
                    charlas.filter(veChat),
                  ],
                ] as const
              ).map(([titulo, todos, palabra, visibles]) => (
                <Fila
                  key={titulo}
                  titulo={titulo}
                  detalle={
                    todos.length
                      ? `${todos.length} ${palabra}${todos.length === 1 ? "" : "s"}`
                      : palabra === "abierto"
                        ? "Ninguno"
                        : "Ninguna"
                  }
                >
                  {visibles.length > 0 && (
                    <Link
                      href={destino(titulo, visibles)}
                      className={enlace}
                      aria-label={`Ver ${titulo.toLowerCase()}`}
                    >
                      Ver
                    </Link>
                  )}
                </Fila>
              ))}
              <Fila
                titulo="Cuenta"
                detalle={
                  c.cuenta
                    ? `Último ingreso ${haceCuanto(c.cuenta).toLowerCase()}`
                    : "Todavía no la ha creado"
                }
              >
                {modifica && c.correo && (
                  <button
                    type="button"
                    className={enlace}
                    onClick={enviarAcceso}
                  >
                    {c.cuenta ? "Enviar enlace de acceso" : "Invitar"}
                  </button>
                )}
              </Fila>
            </ul>
          </Seccion>
        </div>
      </div>

      {ventana === "modificar" && <ClienteFormulario c={c} {...cierre} />}
      {ventana === "busca" && <QueBusca c={c} {...cierre} />}
      {(ventana === "gestion" || ventana === "hecho") && (
        <RegistrarGestion c={c} cumple={ventana === "hecho"} {...cierre} />
      )}
      {ventana === "fecha" && <CambiarFecha c={c} {...cierre} />}
      {ventana === "mover" && <MoverEtapa c={c} {...cierre} />}
      {ventana === "vincular" && (
        <VincularInmueble
          c={c}
          yaTiene={vinculados.map((v) => v.codigo)}
          {...cierre}
        />
      )}
      {ventana === "asesor" && (
        <CambiarAsesor
          c={c}
          de={de}
          onCerrar={cierre.onCerrar}
          onListo={(texto) => {
            /* Quien solo ve los suyos ya no puede seguir en esta ficha. */
            if (puede("ver-cualquier-cliente")) return cierre.onListo(texto)
            dejarAviso(texto)
            router.push("/clientes")
          }}
        />
      )}
      {quitar && <QuitarVinculo c={c} {...quitar} {...cierre} />}
    </>
  )
}

/** Si solo hay uno, lleva directo a él. */
function destino(titulo: string, casos: readonly { id: string }[]) {
  const id = casos.length === 1 ? `id=${casos[0].id}` : ""
  if (titulo === "Ofertas") return `/ofertas${id && `?${id}`}`
  if (titulo === "Visitas") return "/agenda"
  if (titulo === "Conversaciones") return `/conversaciones?id=${casos[0].id}`
  const tipo = titulo === "Créditos" ? "credito" : "seguro"
  return `/creditos-seguros?tipo=${tipo}${id && `&${id}`}`
}

function Historial({
  c,
  lista,
}: {
  c: Cliente
  lista: ReturnType<typeof movimientosDe>
}) {
  return (
    <Seccion titulo="Historial">
      <Tabs defaultValue="Todo" className="flex flex-col gap-4">
        <TabsList aria-label="Qué se ve del historial">
          {CLASES.map((clase) => (
            <TabsTrigger key={clase} value={clase}>
              {clase}
            </TabsTrigger>
          ))}
        </TabsList>
        {CLASES.map((clase) => {
          const suyos = lista.filter(
            (m) => clase === "Todo" || m.clase === clase
          )
          return (
            <TabsContent key={clase} value={clase}>
              <ul className="flex flex-col">
                {suyos.slice(0, EN_FICHA).map((m) => (
                  <Fila
                    key={m.clave}
                    titulo={m.titulo}
                    detalle={[
                      m.detalle,
                      m.clase === "Plataforma" ? "" : m.quien,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  >
                    <span className="text-muted-foreground">
                      {m.fecha ? haceCuanto(m.fecha) : "Sin fecha"}
                    </span>
                  </Fila>
                ))}
              </ul>
              {!suyos.length && (
                <p className="text-sm text-muted-foreground">
                  Todavía no hay nada aquí.
                </p>
              )}
            </TabsContent>
          )
        })}
      </Tabs>
      <Link
        href={`/clientes/trazabilidad?id=${c.id}`}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "self-start",
        })}
      >
        Ver historial completo
      </Link>
    </Seccion>
  )
}
