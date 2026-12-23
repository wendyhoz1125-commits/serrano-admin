/* Lo que envía quien publica desde el portal: aquí solo se consulta. */
import { Filas } from "@/components/panel/formulario"
import { Badge } from "@/components/ui/badge"
import { configuracion, documentosPara } from "@/lib/configuracion"
import type { Inmueble } from "@/lib/inmuebles"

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
