"use client"

import { ChevronLeft, ChevronRight, X } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useRef, useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { SinInmueble } from "@/components/panel/sin-inmueble"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { dejarAviso } from "@/lib/aviso"
import { leerFotoInmueble } from "@/lib/foto"
import {
  estaPublicado,
  guardarInmueble,
  inmuebles,
  MAX_FOTOS,
  MIN_FOTOS,
  permisosInmuebles,
  type Foto,
  type Inmueble,
} from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import { cn } from "@/lib/utils"

const CONSEJOS = [
  "Empieza por la fachada o la sala.",
  "Toma las fotos en horizontal y con luz del día.",
  "Evita personas, placas y documentos a la vista.",
]

export function InmuebleFotos() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const inmueble = inmuebles.useValor().find((i) => i.id === id)
  const permisos = permisosInmuebles(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Inmuebles" />
  if (!inmueble) return <SinInmueble />
  if (!permisos.modificar(inmueble))
    return <SinPermiso seccion="Modificar este inmueble" />
  return <Fotos key={inmueble.id} i={inmueble} />
}

function Fotos({ i }: { i: Inmueble }) {
  const router = useRouter()
  const [fotos, setFotos] = useState(i.fotos)
  const [errores, setErrores] = useState<string[]>([])
  const [leyendo, setLeyendo] = useState(false)
  const [encima, setEncima] = useState(false)
  const [anuncio, setAnuncio] = useState("")
  const arrastrada = useRef<string | null>(null)
  const archivos = useRef<HTMLInputElement>(null)
  const reemplazo = useRef<HTMLInputElement>(null)
  const aReemplazar = useRef("")

  const observadas = fotos.filter((f) => f.revisar)
  const limpias = fotos.length - observadas.length
  const dejaDeVerse = estaPublicado(i.sitio) && fotos.length < MIN_FOTOS
  const volver = `/inmuebles/ficha?id=${i.id}`
  const [motivo, setMotivo] = useState("")
  const cambiadas = JSON.stringify(fotos) !== JSON.stringify(i.fotos)

  async function subir(elegidos: File[]) {
    if (!elegidos.length || leyendo) return
    setLeyendo(true)
    const caben = Math.max(0, MAX_FOTOS - fotos.length)
    const nuevas: Foto[] = []
    const fallos: string[] =
      elegidos.length > caben
        ? [`Puedes tener hasta ${MAX_FOTOS} fotos por inmueble.`]
        : []
    for (const archivo of elegidos.slice(0, caben)) {
      const { src, revisar, error } = await leerFotoInmueble(archivo)
      if (src) nuevas.push({ id: crypto.randomUUID(), src, revisar })
      if (error) fallos.push(error)
    }
    setFotos((x) => [...x, ...nuevas])
    setErrores(fallos)
    setLeyendo(false)
  }

  async function reemplazar(archivo?: File) {
    if (!archivo) return
    const { src, revisar, error } = await leerFotoInmueble(archivo)
    if (src) {
      const id = aReemplazar.current
      setFotos((x) => x.map((f) => (f.id === id ? { ...f, src, revisar } : f)))
    }
    setErrores(error ? [error] : [])
  }

  function mover(id: string, destino: number) {
    const desde = fotos.findIndex((f) => f.id === id)
    if (desde < 0 || destino < 0 || destino >= fotos.length) return
    const lista = [...fotos]
    const [foto] = lista.splice(desde, 1)
    lista.splice(destino, 0, foto)
    setFotos(lista)
    setAnuncio(`La foto pasó a la posición ${destino + 1}.`)
  }

  function guardar() {
    if (cambiadas && !motivo.trim())
      return setErrores(["Escribe por qué haces el cambio."])
    const guardado = guardarInmueble(
      {
        ...i,
        fotos,
        ...(dejaDeVerse ? { sitio: "Oculto" as const, portales: 0 } : {}),
      },
      motivo
    )
    if (!guardado)
      return setErrores([
        "No pudimos guardar: el navegador no tiene espacio. Quita alguna foto.",
      ])
    dejarAviso(
      dejaDeVerse
        ? `Guardamos las fotos. Con menos de ${MIN_FOTOS} el inmueble quedó Oculto.`
        : "Guardamos las fotos."
    )
    router.push(volver)
  }

  return (
    <>
      <Volver href="/inmuebles" />

      <PageHead
        title="Fotos del inmueble"
        subtitle={`${fotos.length} ${fotos.length === 1 ? "foto" : "fotos"} · la primera es la portada. Arrastra para cambiar el orden.`}
        actions={
          <>
            <Link
              href={volver}
              className={buttonVariants({ variant: "outline" })}
            >
              Volver a la ficha
            </Link>
            <Button disabled={leyendo} onClick={guardar}>
              Guardar fotos
            </Button>
          </>
        }
      />

      {cambiadas && (
        <CampoMotivo id="motivo-fotos" value={motivo} onChange={setMotivo} />
      )}
      {errores.length > 0 && (
        <div role="alert" className="text-sm text-destructive">
          {errores.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}
      {dejaDeVerse && (
        <Alert variant="info">
          Hoy está publicado. Si guardas con menos de {MIN_FOTOS} fotos, deja de
          verse en el sitio y en los portales.
        </Alert>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Subir</h2>
            <div
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return
                e.preventDefault()
                setEncima(true)
              }}
              onDragLeave={() => setEncima(false)}
              onDrop={(e) => {
                e.preventDefault()
                setEncima(false)
                subir([...e.dataTransfer.files])
              }}
              className={cn(
                "flex flex-col items-center gap-3 rounded-lg border border-dashed border-input bg-muted/40 px-4 py-8 text-center",
                encima && "border-primary bg-accent"
              )}
            >
              <p className="font-semibold">Arrastra las fotos aquí</p>
              <p className="text-sm text-muted-foreground">
                JPG o PNG, hasta 10 MB cada una.
              </p>
              <Button
                variant="outline"
                disabled={leyendo}
                onClick={() => archivos.current?.click()}
              >
                {leyendo ? "Leyendo las fotos…" : "Elegir archivos"}
              </Button>
              <input
                ref={archivos}
                type="file"
                multiple
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => {
                  const elegidos = [...(e.target.files ?? [])]
                  e.target.value = ""
                  subir(elegidos)
                }}
              />
            </div>
          </Card>

          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Orden en el sitio</h2>
            {!fotos.length ? (
              <p className="text-sm text-muted-foreground">
                Todavía no hay fotos.
              </p>
            ) : (
              <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {fotos.map((foto, n) => (
                  <li
                    key={foto.id}
                    tabIndex={0}
                    draggable
                    aria-label={`Foto ${n + 1} de ${fotos.length}${n === 0 ? ", portada" : ""}${foto.revisar ? ", por revisar" : ""}. Usa las flechas para cambiar el orden.`}
                    onDragStart={(e) => {
                      arrastrada.current = foto.id
                      e.dataTransfer.effectAllowed = "move"
                      e.dataTransfer.setData("text/plain", foto.id)
                    }}
                    onDragOver={(e) => arrastrada.current && e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (arrastrada.current) mover(arrastrada.current, n)
                    }}
                    onDragEnd={() => (arrastrada.current = null)}
                    onKeyDown={(e) => {
                      const paso =
                        e.key === "ArrowLeft"
                          ? -1
                          : e.key === "ArrowRight"
                            ? 1
                            : 0
                      if (!paso) return
                      e.preventDefault()
                      const caja = e.currentTarget
                      mover(foto.id, n + paso)
                      requestAnimationFrame(() => caja.focus())
                    }}
                    className="group relative cursor-grab rounded-lg"
                  >
                    <FotoInmueble
                      foto={foto}
                      alt={`Foto ${n + 1}`}
                      className="h-[110px] w-full rounded-lg"
                    />
                    <span className="absolute top-2 left-2 flex flex-col items-start gap-1">
                      {n === 0 && <Badge variant="brand">Portada</Badge>}
                      {foto.revisar && <Badge variant="info">Revisar</Badge>}
                    </span>
                    <Button
                      size="icon-sm"
                      aria-label={`Quitar la foto ${n + 1}`}
                      onClick={() =>
                        setFotos((x) => x.filter((f) => f.id !== foto.id))
                      }
                      className="absolute top-2 right-2 rounded-full"
                    >
                      <X aria-hidden />
                    </Button>
                    {/* En pantallas táctiles no se puede arrastrar. */}
                    <span className="absolute inset-x-2 bottom-2 hidden justify-between pointer-coarse:flex">
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        disabled={n === 0}
                        aria-label={`Mover antes la foto ${n + 1}`}
                        onClick={() => mover(foto.id, n - 1)}
                      >
                        <ChevronLeft aria-hidden />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        disabled={n === fotos.length - 1}
                        aria-label={`Mover después la foto ${n + 1}`}
                        onClick={() => mover(foto.id, n + 1)}
                      >
                        <ChevronRight aria-hidden />
                      </Button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <p role="status" className="sr-only">
              {anuncio}
            </p>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Revisión de fotos</h2>
            <p className="text-sm text-muted-foreground">
              Una revisión automática marca las fotos que conviene mirar antes
              de publicar.
            </p>
            <ul className="flex flex-col text-sm">
              <li className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0">
                <span className="font-semibold">
                  {limpias} {limpias === 1 ? "foto" : "fotos"} sin observaciones
                </span>
                <Badge variant="success">Listas</Badge>
              </li>
              {observadas.map((foto) => {
                const n = fotos.indexOf(foto) + 1
                return (
                  <li
                    key={foto.id}
                    className="flex flex-col gap-3 border-b border-border py-3 last:border-0"
                  >
                    <span className="flex items-center justify-between gap-4">
                      <span className="flex flex-col">
                        <span className="font-semibold">Foto {n}</span>
                        <span className="text-muted-foreground">
                          {foto.revisar}
                        </span>
                      </span>
                      <Badge variant="info">Revisar</Badge>
                    </span>
                    <span className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Reemplazar la foto ${n}`}
                        onClick={() => {
                          aReemplazar.current = foto.id
                          reemplazo.current?.click()
                        }}
                      >
                        Reemplazar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Usar así la foto ${n}`}
                        onClick={() =>
                          setFotos((x) =>
                            x.map((f) =>
                              f.id === foto.id
                                ? { ...f, revisar: undefined }
                                : f
                            )
                          )
                        }
                      >
                        Usar así
                      </Button>
                    </span>
                  </li>
                )
              })}
            </ul>
            <input
              ref={reemplazo}
              type="file"
              accept="image/jpeg,image/png"
              data-reemplazo
              className="hidden"
              onChange={(e) => {
                const archivo = e.target.files?.[0]
                e.target.value = ""
                reemplazar(archivo)
              }}
            />
          </Card>

          <Card className="gap-4 p-6">
            <h2 className="text-[22px]">Consejos</h2>
            <ul className="flex flex-col text-sm text-muted-foreground">
              {CONSEJOS.map((c) => (
                <li
                  key={c}
                  className="border-b border-border py-3 last:border-0"
                >
                  {c}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
