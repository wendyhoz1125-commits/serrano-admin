"use client"

/* Lo que debe estar listo antes de abrir la plataforma, y quién cambió qué. */
import Link from "next/link"

import { Nota } from "@/components/panel/configuracion-partes"
import { CAMBIAR, rutaDe, VER } from "@/components/panel/configuracion-pestanas"
import { PageHead } from "@/components/panel/page-head"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { configuracion } from "@/lib/configuracion"
import { contratoGeneral } from "@/lib/contrato"
import { ajustesDe, historialAjustes } from "@/lib/historial-ajustes"
import { conectado } from "@/lib/portales"
import { sedes } from "@/lib/sedes"
import { useSesion } from "@/lib/session"

const TONO = { Listo: "success", Falta: "info", Opcional: "brand" } as const

export function ConfiguracionLista() {
  const { puede } = useSesion()
  const c = configuracion.useValor()
  const contrato = contratoGeneral.useValor()
  const activas = sedes.useValor().filter((s) => s.activa)
  if (!puede(VER) && !puede(CAMBIAR))
    return <SinPermiso seccion="Configuración" />

  const ciudades = c.ciudades.filter((x) => x.activa)
  const conZonas = ciudades.filter((x) => x.zonas.length)
  const abiertos = c.horarios.dias.filter((t) => t.length).length
  const portales = c.portales.filter(conectado).length
  const cuantos = (n: number, uno: string, varios: string) =>
    `${n} ${n === 1 ? uno : varios}`

  const filas: {
    nombre: string
    detalle: string
    listo: boolean
    opcional?: boolean
    href: string
  }[] = [
    {
      nombre: "Empresa",
      detalle: "Nombre, contacto y horario",
      listo: !!(c.empresa.nombre && c.empresa.correo && c.empresa.telefono),
      href: rutaDe("empresa"),
    },
    {
      nombre: "Sedes",
      detalle: cuantos(activas.length, "sede activa", "sedes activas"),
      listo: activas.length > 0,
      href: "/usuarios/sedes",
    },
    {
      nombre: "Zonas",
      detalle:
        conZonas.length < ciudades.length
          ? `Sin zonas: ${ciudades
              .filter((x) => !x.zonas.length)
              .map((x) => x.nombre)
              .join(", ")}`
          : cuantos(ciudades.length, "ciudad activa", "ciudades activas"),
      listo: ciudades.length > 0 && conZonas.length === ciudades.length,
      href: rutaDe("zonas"),
    },
    {
      nombre: "Horarios de visitas",
      detalle: cuantos(abiertos, "día abierto", "días abiertos"),
      listo: abiertos > 0,
      href: rutaDe("horarios"),
    },
    {
      nombre: "Contrato",
      detalle: "Sin él no se puede publicar",
      listo: contrato.replace(/<[^>]*>/g, "").trim().length >= 50,
      href: rutaDe("contrato"),
    },
    {
      nombre: "Comisiones",
      detalle: "Sin ellas no se puede publicar",
      listo: [c.comisiones.propietario, c.comisiones.constructora].every(
        (t) => t.urbano > 0 && t.rural > 0
      ),
      href: rutaDe("comisiones"),
    },
    {
      nombre: "Gastos de cierre",
      detalle: "El abogado confirma los porcentajes",
      listo: Object.values(c.gastos).every((n) => n > 0),
      href: rutaDe("gastos"),
    },
    {
      nombre: "Plazos",
      detalle: cuantos(Object.keys(c.plazos).length, "plazo", "plazos"),
      listo: true,
      href: rutaDe("plazos"),
    },
    {
      nombre: "Documentos",
      detalle: cuantos(
        c.documentos.filter((d) => d.obligatorio).length,
        "obligatorio",
        "obligatorios"
      ),
      listo: c.documentos.some((d) => d.obligatorio),
      href: rutaDe("documentos"),
    },
    {
      nombre: "Validación con IA",
      detalle: `Versión ${c.validacion.length} en uso`,
      listo: c.validacion.length > 0,
      href: rutaDe("validacion"),
    },
    {
      nombre: "Portales",
      detalle: `${portales} de ${c.portales.length} conectados`,
      listo: portales === c.portales.length,
      opcional: true,
      href: rutaDe("portales"),
    },
  ]
  const faltan = filas.filter((f) => !f.listo && !f.opcional)

  return (
    <>
      <Volver href="/configuracion" />
      <PageHead
        title="¿Está todo configurado?"
        subtitle="Lo que debe estar listo para abrir la plataforma al público."
        actions={
          faltan.length > 0 && (
            <Link href={faltan[0].href} className={buttonVariants()}>
              Ir a lo que falta
            </Link>
          )
        }
      />
      {faltan.length === 0 ? (
        <Alert variant="success">
          Todo está configurado. Los clientes ya pueden publicar inmuebles.
        </Alert>
      ) : (
        <Alert variant="info">
          {faltan.length === 1 ? "Falta" : "Faltan"}:{" "}
          {faltan.map((f) => f.nombre).join(", ")}.
        </Alert>
      )}
      <Table label="Lista de configuración">
        <TableHeader>
          <TableRow>
            <TableHead>Qué</TableHead>
            <TableHead>Detalle</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((f) => {
            const estado = f.listo ? "Listo" : f.opcional ? "Opcional" : "Falta"
            return (
              <TableRow key={f.nombre}>
                <TableCell>
                  <b>{f.nombre}</b>
                </TableCell>
                <TableCell className="whitespace-normal">{f.detalle}</TableCell>
                <TableCell>
                  <Badge variant={TONO[estado]}>{estado}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={f.href}
                    aria-label={`${f.listo ? "Revisar" : "Configurar"} ${f.nombre}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    {f.listo ? "Revisar" : "Configurar"}
                  </Link>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <Nota>
        Cambiar la configuración nunca altera los contratos ya firmados ni las
        ofertas ya aceptadas.
      </Nota>
    </>
  )
}

export function ConfiguracionTrazabilidad() {
  const { puede } = useSesion()
  const eventos = ajustesDe(historialAjustes.useValor(), "configuracion")
  if (!puede(VER) && !puede(CAMBIAR))
    return <SinPermiso seccion="Configuración" />
  return (
    <Linea
      volver="/configuracion"
      subtitulo="Configuración"
      deEjemplo={eventos.some((e) => e.ejemplo)}
      eventos={eventos.map(aRegistro).reverse()}
    />
  )
}
