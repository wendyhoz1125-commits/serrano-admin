"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Maximize2, Minimize2 } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/* Ventana modal centrada (confirmaciones) sobre base-ui Dialog, con el mismo velo que la hoja lateral. */
const Dialog = DialogPrimitive.Root
const DialogClose = DialogPrimitive.Close

function DialogContent({
  className,
  children,
  title,
  description,
  ampliable,
  ...props
}: DialogPrimitive.Popup.Props & {
  title: string
  description?: string
  /** Agrega el botón para usar toda la pantalla. */
  ampliable?: boolean
}) {
  const [ampliado, setAmpliado] = useState(false)

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-[60] bg-primary/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-ampliado={ampliado || undefined}
        className={cn(
          "group/dialog fixed top-1/2 left-1/2 z-[70] flex max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl bg-background p-6 shadow-[0_24px_60px_rgb(26_28_30/0.3)] transition-[opacity,transform] duration-200 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
          className,
          ampliado &&
            "h-[calc(100dvh-16px)] max-h-none w-[calc(100%-16px)] max-w-none"
        )}
        {...props}
      >
        {ampliable && (
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="absolute top-5 right-5"
            aria-label={ampliado ? "Reducir la ventana" : "Ampliar la ventana"}
            title={ampliado ? "Reducir" : "Ampliar"}
            onClick={() => setAmpliado(!ampliado)}
          >
            {ampliado ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
          </Button>
        )}
        <DialogPrimitive.Title className="pr-11 font-heading text-[24px] leading-tight font-semibold">
          {title}
        </DialogPrimitive.Title>
        {description && (
          <DialogPrimitive.Description className="m-0 text-muted-foreground">
            {description}
          </DialogPrimitive.Description>
        )}
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

export { Dialog, DialogClose, DialogContent, DialogFooter }
