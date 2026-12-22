import type { Metadata } from "next"

import {
  ConfiguracionLista,
  ConfiguracionTrazabilidad,
} from "@/components/panel/configuracion-lista"
import { ConfiguracionView } from "@/components/panel/configuracion-view"
import { PESTANAS } from "@/components/panel/configuracion-pestanas"

export const dynamicParams = false

const APARTE: Record<string, string> = {
  lista: "Lista de configuración",
  trazabilidad: "Trazabilidad",
}

export function generateStaticParams() {
  return [
    ...PESTANAS.slice(1).map((p) => ({ pestana: p.id })),
    ...Object.keys(APARTE).map((pestana) => ({ pestana })),
  ]
}

type Props = { params: Promise<{ pestana: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pestana } = await params
  return {
    title: APARTE[pestana] ?? PESTANAS.find((p) => p.id === pestana)?.label,
  }
}

export default async function Page({ params }: Props) {
  const { pestana } = await params
  if (pestana === "lista") return <ConfiguracionLista />
  if (pestana === "trazabilidad") return <ConfiguracionTrazabilidad />
  return <ConfiguracionView pestana={pestana} />
}
