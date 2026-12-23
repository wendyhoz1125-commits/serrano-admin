"use client"

/* Toda edición de algo ya guardado dice por qué se hace. */
import { useErrorCampo } from "@/components/panel/errores"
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
  const error = useErrorCampo(id)
  return (
    <Field {...error.caja}>
      <Label htmlFor={id}>¿Por qué haces el cambio?</Label>
      <Textarea
        id={id}
        rows={2}
        {...error.control}
        placeholder="Queda en la trazabilidad"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {error.texto}
    </Field>
  )
}
