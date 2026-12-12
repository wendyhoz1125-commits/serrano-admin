import { NavTabs } from "@/components/ui/tabs"

export function UsuariosTabs({ actual }: { actual: string }) {
  return (
    <NavTabs
      label="Secciones de usuarios"
      actual={actual}
      items={[
        { label: "Personas", href: "/usuarios" },
        { label: "Sedes", href: "/usuarios/sedes" },
        { label: "Turnos", href: "/usuarios/turnos" },
        { label: "Asistencia", href: "/usuarios/asistencia" },
      ]}
    />
  )
}
