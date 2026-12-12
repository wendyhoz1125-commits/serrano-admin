import { NavTabs } from "@/components/ui/tabs"

export function MiCuentaTabs({ actual }: { actual: string }) {
  return (
    <NavTabs
      label="Secciones de mi cuenta"
      actual={actual}
      items={[
        { label: "Mis datos", href: "/mi-cuenta" },
        { label: "Mi asistencia", href: "/mi-cuenta/asistencia" },
      ]}
    />
  )
}
