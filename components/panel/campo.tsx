import { Checkbox } from "@/components/ui/checkbox"
import { useErrorCampo } from "@/components/panel/errores"
import { Field, Input, Label, PhoneInput } from "@/components/ui/input"

/** Etiqueta con «(opcional)» en menor peso cuando el texto termina así. */
export function Etiqueta({ texto }: { texto: string }) {
  const base = texto.replace(/ \(opcional\)$/, "")
  if (base === texto) return texto
  return (
    <>
      {base}{" "}
      <span className="font-normal text-muted-foreground">(opcional)</span>
    </>
  )
}

export function MensajeError({
  id,
  children,
}: {
  id: string
  children?: string
}) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {children}
    </p>
  )
}

/** Campo de formulario: etiqueta visible, ayuda y error debajo. */
export function Campo({
  id,
  label,
  ayuda,
  error,
  indicativo,
  onIndicativo,
  ...props
}: {
  id: string
  label: string
  ayuda?: string
  error?: string
  indicativo?: string
  onIndicativo?: (c: string) => void
} & React.ComponentProps<"input">) {
  const comunes = {
    id,
    name: id,
    "aria-invalid": !!error,
    "aria-describedby":
      [ayuda ? `${id}-ayuda` : "", error ? `${id}-error` : ""]
        .filter(Boolean)
        .join(" ") || undefined,
    ...props,
  }
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      {props.type === "tel" ? (
        <PhoneInput
          codigo={indicativo}
          onCodigoChange={onIndicativo}
          {...comunes}
        />
      ) : (
        <Input {...comunes} />
      )}
      {ayuda && (
        <span id={`${id}-ayuda`} className="text-sm text-muted-foreground">
          {ayuda}
        </span>
      )}
      <MensajeError id={`${id}-error`}>{error}</MensajeError>
    </Field>
  )
}

/** Casilla con texto a un lado y explicación opcional. */
export function Casilla({
  id,
  label,
  ayuda,
  checked,
  onChange,
  disabled,
}: {
  /** Solo hace falta si la casilla puede tener error. */
  id?: string
  label: string
  ayuda?: string
  checked: boolean
  onChange: (marcada: boolean) => void
  disabled?: boolean
}) {
  const error = useErrorCampo(id)
  const casilla = (
    <label className="flex min-h-7 cursor-pointer items-center gap-3 text-sm has-disabled:cursor-not-allowed">
      <Checkbox
        {...error.control}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onChange(v === true)}
      />
      <span className="flex flex-col">
        <span>{label}</span>
        {ayuda && <span className="text-muted-foreground">{ayuda}</span>}
      </span>
    </label>
  )
  if (!id) return casilla
  return (
    <div {...error.caja}>
      {casilla}
      {error.texto}
    </div>
  )
}
