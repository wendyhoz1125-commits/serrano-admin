"use client"

/* Configuración: once pestañas con los datos y las reglas de la plataforma. */
import { History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Avisos } from "@/components/panel/configuracion-avisos"
import { Empresa } from "@/components/panel/configuracion-empresa"
import { Horarios } from "@/components/panel/configuracion-horarios"
import {
  CAMBIAR,
  rutaDe,
  VER,
  visibles,
} from "@/components/panel/configuracion-pestanas"
import type { Pestana } from "@/components/panel/configuracion-partes"
import { Portales } from "@/components/panel/configuracion-portales"
import {
  Comisiones,
  Documentos,
  Gastos,
  Plazos,
} from "@/components/panel/configuracion-reglas"
import { Validacion } from "@/components/panel/configuracion-validacion"
import { Zonas } from "@/components/panel/configuracion-zonas"
import { ContratoGeneral } from "@/components/panel/contrato-general"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import { NavTabs } from "@/components/ui/tabs"
import { Tip } from "@/components/ui/tooltip"
import { configuracion } from "@/lib/configuracion"
import { useSesion } from "@/lib/session"

const CONTENIDO: Record<string, (p: Pestana) => React.ReactNode> = {
  empresa: Empresa,
  zonas: Zonas,
  avisos: Avisos,
  horarios: Horarios,
  portales: Portales,
  validacion: Validacion,
  comisiones: Comisiones,
  gastos: Gastos,
  plazos: Plazos,
  documentos: Documentos,
}

export function ConfiguracionView({ pestana }: { pestana: string }) {
  const { puede } = useSesion()
  const config = configuracion.useValor()
  const [aviso, setAviso] = useState("")
  const lista = visibles(puede)
  const actual =
    lista.find((p) => p.id === pestana) ??
    /* Desde el menú se abre la primera que puede ver. */
    (pestana === "empresa" ? lista[0] : undefined)
  if (!actual) return <SinPermiso seccion="Configuración" />

  const Contenido = CONTENIDO[actual.id]
  const todo = puede(VER) || puede(CAMBIAR)

  return (
    <>
      <PageHead
        title="Configuración"
        subtitle="Datos y reglas generales de la plataforma."
        actions={
          todo && (
            <>
              <Link
                href="/configuracion/lista"
                className={buttonVariants({ variant: "outline" })}
              >
                ¿Está todo configurado?
              </Link>
              <Tip label="Trazabilidad">
                <Link
                  href={
                    actual.id === "contrato"
                      ? "/publicaciones/trazabilidad?de=contrato"
                      : "/configuracion/trazabilidad"
                  }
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
            </>
          )
        }
      />
      <NavTabs
        label="Configuración"
        actual={rutaDe(actual.id)}
        items={lista.map((p) => ({ label: p.label, href: rutaDe(p.id) }))}
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      {Contenido ? (
        <Contenido
          config={config}
          edita={actual.permisos.some(puede)}
          onListo={setAviso}
        />
      ) : (
        <ContratoGeneral dentro />
      )}
    </>
  )
}
