"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/* Hoja sobre base-ui Dialog: velo oscuro que cubre toda la página. En escritorio (lg) entra por la derecha (side sheet); en móvil y tablet sube desde abajo (bottom sheet). */
const Sheet = DialogPrimitive.Root
const SheetTrigger = DialogPrimitive.Trigger
const SheetClose = DialogPrimitive.Close

function SheetContent({
  className,
  children,
  title,
  ...props
}: DialogPrimitive.Popup.Props & { title: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-[60] bg-primary/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        className={cn(
          "fixed z-[70] flex flex-col bg-background outline-none transition-transform duration-300 ease-out max-lg:inset-x-0 max-lg:bottom-0 max-lg:max-h-dvh max-lg:shadow-[0_-16px_40px_rgb(26_28_30/0.2)] max-lg:data-[ending-style]:translate-y-full max-lg:data-[starting-style]:translate-y-full lg:inset-y-0 lg:right-0 lg:w-full lg:max-w-[440px] lg:shadow-[-16px_0_40px_rgb(26_28_30/0.2)] lg:data-[ending-style]:translate-x-full lg:data-[starting-style]:translate-x-full",
          className
        )}
        {...props}
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 lg:py-5">
          <DialogPrimitive.Title className="font-heading text-[24px] leading-tight font-semibold">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            render={<Button variant="ghost" size="icon" aria-label="Cerrar" />}
          >
            <X aria-hidden className="size-5" />
          </DialogPrimitive.Close>
        </header>
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex min-h-0 flex-1 flex-col gap-5 overflow-auto p-6", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"footer">) {
  return (
    <footer
      className={cn(
        "flex items-center gap-3 border-t border-border bg-background px-6 py-4",
        className
      )}
      {...props}
    />
  )
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetBody, SheetFooter }
