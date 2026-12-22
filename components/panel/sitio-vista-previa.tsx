"use client"

/* Cómo quedarían los textos y las fotos, antes de publicar. */
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import type { Contenido } from "@/lib/sitio"
import type { Campo, Pagina, Seccion } from "@/lib/sitio-paginas"
import { cn } from "@/lib/utils"

export function SitioVistaPrevia({
  pagina,
  contenido: { valores, orden, ocultas },
  onCerrar,
}: {
  pagina: Pagina
  contenido: Required<Contenido>
  onCerrar: () => void
}) {
  const secciones = orden
    .filter((id) => !ocultas.includes(id))
    .map((id) => pagina.secciones.find((s) => s.id === id))
    .filter((s): s is Seccion => !!s)
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent
        ampliable
        className="max-w-[960px]"
        title={`Así queda ${pagina.nombre}`}
        description="Una guía de los textos, las fotos y el orden. Los colores y tamaños finales son los del sitio."
      >
        <div className="flex flex-col gap-6">
          {secciones.map((s) => (
            <Bloque key={s.id} seccion={s} valores={valores} />
          ))}
          {!secciones.length && <p>No hay ninguna sección visible.</p>}
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cerrar
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Bloque({
  seccion,
  valores,
}: {
  seccion: Seccion
  valores: Record<string, string>
}) {
  const foto = seccion.campos.find((c) => c.tipo === "foto")
  const alt = seccion.campos.find((c) => c.tipo === "alt")
  const fondo = foto?.label === "Foto de fondo"
  const esBoton = (c: Campo) =>
    seccion.campos.some((x) => x.clave === `${c.clave}.enlace`)
  const textos = seccion.campos.filter(
    (c) => c.tipo === "linea" || c.tipo === "parrafo"
  )
  const imagen = foto && (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={valores[foto.clave]}
      alt={alt ? valores[alt.clave] : ""}
      className={
        fondo
          ? "absolute inset-0 -z-10 size-full object-cover opacity-25 grayscale"
          : "h-56 w-full rounded-lg object-cover"
      }
    />
  )
  return (
    <section
      aria-label={seccion.nombre}
      className={cn(
        "relative isolate flex flex-col gap-2 overflow-hidden rounded-xl border border-border p-6",
        fondo && "on-dark bg-primary text-white dark:bg-[#1a1c1e]"
      )}
    >
      {fondo && imagen}
      {!textos.some((c) => c.clave.endsWith(".titulo")) && (
        <span className="text-sm font-semibold tracking-[0.06em] uppercase">
          {seccion.nombre}
        </span>
      )}
      {textos
        .filter((c) => !esBoton(c))
        .map((c) => {
          const fin = c.clave.split(".").at(-1)!
          const suelto = c.clave.split(".").length === 3
          const texto = valores[c.clave]
          if (suelto && fin === "etiqueta")
            return (
              <span
                key={c.clave}
                className="text-sm font-semibold tracking-[0.06em] uppercase"
              >
                {texto}
              </span>
            )
          if (suelto && fin === "titulo")
            return (
              <h3
                key={c.clave}
                className={cn("text-[24px]", fondo && "text-white")}
              >
                {texto}
              </h3>
            )
          return c.tipo === "parrafo" ? (
            <p key={c.clave} className="whitespace-pre-line">
              {texto}
            </p>
          ) : (
            <b key={c.clave} className={suelto ? "font-medium" : "mt-2"}>
              {texto}
            </b>
          )
        })}
      <div className="flex flex-wrap gap-3 empty:hidden">
        {textos.filter(esBoton).map((c, n) => (
          <span
            key={c.clave}
            className={cn(
              buttonVariants({ variant: n ? "outline" : "default" }),
              "pointer-events-none"
            )}
          >
            {valores[c.clave]}
          </span>
        ))}
      </div>
      {!fondo && imagen}
    </section>
  )
}
