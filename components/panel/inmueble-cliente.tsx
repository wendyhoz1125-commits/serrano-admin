/* Lo que envía quien publica desde el portal: aquí solo se consulta. */
import { Badge } from "@/components/ui/badge"
import { configuracion, documentosPara } from "@/lib/configuracion"
import type { Inmueble } from "@/lib/inmuebles"

export function Filas({ filas }: { filas: [string, React.ReactNode][] }) {
  return (
    <dl className="flex flex-col text-sm">
      {filas.map(([dato, valor]) => (
        <div
          key={dato}
          className="flex flex-wrap justify-between gap-x-4 border-b border-border py-2 last:border-0"
        >
          <dt className="text-muted-foreground">{dato}</dt>
          <dd className="ml-auto text-right font-semibold">
            {valor || "Sin dato"}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function DatosPropietario({ i }: { i: Inmueble }) {
  return (
    <Filas
      filas={[
        ["Documento", i.propietarioDocumento],
        ["Teléfono", i.propietarioTelefono],
        ["Correo", i.propietarioCorreo],
        ...(i.contacto
          ? [["Persona de contacto", i.contacto] as [string, string]]
          : []),
      ]}
    />
  )
}

export function DocumentosInmueble({ i }: { i: Inmueble }) {
  const pedidos = documentosPara(
    configuracion.useValor(),
    "Inmuebles",
    "Propiedad horizontal"
  )
  return (
    <Filas
      filas={pedidos.map(([d]) => [
        d,
        i.documentos?.includes(d) ? (
          <Badge variant="success">Recibido</Badge>
        ) : (
          <Badge variant="secondary">Pendiente</Badge>
        ),
      ])}
    />
  )
}
