"use client"

/* Las páginas públicas y el editor de cada una. */
import { ChevronDown, ChevronUp, FileX, GripVertical } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Casilla, Etiqueta, MensajeError } from "@/components/panel/campo"
import { VentanaConfig } from "@/components/panel/configuracion-partes"
import { Confirmar } from "@/components/panel/confirmar"
import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { EnlaceSitio, SitioCabecera } from "@/components/panel/sitio-partes"
import { SitioTextos } from "@/components/panel/sitio-textos"
import { SitioVistaPrevia } from "@/components/panel/sitio-vista-previa"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Input, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { haceCuanto } from "@/lib/clientes"
import { leerFotoSitio } from "@/lib/foto"
import { useSesion } from "@/lib/session"
import {
  cambiosDe,
  conBorrador,
  faltaPara,
  guardarBorrador,
  nombreFoto,
  paginasSitio,
  permisosSitio,
  publicadoDe,
  publicarPagina,
  SIN_ESPACIO,
  textosSitio,
  type Contenido,
} from "@/lib/sitio"
import {
  DESTINOS,
  PAGINAS,
  type Campo,
  type Pagina,
  type Seccion,
} from "@/lib/sitio-paginas"
import { cn } from "@/lib/utils"

export function SitioPaginas() {
  const { puede } = useSesion()
  const permisos = permisosSitio(puede)
  const estados = paginasSitio.useValor()
  if (!permisos.paginas)
    return permisos.textos ? (
      <SitioTextos />
    ) : (
      <SinPermiso seccion="Sitio web" />
    )

  return (
    <>
      <SitioCabecera actual="/sitio-web" />
      <Alert variant="info">
        <b>Los inmuebles y proyectos no se editan aquí.</b> Salen de{" "}
        <Link href="/publicaciones" className="underline underline-offset-4">
          Publicaciones y ofertas
        </Link>
        : lo que apruebes se muestra en el sitio.
      </Alert>
      <Table label="Páginas del sitio">
        <TableHeader>
          <TableRow>
            <TableHead>Página</TableHead>
            <TableHead>Dirección</TableHead>
            <TableHead>Qué se edita</TableHead>
            <TableHead>Última edición</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PAGINAS.map((p) => {
            const { fecha, quien, borrador } = estados[p.id]
            return (
              <TableRow key={p.id}>
                <TableCell className="font-semibold">{p.nombre}</TableCell>
                <TableCell className="text-muted-foreground">
                  {p.direccion}
                </TableCell>
                <TableCell className="min-w-52 whitespace-normal">
                  {p.edita}
                </TableCell>
                <TableCell>
                  <span className="block">{haceCuanto(fecha)}</span>
                  <span className="text-muted-foreground">{quien}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={borrador ? "info" : "success"}>
                    {borrador ? "Borrador" : "Publicada"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="flex justify-end gap-2">
                    <Link
                      href={`/sitio-web/pagina?id=${p.id}`}
                      aria-label={`${permisos.editar ? "Editar" : "Ver"} contenido: ${p.nombre}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      {permisos.editar ? "Editar contenido" : "Ver contenido"}
                    </Link>
                    <EnlaceSitio
                      direccion={p.direccion}
                      nombre={p.nombre}
                      size="sm"
                    >
                      Ver en el sitio
                    </EnlaceSitio>
                  </span>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <p className="text-sm text-muted-foreground">
        {PAGINAS.length} páginas. Los cambios se publican solo cuando pulsas
        «Publicar cambios» dentro de cada página.
      </p>
    </>
  )
}

export function SitioPagina() {
  const id = useSearchParams().get("id")
  const { puede } = useSesion()
  const pagina = PAGINAS.find((p) => p.id === id)
  if (!permisosSitio(puede).paginas) return <SinPermiso seccion="Sitio web" />
  if (!pagina)
    return (
      <EmptyState
        icon={FileX}
        titleAs="h1"
        title="No encontramos esa página"
        actions={
          <Link href="/sitio-web" className={buttonVariants()}>
            Ver las páginas
          </Link>
        }
      >
        Vuelve a la lista y elige otra.
      </EmptyState>
    )
  return <Editor key={pagina.id} pagina={pagina} />
}

function Editor({ pagina }: { pagina: Pagina }) {
  const { puede } = useSesion()
  const { editar, publicar } = permisosSitio(puede)
  const estado = paginasSitio.useValor()[pagina.id]
  const base = publicadoDe(pagina, estado, textosSitio.useValor())
  /* Lo escrito aquí y todavía sin guardar. */
  const [edicion, setEdicion] = useState<Contenido>()
  const [elegida, setElegida] = useState(pagina.secciones[0].id)
  const [ventana, setVentana] = useState<"publicar" | "vista">()
  const [aviso, setAviso] = useState("")
  const [error, setError] = useState<string>()

  const ahora = conBorrador(base, edicion ?? estado.borrador)
  const cambios = cambiosDe(pagina, base, ahora)
  const sinGuardar =
    !!edicion &&
    cambiosDe(pagina, conBorrador(base, estado.borrador), ahora).length > 0
  const seccion = pagina.secciones.find((s) => s.id === elegida)!

  useEffect(() => {
    if (!sinGuardar) return
    const salir = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", salir)
    return () => window.removeEventListener("beforeunload", salir)
  }, [sinGuardar])

  const cambiar = (cambio: Partial<Contenido>) => {
    const { valores, orden, ocultas } = edicion ??
      estado.borrador ?? { valores: {} }
    setEdicion({ valores, orden, ocultas, ...cambio })
    setAviso("")
    setError(undefined)
  }
  const poner = (clave: string, valor: string) =>
    cambiar({
      valores: { ...(edicion ?? estado.borrador)?.valores, [clave]: valor },
    })

  function guardar() {
    if (!guardarBorrador(pagina.id, cambios.length ? edicion : undefined))
      return setError(SIN_ESPACIO)
    setEdicion(undefined)
    setAviso(
      "Guardamos el borrador. El sitio sigue igual hasta que se publique."
    )
  }

  return (
    <>
      <PageHead
        title={`${editar ? "Editar" : "Ver"} ${pagina.nombre}`}
        subtitle={
          pagina.ordenable
            ? "Las secciones aparecen en el sitio en el mismo orden que ves aquí."
            : "Elige una sección para cambiar sus textos y fotos."
        }
        actions={
          <Button variant="outline" onClick={() => setVentana("vista")}>
            Ver cómo queda
          </Button>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <Secciones
          pagina={pagina}
          contenido={ahora}
          elegida={elegida}
          edita={editar}
          onElegir={setElegida}
          onCambiar={cambiar}
        />
        <Card className="min-w-0 gap-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl">{seccion.nombre}</h2>
            <Badge
              variant={sinGuardar || cambios.length > 0 ? "info" : "success"}
            >
              {sinGuardar
                ? "Sin guardar"
                : cambios.length
                  ? "Borrador"
                  : "Publicada"}
            </Badge>
          </div>
          <fieldset
            disabled={!editar}
            key={seccion.id}
            className="grid min-w-0 gap-5 sm:grid-cols-2"
          >
            {seccion.campos.map((c, n) => (
              <CampoSitio
                key={c.clave}
                c={c}
                valor={ahora.valores[c.clave]}
                /* Un botón va al lado de su enlace. */
                medio={
                  c.tipo === "enlace" ||
                  seccion.campos[n + 1]?.tipo === "enlace"
                }
                onCambiar={(valor) => poner(c.clave, valor)}
              />
            ))}
          </fieldset>
          {!pagina.legal && (
            <p className="text-sm text-muted-foreground">
              Aquí cambias el español. El inglés se cambia en Textos.
            </p>
          )}
        </Card>
      </div>
      <div className="flex flex-col gap-3 border-t border-border pt-5">
        <MensajeError id="pagina-error">{error}</MensajeError>
        <div className="flex flex-wrap items-center justify-end gap-3 max-sm:flex-col max-sm:items-stretch">
          {!publicar && (
            <p className="text-sm text-muted-foreground sm:mr-auto">
              Guarda el borrador para que lo publique alguien con permiso.
            </p>
          )}
          {editar && cambios.length > 0 && (
            <Confirmar
              boton="Descartar cambios"
              variant="outline"
              titulo="Descartar cambios"
              detalle={`${pagina.nombre} vuelve a quedar como está hoy en el sitio. También se borra el borrador guardado.`}
              onConfirmar={() => {
                if (estado.borrador) guardarBorrador(pagina.id)
                setEdicion(undefined)
                setError(undefined)
                setAviso("Descartamos los cambios.")
              }}
            />
          )}
          {editar && (
            <Button variant="outline" disabled={!sinGuardar} onClick={guardar}>
              Guardar borrador
            </Button>
          )}
          {publicar && (
            <Button
              disabled={!cambios.length}
              onClick={() => {
                const falta = faltaPara(pagina, ahora)
                setError(falta)
                if (!falta) setVentana("publicar")
              }}
            >
              Publicar cambios
            </Button>
          )}
        </div>
      </div>

      {ventana === "publicar" && (
        <VentanaConfig
          titulo="Publicar cambios"
          descripcion={`Se ven en ${pagina.nombre} en máximo 5 minutos.`}
          boton="Publicar"
          onCerrar={() => setVentana(undefined)}
          onGuardar={(motivo) => {
            if (!publicarPagina(pagina, ahora, motivo)) return SIN_ESPACIO
            setEdicion(undefined)
            setVentana(undefined)
            setAviso(`Publicamos los cambios de ${pagina.nombre}.`)
          }}
        >
          <div className="text-sm">
            <b>
              {cambios.length === 1
                ? "Cambia un dato"
                : `Cambian ${cambios.length} datos`}
            </b>
            <ul className="mt-1.5 flex max-h-40 list-disc flex-col gap-1 overflow-y-auto pl-5">
              {cambios.map(([campo]) => (
                <li key={campo}>{campo}</li>
              ))}
            </ul>
          </div>
        </VentanaConfig>
      )}
      {ventana === "vista" && (
        <SitioVistaPrevia
          pagina={pagina}
          contenido={ahora}
          onCerrar={() => setVentana(undefined)}
        />
      )}
    </>
  )
}

/* ---------- Secciones ---------- */

function Secciones({
  pagina,
  contenido: { orden, ocultas },
  elegida,
  edita,
  onElegir,
  onCambiar,
}: {
  pagina: Pagina
  contenido: Required<Contenido>
  elegida: string
  edita: boolean
  onElegir: (id: string) => void
  onCambiar: (cambio: Partial<Contenido>) => void
}) {
  const arrastrada = useRef<string>(null)
  const mueve = !!pagina.ordenable && edita
  const mover = (id: string, a: number) => {
    if (a < 0 || a >= orden.length || orden[a] === id) return
    const nuevo = orden.filter((x) => x !== id)
    nuevo.splice(a, 0, id)
    onCambiar({ orden: nuevo })
  }
  const lista = orden
    .map((id) => pagina.secciones.find((s) => s.id === id))
    .filter((s): s is Seccion => !!s)

  return (
    <Card className="min-w-0 gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl">Secciones de {pagina.nombre}</h2>
        {mueve && (
          <p className="text-sm text-muted-foreground">
            Arrastra para cambiar el orden. Desmarca «Visible» para ocultar una
            sección.
          </p>
        )}
      </div>
      <ol className="flex flex-col gap-2">
        {lista.map((s, n) => (
          <li
            key={s.id}
            draggable={mueve}
            onDragStart={(e) => {
              arrastrada.current = s.id
              e.dataTransfer.effectAllowed = "move"
              e.dataTransfer.setData("text/plain", s.id)
            }}
            onDragOver={(e) => arrastrada.current && e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (arrastrada.current) mover(arrastrada.current, n)
            }}
            onDragEnd={() => (arrastrada.current = null)}
            className={cn(
              "flex items-center gap-2 rounded-lg border border-border px-3 transition-colors hover:bg-accent",
              s.id === elegida && "border-primary bg-accent"
            )}
          >
            {mueve && (
              <Button
                variant="ghost"
                size="icon-xs"
                className="cursor-grab pointer-coarse:hidden"
                aria-label={`Mover ${s.nombre}, ${n + 1} de ${lista.length}. Usa las flechas arriba y abajo.`}
                onKeyDown={(e) => {
                  const paso = { ArrowUp: -1, ArrowDown: 1 }[e.key]
                  if (!paso) return
                  e.preventDefault()
                  const asa = e.currentTarget
                  mover(s.id, n + paso)
                  requestAnimationFrame(() => asa.focus())
                }}
              >
                <GripVertical aria-hidden />
              </Button>
            )}
            <button
              type="button"
              aria-current={s.id === elegida ? "true" : undefined}
              onClick={() => onElegir(s.id)}
              className={cn(
                "min-h-12 flex-1 cursor-pointer py-2 text-left",
                s.id === elegida && "font-semibold"
              )}
            >
              {s.nombre}
            </button>
            {/* En pantallas táctiles no se puede arrastrar. */}
            {mueve && (
              <span className="hidden pointer-coarse:flex">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={n === 0}
                  aria-label={`Subir ${s.nombre}`}
                  onClick={() => mover(s.id, n - 1)}
                >
                  <ChevronUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={n === lista.length - 1}
                  aria-label={`Bajar ${s.nombre}`}
                  onClick={() => mover(s.id, n + 1)}
                >
                  <ChevronDown aria-hidden />
                </Button>
              </span>
            )}
            {pagina.ordenable && (
              <Casilla
                label="Visible"
                checked={!ocultas.includes(s.id)}
                disabled={!edita}
                onChange={(visible) =>
                  onCambiar({
                    ocultas: visible
                      ? ocultas.filter((x) => x !== s.id)
                      : [...ocultas, s.id],
                  })
                }
              />
            )}
          </li>
        ))}
      </ol>
    </Card>
  )
}

/* ---------- Un dato de la sección ---------- */

function CampoSitio({
  c,
  valor,
  medio,
  onCambiar,
}: {
  c: Campo
  valor: string
  medio: boolean
  onCambiar: (valor: string) => void
}) {
  if (c.tipo === "foto")
    return <CampoFoto c={c} valor={valor} onCambiar={onCambiar} />
  return (
    <Field className={medio ? undefined : "sm:col-span-2"}>
      <Label htmlFor={c.clave}>
        <Etiqueta texto={c.label} />
      </Label>
      {c.tipo === "enlace" ? (
        <Select
          id={c.clave}
          value={valor}
          onChange={(e) => onCambiar(e.target.value)}
        >
          {DESTINOS.map(([id, texto]) => (
            <option key={id} value={id}>
              {texto}
            </option>
          ))}
        </Select>
      ) : c.tipo === "parrafo" ? (
        <Textarea
          id={c.clave}
          rows={valor.length > 600 ? 14 : 3}
          value={valor}
          onChange={(e) => onCambiar(e.target.value)}
        />
      ) : (
        <Input
          id={c.clave}
          value={valor}
          onChange={(e) => onCambiar(e.target.value)}
        />
      )}
    </Field>
  )
}

function CampoFoto({
  c,
  valor,
  onCambiar,
}: {
  c: Campo
  valor: string
  onCambiar: (valor: string) => void
}) {
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState<string>()
  const [ancho, alto] = c.minimo!
  const fondo = c.label === "Foto de fondo"

  async function subir(elegido?: File) {
    if (!elegido) return
    setLeyendo(true)
    const { src, error: fallo } = await leerFotoSitio(elegido, ancho, alto)
    setLeyendo(false)
    setError(fallo)
    if (src) onCambiar(src)
  }

  return (
    <Field className="sm:col-span-2">
      <span className="text-sm font-medium">{c.label}</span>
      <div className="flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={valor}
          alt={`Foto actual: ${nombreFoto(valor)}`}
          className={cn(
            "h-[110px] w-[205px] rounded-lg bg-muted object-cover",
            fondo && "grayscale"
          )}
        />
        <div className="flex min-w-52 flex-1 flex-col items-start gap-2 text-sm">
          <span className="font-semibold">{nombreFoto(valor)}</span>
          <Button
            type="button"
            variant="outline"
            disabled={leyendo}
            onClick={() => archivo.current?.click()}
          >
            {leyendo ? "Leyendo la foto…" : "Cambiar foto"}
          </Button>
          <input
            ref={archivo}
            type="file"
            aria-label={c.label}
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => {
              const elegido = e.target.files?.[0]
              e.target.value = ""
              subir(elegido)
            }}
          />
          <span className="text-muted-foreground">
            JPG o PNG, mínimo {ancho} × {alto} px.
            {fondo && " Se muestra en grises con una capa oscura."}
          </span>
          <MensajeError id={`${c.clave}-error`}>{error}</MensajeError>
        </div>
      </div>
    </Field>
  )
}
