import type { LucideIcon } from "lucide-react"

import { Card } from "@/components/ui/card"

/** Estado vacío: ícono, título, explicación y acciones. */
export function EmptyState({
  icon: Icon,
  title,
  titleAs: Titulo = "h2",
  children,
  actions,
}: {
  icon: LucideIcon
  title: string
  titleAs?: "h1" | "h2"
  children: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <Card className="items-center gap-4 px-6 py-12 text-center">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground"
      >
        <Icon className="size-[22px]" />
      </span>
      <Titulo className="text-[24px] leading-tight">{title}</Titulo>
      <p className="max-w-[480px] text-base text-muted-foreground">
        {children}
      </p>
      {actions && (
        <div className="flex flex-wrap justify-center gap-3 max-sm:w-full">
          {actions}
        </div>
      )}
    </Card>
  )
}
