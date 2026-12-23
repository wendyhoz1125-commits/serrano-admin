"use client"

/* Todo lo que se ha hecho con una publicación, de lo más reciente a lo más antiguo. */
import { History } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { EmptyState } from "@/components/panel/empty-state"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Input } from "@/components/ui/input"
import type { Evento } from "@/lib/casos"
import { historialDe } from "@/lib/historial-ejemplo"
import { ajustesDe, historialAjustes } from "@/lib/historial-ajustes"
import { useResumen } from "@/lib/inicio"

const momento = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
  })

/* Para buscar sin importar tildes ni mayúsculas. */
export const llano = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

export type Registro = {
  /* Lo guardado de una sola vez comparte esta clave. */
  clave: string
  quien: string
  fecha: string
  accion: string
  campo: string
  antes: string
  despues: string
  motivo: string
}

/* Un contrato entero no cabe: se abre si se quiere leer. */
function Valor({ texto }: { texto: string }) {
  if (texto.length <= 140) return <b>{texto}</b>
  return (
    <details className="inline-block align-top">
      <summary className="cursor-pointer font-bold">texto completo</summary>
      <div className="mt-2 max-h-72 overflow-y-auto">{texto}</div>
    </details>
  )
}

/* Un punto de la línea: quién, cuándo, qué hizo y cada campo que puso. */
function Paso({ cambios: recientes }: { cambios: Registro[] }) {
  /* La lista viene al revés; dentro de un registro se lee en su orden. */
  const cambios = [...recientes].reverse()
  const { quien, fecha } = cambios[0]
  const acciones = [...new Set(cambios.map((c) => c.accion))]
  return (
    <li className="relative pb-7 pl-7 last:pb-0">
      <span
        aria-hidden
        className="absolute top-1 -left-[9px] size-4 rounded-full border-4 border-background bg-foreground"
      />
      <b className="block">{quien}</b>
      <span className="block text-sm text-muted-foreground first-letter:uppercase">
        {fecha}
      </span>
      {acciones.map((accion) => {
        const suyos = cambios.filter((c) => c.accion === accion)
        const motivo = suyos.find((c) => c.motivo)?.motivo
        return (
          <div key={accion} className="mt-2 text-sm">
            <p className="font-semibold">{accion}</p>
            {suyos
              .filter((c) => c.despues)
              .map((c, n) => (
                <div key={n} className="whitespace-pre-line">
                  <span className="text-muted-foreground">{c.campo}: </span>
                  {c.antes ? (
                    <>
                      de <Valor texto={c.antes} /> a{" "}
                    </>
                  ) : (
                    "se estableció a "
                  )}
                  <Valor texto={c.despues} />
                </div>
              ))}
            {motivo && (
              <div className="whitespace-pre-line">
                <span className="text-muted-foreground">Motivo: </span>
                {motivo}
              </div>
            )}
          </div>
        )
      })}
    </li>
  )
}

const AJUSTES = {
  sesiones: "Sesiones de fotos",
  contrato: "Contrato general",
}

export const aRegistro = (e: Evento): Registro => ({
  clave: e.fecha + e.quien,
  quien: e.quien,
  fecha: momento(e.fecha),
  accion: e.texto,
  campo: e.campo ?? "Valor",
  antes: e.antes ?? "",
  despues: e.despues ?? "",
  motivo: e.motivo ?? "",
})

export function TrazabilidadPublicacion() {
  const parametros = useSearchParams()
  const id = parametros.get("id")
  const pedido = parametros.get("de")
  const ajuste =
    pedido === "sesiones" || pedido === "contrato" ? pedido : undefined
  const { publicaciones: lista } = useResumen()
  const ajustes = historialAjustes.useValor()
  if (!lista) return <SinPermiso seccion="Publicaciones y ofertas" />

  if (ajuste)
    return (
      <Linea
        key={ajuste}
        volver={`/publicaciones/${ajuste}`}
        subtitulo={AJUSTES[ajuste]}
        deEjemplo={ajustesDe(ajustes, ajuste).some((e) => e.ejemplo)}
        eventos={ajustesDe(ajustes, ajuste).map(aRegistro).reverse()}
      />
    )

  const p = lista.find((x) => x.id === id)
  if (!p)
    return (
      <>
        <Volver href="/publicaciones" />
        <EmptyState icon={History} title="No encontramos esa publicación">
          Vuelve a la lista y elige otra.
        </EmptyState>
      </>
    )

  const historial = historialDe(p)
  return (
    <Linea
      key={p.id}
      volver="/publicaciones"
      subtitulo={`${p.titulo} · estado actual: ${p.estado}`}
      deEjemplo={historial.some((e) => e.ejemplo)}
      eventos={[
        ...historial.map(aRegistro).reverse(),
        /* Del envío solo se sabe hace cuánto fue. */
        {
          clave: "envio",
          quien: p.cliente,
          fecha: p.cuando,
          accion: "Envió la publicación",
          campo: "",
          antes: "",
          despues: "",
          motivo: "",
        },
      ]}
    />
  )
}

export function Linea({
  volver,
  subtitulo,
  eventos,
  deEjemplo,
}: {
  volver: string
  subtitulo: string
  eventos: Registro[]
  deEjemplo?: boolean
}) {
  const [texto, setTexto] = useState("")
  const buscado = llano(texto.trim())
  const visibles = eventos.filter((e) =>
    llano(Object.values(e).join(" ")).includes(buscado)
  )
  const registros = [...new Set(visibles.map((e) => e.clave))]

  return (
    <>
      <Volver href={volver} />
      <PageHead title="Trazabilidad" subtitle={subtitulo} />
      <Input
        type="search"
        aria-label="Buscar en la trazabilidad"
        placeholder="Buscar por acción, persona, fecha, valor o motivo"
        className="h-9 w-full sm:w-[420px]"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      {deEjemplo && (
        <p className="text-sm text-muted-foreground">
          Incluye movimientos de ejemplo.
        </p>
      )}
      {eventos.length === 0 ? (
        <EmptyState icon={History} title="Todavía no hay cambios">
          Cuando alguien guarde un cambio, aparecerá aquí.
        </EmptyState>
      ) : registros.length === 0 ? (
        <EmptyState icon={History} title="No hay acciones con esa búsqueda">
          Prueba con otra palabra.
        </EmptyState>
      ) : (
        /* Una sola línea de principio a fin. */
        <ol className="ml-2 max-w-3xl border-l-2 border-foreground/30">
          {registros.map((clave) => (
            <Paso
              key={clave}
              cambios={visibles.filter((e) => e.clave === clave)}
            />
          ))}
        </ol>
      )}
    </>
  )
}
