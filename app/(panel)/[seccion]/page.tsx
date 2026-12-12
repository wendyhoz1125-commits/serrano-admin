import type { Metadata } from "next"

import { porProgramar } from "@/components/panel/nav"
import { Pendiente } from "@/components/panel/pendiente"

export const dynamicParams = false

export function generateStaticParams() {
  return porProgramar.map((s) => ({ seccion: s.slug }))
}

const nombre = (slug: string) =>
  porProgramar.find((s) => s.slug === slug)?.label ?? "Sección"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ seccion: string }>
}): Promise<Metadata> {
  return { title: nombre((await params).seccion) }
}

export default async function Page({
  params,
}: {
  params: Promise<{ seccion: string }>
}) {
  return <Pendiente title={nombre((await params).seccion)} />
}
