"use client"

/* Toda edición de algo ya guardado dice por qué se hace. */
import { Field, Label } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export function CampoMotivo({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <Label htmlFor={id}>¿Por qué haces el cambio?</Label>
      <Textarea
        id={id}
        rows={2}
        placeholder="Queda en la trazabilidad"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}
