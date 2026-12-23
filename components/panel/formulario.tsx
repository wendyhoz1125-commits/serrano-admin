/* Piezas de los formularios compactos, iguales a las del portal de clientes. */
import { cn } from "@/lib/utils"

/** Rejilla de campos: 3 o 2 columnas en computador, una en celular. */
export const g3 =
  "grid gap-x-4 gap-y-3.5 grid-cols-[repeat(auto-fill,minmax(min(100%,max(250px,calc((100%_-_32px)/3))),1fr))]"
export const g2 =
  "grid gap-x-4 gap-y-3.5 grid-cols-[repeat(auto-fit,minmax(min(100%,max(220px,calc(50%_-_8px))),1fr))]"

/** Sección con línea fina y título; la primera va sin línea. */
export function Seccion({
  titulo,
  nota,
  accion,
  children,
}: {
  titulo: string
  nota?: string
  accion?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {accion}
        {nota && <p className="w-full text-sm text-muted-foreground">{nota}</p>}
      </div>
      {children}
    </section>
  )
}

/**
 * Datos que solo se leen. Con espacio van en 2 o 3 columnas, con el nombre encima;
 * en una tarjeta angosta, uno por línea. `enLinea` los deja siempre uno por línea.
 */
export function Filas({
  filas,
  enLinea,
}: {
  filas: (readonly [string, React.ReactNode])[]
  enLinea?: boolean
}) {
  return (
    <div className="@container">
      <dl
        className={cn(
          "flex flex-col text-sm",
          !enLinea &&
            "@lg:grid @lg:grid-cols-2 @lg:gap-x-5 @lg:gap-y-2.5 @xl:grid-cols-3"
        )}
      >
        {filas.map(([dato, valor]) => (
          <div
            key={dato}
            className={cn(
              "flex flex-wrap items-center justify-between gap-x-4 border-b border-border py-1.5 last:border-0",
              !enLinea && "@lg:block @lg:border-0 @lg:py-0",
              !enLinea &&
                typeof valor === "string" &&
                valor.length > 50 &&
                "@lg:col-span-full"
            )}
          >
            <dt className="text-muted-foreground">{dato}</dt>
            <dd
              className={cn(
                "ml-auto text-right font-medium break-words",
                !enLinea && "@lg:ml-0 @lg:text-left"
              )}
            >
              {valor || "Sin dato"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
