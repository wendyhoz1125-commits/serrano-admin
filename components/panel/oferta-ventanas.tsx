"use client"

/* Los formularios de una oferta. Las decisiones del vendedor solo se registran
   en su nombre, diciendo cómo respondió. */
import { useState } from "react"

import { Casilla, Etiqueta, MensajeError } from "@/components/panel/campo"
import { Button } from "@/components/ui/button"
import {
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Desistimiento, Oferta, Pago, Parte } from "@/lib/casos"
import { CAUSAS_AJENAS, cuentas, resultado } from "@/lib/cierre"
import { dias } from "@/lib/configuracion"
import { pesos } from "@/lib/inmuebles"
import {
  condicionesDe,
  plazoDe,
  plazoEquipo,
  aceptar,
  acordado,
  completa,
  enEspera,
  FORMAS_PAGO,
  guardarOferta,
  MAX_CONTRAS,
  pagosDe,
  planDe,
  reactivarEnEspera,
  rondas,
  textoCita,
  type Anotacion,
} from "@/lib/ofertas"

export type Ventana =
  | "aceptar"
  | "contra"
  | "rechazar"
  | "cita"
  | "corregir"
  | "devuelto"
  | "desistir"
  | "confirmar"
  | "legal"
  | "plan"

const PLAZOS = ["En 30 días", "En 45 días", "En 60 días", "En 90 días"]
const MOTIVOS = [
  "El monto es muy bajo",
  "El vendedor ya recibió otra oferta",
  "El vendedor retiró el inmueble",
  "Otro",
]
const CANALES = ["Llamada telefónica", "WhatsApp", "En persona", "Correo"]
const PROPIA = "Decisión propia"

function Escoge({
  id,
  label,
  opciones,
  valor,
}: {
  id: string
  label: string
  opciones: readonly (string | readonly [string, string])[]
  valor?: string
}) {
  return (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      <Select id={id} name={id} defaultValue={valor}>
        {opciones.map((x) => {
          const [v, t] = typeof x === "string" ? [x, x] : x
          return (
            <option key={v} value={v}>
              {t}
            </option>
          )
        })}
      </Select>
    </Field>
  )
}

function Escribe({
  id,
  label,
  area,
  ...props
}: {
  id: string
  label: string
  area?: boolean
} & React.ComponentProps<"input">) {
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      {area ? (
        <Textarea id={id} name={id} rows={3} />
      ) : (
        <Input id={id} name={id} {...props} />
      )}
    </Field>
  )
}

