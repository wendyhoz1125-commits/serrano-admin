import * as React from "react"

import { cn } from "@/lib/utils"

/* Tabla de shadcn: contenedor con anillo fino y desplazamiento horizontal. */
function Table({
  className,
  label,
  ...props
}: React.ComponentProps<"table"> & { label: string }) {
  return (
    <div
      data-slot="table-container"
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative w-full overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader(props: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" {...props} />
}

function TableBody(props: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" {...props} />
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-border transition-colors last:border-0 [tbody_&]:hover:bg-muted/50",
        className
      )}
      {...props}
    />
  )
}

/* La columna de acciones queda a la vista aunque la tabla se desplace. */
const columnaFija = "sticky right-0 z-10 border-l border-border bg-card"

function TableHead({
  className,
  fija,
  ...props
}: React.ComponentProps<"th"> & { fija?: boolean }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        fija && columnaFija,
        "h-9 px-2 text-left align-middle text-xs font-semibold tracking-[0.06em] whitespace-nowrap text-muted-foreground uppercase",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  fija,
  ...props
}: React.ComponentProps<"td"> & { fija?: boolean }) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap",
        fija &&
          cn(
            columnaFija,
            "[tr:hover_&]:bg-[color-mix(in_srgb,var(--muted)_50%,var(--card))]"
          ),
        className
      )}
      {...props}
    />
  )
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }
