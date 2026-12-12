import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/* Insignias en estilo shadcn (pastilla, borde fino). Colores: los de Serrano. */
const badgeVariants = cva(
  "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-4xl border px-2 text-xs leading-none font-medium whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        brand: "border-silver bg-accent text-accent-foreground",
        secondary: "border-input bg-secondary text-secondary-foreground",
        success: "border-success bg-success-soft text-success",
        info: "border-info bg-info-soft text-info",
        default: "border-primary bg-primary text-primary-foreground",
        outline: "border-border bg-transparent text-foreground",
        destructive: "border-destructive bg-transparent text-destructive",
      },
    },
    defaultVariants: { variant: "brand" },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