export function VentanaOferta({
  ventana,
  o: base,
  quien,
  onListo,
}: {
  ventana: Ventana
  o: Oferta
  quien: string
  onListo: (aviso: string) => void
}) {
  const o = completa(base)
  const [error, setError] = useState("")
  const [confirmo, setConfirmo] = useState(false)
  const registra =
    ventana === "aceptar" || ventana === "contra" || ventana === "rechazar"
  const otras = enEspera(o)
  const c = cuentas(o)
  const d = o.desistimiento
  const res = d && resultado(o, d)
  const pagos = pagosDe(o)
  const plan = planDe(o)
  const porPagar = plan.enCuotas - plan.abonado

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const texto = (k: string) => String(datos.get(k) ?? "").trim()
    const numero = (k: string) => Number(texto(k).replace(/\D/g, ""))
    const guardar = (
      cambio: Partial<Oferta>,
      aviso: string,
      dato: Anotacion
    ) => {
      if (!guardarOferta(base, cambio, quien, dato)) {
        setError("No pudimos guardar: el navegador no tiene espacio.")
        return false
      }
      onListo(aviso)
      return true
    }
    if (registra && !confirmo)
      return setError(`Confirma que ${o.vendedor} te dio esta respuesta.`)
    const canal = `Respondió por: ${texto("canal").toLowerCase()}`

    if (ventana === "aceptar") {
      const listo = aceptar(base, quien, {
        accion: `Registró la aceptación en nombre de ${o.vendedor}`,
        campo: "Valor acordado",
        despues: pesos(acordado(o)),
        motivo: canal,
      })
      return listo
        ? onListo(
            `Oferta aceptada: le avisamos a ${o.comprador} que tiene ${plazoDe(o, "apartado")} para pagar.`
          )
        : setError("No pudimos guardar: el navegador no tiene espacio.")
    }
    if (ventana === "contra") {
      const valor = numero("valor")
      if (!valor) return setError("Escribe el monto de la contraoferta.")
      return void guardar(
        {
          etapa: 1,
          contras: [
            ...(o.contras ?? []),
            {
              de: "vendedor",
              valor,
              pago: texto("pago") as Pago,
              escrituras: texto("escrituras"),
              mensaje: texto("mensaje") || undefined,
            },
          ],
        },
        `Le enviamos la contraoferta a ${o.comprador}: tiene ${dias(condicionesDe(o).plazos.contraoferta[0])} para responder.`,
        {
          accion: `Registró una contraoferta en nombre de ${o.vendedor}`,
          campo: "Valor",
          antes: pesos(acordado(o)),
          despues: pesos(valor),
          motivo: canal,
        }
      )
    }
    if (ventana === "rechazar")
      return void guardar(
        { cierre: "Rechazada", nota: texto("motivo") },
        `Le avisamos a ${o.comprador} y le mostramos el motivo.`,
        {
          accion: `Registró el rechazo en nombre de ${o.vendedor}`,
          campo: "Motivo",
          despues: [texto("motivo"), texto("mensaje")]
            .filter(Boolean)
            .join(". "),
          motivo: canal,
        }
      )
    if (ventana === "cita") {
      const cita = {
        notaria: texto("notaria"),
        fecha: texto("fecha"),
        hora: texto("hora"),
      }
      if (!cita.notaria || !cita.fecha || !cita.hora)
        return setError("Completa la notaría, la fecha y la hora.")
      return void guardar(
        { cita, ...(o.cita && { reprogramada: true }) },
        "Comprador y vendedor ya ven la cita en su cuenta.",
        {
          accion: o.cita
            ? "Reprogramó la cita en la notaría"
            : "Programó la cita en la notaría",
          campo: "Cita",
          antes: o.cita && textoCita(o.cita),
          despues: textoCita(cita),
        }
      )
    }
    if (ventana === "corregir") {
      const comision = Number(texto("comision").replace(",", ".")) / 100
      const nota = texto("nota")
      if (!(comision > 0 && comision < 0.2))
        return setError("Escribe la comisión en porcentaje, por ejemplo 5.")
      if (!nota) return setError("Escribe qué corregiste y por qué.")
      const version = (o.liquidacion?.version ?? 0) + 1
      return void guardar(
        {
          liquidacion: {
            version,
            estado: "Por validar",
            comision,
            hipoteca: numero("hipoteca") || undefined,
            nota,
          },
        },
        `Quedó la versión ${version}. Falta validarla.`,
        {
          accion: "Corrigió la liquidación",
          campo: "Versión",
          antes: String(version - 1),
          despues: String(version),
          motivo: nota,
        }
      )
    }
    if (ventana === "devuelto") {
      const motivo = texto("motivo")
      if (!motivo) return setError("Escribe por qué lo devolvieron.")
      return void guardar(
        { registro: "Devuelto", nota: motivo },
        "Comprador y vendedor ya ven que el registro devolvió el trámite.",
        { accion: "El registro devolvió el trámite", motivo }
      )
    }
    if (ventana === "desistir") {
      const de = texto("de") as Parte
      const tipo = texto("tipo")
      const motivo = texto("motivo")
      if (!motivo) return setError("Escribe el motivo.")
      const nuevo: Desistimiento = {
        de,
        motivo,
        ajena: tipo !== PROPIA || undefined,
        estado: "En revisión",
      }
      const sinPagos = !pagos[0].pagado
      const listo = guardar(
        sinPagos ? { cierre: "Desistida" } : { desistimiento: nuevo },
        sinPagos
          ? "Se cerró sin costo y el inmueble sigue a la venta."
          : `Llegó un desistimiento: revísalo en máximo ${plazoEquipo()}.`,
        {
          accion: `Desistió el ${de}`,
          campo: "Causa",
          despues: tipo,
          motivo,
        }
      )
      if (listo && sinPagos) reactivarEnEspera(base)
      return
    }
    if (ventana === "plan") {
      const cuotas = numero("cuotas")
      if (!(cuotas >= 1 && cuotas <= 60))
        return setError("Escribe un número de cuotas entre 1 y 60.")
      const valor = Math.round(porPagar / cuotas)
      return void guardar(
        {
          cuotas: {
            ...o.cuotas,
            pagadas: plan.pagadas,
            propuesta: { cuotas, valor },
          },
        },
        `Le enviamos el plan a ${o.comprador}: ${cuotas} ${cuotas === 1 ? "cuota" : "cuotas"} de ${pesos(valor)}.`,
        {
          accion: "Propuso un nuevo plan de pagos",
          campo: "Cuotas",
          antes: `${plan.total - plan.pagadas} de ${pesos(plan.valor)}`,
          despues: `${cuotas} de ${pesos(valor)}`,
        }
      )
    }
    /* Confirmar el desistimiento o registrar lo que decidió el área legal. */
    const devuelve = numero("devuelve")
    const soporte = texto("soporte")
    if (texto("devuelve") === "")
      return setError("Escribe cuánto se devuelve. Si no se devuelve, pon 0.")
    if (!soporte) return setError("Escribe qué soportes revisaste.")
    guardar(
      { cierre: "Desistida", nota: `Se devuelven ${pesos(devuelve)}.` },
      `Desistimiento confirmado: se devuelven ${pesos(devuelve)} al comprador y el inmueble vuelve a la venta.`,
      {
        accion:
          ventana === "legal"
            ? "Registró la decisión del área legal"
            : "Confirmó el desistimiento",
        campo: "Se devuelve",
        despues: pesos(devuelve),
        motivo: soporte,
      }
    )
  }

  const textos: Record<
    Ventana,
    [titulo: string, detalle: string, boton: string]
  > = {
    aceptar: [
      "Registrar la aceptación",
      `Oferta de ${o.comprador} por ${pesos(acordado(o))}. Pasa a la etapa de ${o.proyecto ? "separación" : "apartado"}.`,
      "Registrar aceptación",
    ],
    contra: [
      "Registrar la contraoferta",
      `Lo que propone ${o.vendedor}. Es la ${rondas(o, "vendedor") + 1} de ${MAX_CONTRAS} del vendedor. ${o.comprador} puede ${rondas(o, "vendedor") + 1 < MAX_CONTRAS && rondas(o, "comprador") < MAX_CONTRAS ? "aceptarla, contraofertar o rechazarla" : "aceptarla o rechazarla"}.`,
      "Registrar y enviar",
    ],
    rechazar: [
      "Registrar el rechazo",
      `${o.comprador} verá el motivo. La oferta se cierra y no se puede deshacer.`,
      "Registrar rechazo",
    ],
    cita: [
      o.cita ? "Reprogramar la cita" : "Cita en la notaría",
      o.cita
        ? "Solo se puede una vez. Si vuelven a faltar, es un desistimiento."
        : "Comprador y vendedor la ven en su cuenta.",
      "Guardar",
    ],
    corregir: [
      "Corregir con una nota",
      "Queda una versión nueva y la anterior se guarda.",
      "Guardar versión",
    ],
    devuelto: [
      "El registro devolvió el trámite",
      "Corrígelo y preséntalo otra vez. El comprador lo ve en su cuenta.",
      "Guardar",
    ],
    desistir: [
      "Desistimiento",
      "Lo que envía una de las partes desde su cuenta.",
      "Enviar",
    ],
    confirmar: [
      "Confirmar el desistimiento",
      `${res?.texto ?? ""}. No se puede deshacer.`,
      "Confirmar",
    ],
    legal: [
      "Decisión del área legal",
      "Con ella se cierra la compra. No se puede deshacer.",
      "Registrar",
    ],
    plan: [
      "Nuevo plan de pagos",
      `Faltan ${pesos(porPagar)} de la cuota inicial. ${o.comprador} lo acepta desde su cuenta.`,
      "Enviar el plan",
    ],
  }
  const [titulo, detalle, boton] = textos[ventana]

  return (
    <DialogContent title={titulo} description={detalle}>
      <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
        {ventana === "aceptar" && (
          <>
            <dl className="flex flex-col divide-y">
              {pagos.map((p) => (
                <div
                  key={p.nombre}
                  className="flex flex-wrap justify-between gap-3 py-2"
                >
                  <dt className="text-muted-foreground">{p.nombre}</dt>
                  <dd className="font-semibold">{pesos(p.valor)}</dd>
                </div>
              ))}
            </dl>
            {otras > 0 && (
              <p>
                {otras === 1
                  ? "La otra oferta activa queda"
                  : `Las otras ${otras} ofertas activas quedan`}{" "}
                en espera. Si {o.comprador} paga, se rechazan solas; si no paga,
                se reactivan.
              </p>
            )}
          </>
        )}
        {ventana === "contra" && (
          <>
            <Escribe
              id="valor"
              label="Monto de la contraoferta"
              inputMode="numeric"
              placeholder={pesos(o.precio)}
            />
            <Escoge
              id="pago"
              label="Forma de pago"
              opciones={Object.entries(FORMAS_PAGO)}
              valor={o.pago}
            />
            <Escoge
              id="escrituras"
              label="Plazo para escrituras"
              opciones={PLAZOS}
              valor={o.escrituras}
            />
            <Escribe
              id="mensaje"
              label="Mensaje para el comprador (opcional)"
              area
            />
          </>
        )}
        {ventana === "rechazar" && (
          <>
            <Escoge
              id="motivo"
              label="Motivo"
              opciones={MOTIVOS}
              valor={MOTIVOS[0]}
            />
            <Escribe
              id="mensaje"
              label="Mensaje para el comprador (opcional)"
              area
            />
          </>
        )}
        {registra && (
          <>
            <Escoge
              id="canal"
              label="Cómo lo confirmó"
              opciones={CANALES}
              valor={CANALES[0]}
            />
            <Casilla
              label={`${o.vendedor} me dio esta respuesta y la registro en su nombre`}
              checked={confirmo}
              onChange={(v) => {
                setConfirmo(v)
                setError("")
              }}
            />
          </>
        )}
        {ventana === "plan" && (
          <Escribe
            id="cuotas"
            label="En cuántas cuotas mensuales"
            inputMode="numeric"
            defaultValue={plan.total - plan.pagadas}
          />
        )}
        {ventana === "cita" && (
          <>
            <Escribe
              id="notaria"
              label="Notaría"
              defaultValue={o.cita?.notaria}
            />
            <Escribe
              id="fecha"
              label="Fecha"
              type="date"
              defaultValue={o.cita?.fecha}
            />
            <Escribe
              id="hora"
              label="Hora"
              type="time"
              defaultValue={o.cita?.hora}
            />
          </>
        )}
        {ventana === "corregir" && (
          <>
            <Escribe
              id="comision"
              label="Comisión de Serrano, en %"
              inputMode="decimal"
              defaultValue={(c.tasa * 100).toLocaleString("es-CO", {
                maximumFractionDigits: 2,
              })}
            />
            <Escribe
              id="hipoteca"
              label="Pago de la hipoteca (opcional)"
              inputMode="numeric"
              defaultValue={c.hipoteca || ""}
            />
            <Escribe id="nota" label="Nota para las dos partes" area />
          </>
        )}
        {ventana === "devuelto" && (
          <Escribe id="motivo" label="Qué hay que corregir" area />
        )}
        {ventana === "desistir" && (
          <>
            <Escoge
              id="de"
              label="Quién desiste"
              opciones={[
                ["comprador", `${o.comprador}, comprador`],
                ["vendedor", `${o.vendedor}, vendedor`],
              ]}
              valor="comprador"
            />
            <Escoge
              id="tipo"
              label="Causa"
              opciones={[PROPIA, ...CAUSAS_AJENAS]}
              valor={PROPIA}
            />
            <Escribe id="motivo" label="Motivo" area />
          </>
        )}
        {(ventana === "confirmar" || ventana === "legal") && (
          <>
            <Escribe
              id="devuelve"
              label="Cuánto se le devuelve al comprador"
              inputMode="numeric"
              defaultValue={res?.devuelve}
            />
            <Escribe
              id="soporte"
              label={
                ventana === "legal"
                  ? "Qué se decidió"
                  : "Soportes que revisaste"
              }
              area
            />
          </>
        )}
        <MensajeError id="oferta-error">{error}</MensajeError>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancelar
          </DialogClose>
          <Button type="submit">{boton}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
