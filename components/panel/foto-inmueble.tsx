import { ImageIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Foto } from "@/lib/inmuebles"

/** Foto de un inmueble recortada a su caja; sin foto, un fondo con ícono. */
export function FotoInmueble({
  foto,
  alt = "",
  className,
}: {
  foto?: Foto
  alt?: string
  className?: string
}) {
  if (!foto)
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn(
          "flex shrink-0 items-center justify-center bg-muted text-muted-foreground",
          className
        )}
      >
        <ImageIcon aria-hidden className="size-[22px]" />
      </span>
    )
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={foto.src}
      alt={alt}
      draggable={false}
      className={cn("shrink-0 bg-muted object-cover", className)}
    />
  )
}
