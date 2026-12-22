"use client"

/* El paso en que va la oferta y lo que puede hacer Serrano. Lo que hacen la
   pasarela y las partes desde su cuenta se simula mientras no hay servidor. */
import type { Ventana } from "@/components/panel/oferta-ventanas"
import { Confirmar } from "@/components/panel/confirmar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { Liquidacion, Oferta, Parte } from "@/lib/casos"
import { cuentas } from "@/lib/cierre"
import { dias } from "@/lib/configuracion"
import { pesos } from "@/lib/inmuebles"
import {
  condicionesDe,
  plazoDe,
  plazoEquipo,
  aceptar,
  acordado,
  completa,
  decide,
  guardarOferta,
  moraLimite,
  pagosDe,
  planDe,
  puedeContraofertar,
  reactivarEnEspera,
  rechazarEnEspera,
  turno,
  type Anotacion,
} from "@/lib/ofertas"
import { promesaDe } from "@/lib/promesa"
import { confirmarDesembolso } from "@/lib/solicitudes"

const PASARELA = "Pasarela de pagos"
const PLATAFORMA = "Plataforma"

export function PasoOferta({
  o: base,
  quien,
  puede,
  abrir,
  onAviso,
}: {
  o: Oferta
  quien: string
  puede: boolean
  abrir: (v: Ventana) => void
  onAviso: (texto: string) => void
}) {
  const o = completa(base)
  const { serrano, texto } = turno(o)
  const l = o.liquidacion

  function guardar(
    cambio: Partial<Oferta>,
    aviso: string,
    dato: Anotacion,
    autor = quien
  ) {
    onAviso(
      guardarOferta(base, cambio, autor, dato)
        ? aviso
        : "No pudimos guardar: el navegador no tiene espacio."
    )
  }
  const prueba = (etiqueta: string, al: () => void) => (
    <Button
      variant="ghost"
      className="h-auto min-h-8 whitespace-normal"
      onClick={al}
    >
      Modo de prueba: {etiqueta}
    </Button>
  )
  const recordar = (a: string, etiqueta = "Enviar recordatorio") => (
    <Button
      variant="outline"
      onClick={() =>
        onAviso(`Le enviamos el recordatorio a ${a}. (Modo de prueba.)`)
      }
    >
      {etiqueta}
    </Button>
  )
  const nota = (t: string) => (
    <p className="text-sm text-muted-foreground">{t}</p>
  )

  const rechaza = () =>
    prueba("la pasarela rechaza el pago", () => {
      const pago = pagosDe(o).find((p) => !p.pagado)!.nombre
      const motivo = "Fondos insuficientes"
      guardar(
        {
          pagoFallido: {
            pago,
            motivo,
            intentos: (o.pagoFallido?.intentos ?? 0) + 1,
          },
        },
        `La pasarela rechazó el pago. ${o.comprador} puede intentarlo otra vez dentro del plazo.`,
        { accion: "Rechazó el pago", campo: pago, despues: motivo },
        PASARELA
      )
    })
  const f = o.pagoFallido
  const fallido = f && (
    <>
      {nota(
        `${f.pago}: ${f.motivo.toLowerCase()}. ${f.intentos === 1 ? "Va 1 intento" : `Van ${f.intentos} intentos`}. No se cobró nada y el plazo no cambia.`
      )}
      {!f.avisado && (
        <Button
          onClick={() =>
            guardar(
              { pagoFallido: { ...f, avisado: true } },
              `Le pedimos a ${o.comprador} que lo intente otra vez o use otro medio de pago. (Modo de prueba.)`,
              {
                accion: "Avisó del pago rechazado",
                campo: "Pago",
                despues: f.pago,
              }
            )
          }
        >
          Pedirle que lo intente otra vez
        </Button>
      )}
    </>
  )

  /** Firmas y pago completos: sigue la liquidación, o las cuotas del proyecto. */
  function firma(cambio: Partial<Oferta>, dato: Anotacion, autor: string) {
    const f = { ...o.firmas, ...cambio.firmas }
    const lista =
      !!f.comprador &&
      !!f.vendedor &&
      (o.proyecto || !!(cambio.promesaPagada ?? o.promesaPagada))
    guardar(
      {
        ...cambio,
        ...(lista && {
          etapa: 4,
          ...(!o.proyecto && {
            liquidacion: { version: 1, estado: "Por validar" } as Liquidacion,
          }),
        }),
      },
      lista
        ? o.proyecto
          ? "Contrato firmado: siguen las cuotas."
          : `Promesa completa: valida la liquidación en máximo ${plazoEquipo()}.`
        : `${dato.accion}.`,
      dato,
      autor
    )
  }
  const aceptaCostos = (p: Parte) => {
    const acepta = { ...l?.acepta, [p]: true }
    const ambas = !!acepta.comprador && !!acepta.vendedor
    guardar(
      {
        liquidacion: {
          ...l!,
          acepta,
          estado: ambas ? "Aceptada" : "Por aceptar",
        },
      },
      ambas ? "Las dos partes aceptaron los costos." : "Aceptó los costos.",
      {
        accion: "Aceptó los costos",
        campo: "Versión",
        despues: `${l!.version}`,
      },
      o[p]
    )
  }

  function acciones() {
    if (o.desistimiento) {
      const legal = o.desistimiento.estado === "Área legal"
      return (
        <>
          {nota(
            legal
              ? "El dinero sigue en la fiduciaria hasta que decidan."
              : `Revisa la causa, los soportes y cuánto se devuelve. Tienes ${plazoEquipo()}.`
          )}
          <Button onClick={() => abrir(legal ? "legal" : "confirmar")}>
            {legal ? "Registrar la decisión" : "Confirmar el desistimiento"}
          </Button>
          {!legal && (
            <Button
              variant="outline"
              onClick={() =>
                guardar(
                  {
                    desistimiento: {
                      ...o.desistimiento!,
                      estado: "Área legal",
                    },
                  },
                  "El caso pasó al área legal.",
                  { accion: "Pasó el desistimiento al área legal" }
                )
              }
            >
              Pasar al área legal
            </Button>
          )}
        </>
      )
    }
    if (o.espera)
      return nota(
        `Si la otra persona paga el 1 %, esta se rechaza sola. Si no paga en ${plazoDe(o, "apartado")}, se reactiva.`
      )

    if (o.etapa < 2) {
      const vence = prueba("se vence el plazo", () =>
        guardar(
          { cierre: "Vencida" },
          "La oferta venció y les avisamos a los dos.",
          { accion: "Venció sin respuesta" },
          "Plataforma"
        )
      )
      if (decide(o) === "comprador")
        return (
          <>
            {nota(
              `Tiene ${dias(condicionesDe(o).plazos.contraoferta[0])} para responder. Si no responde, vence.`
            )}
            {recordar(o.comprador)}
            {prueba("el comprador acepta", () => {
              if (
                aceptar(base, o.comprador, {
                  accion: "Aceptó la contraoferta",
                  campo: "Valor acordado",
                  despues: pesos(acordado(o)),
                })
              )
                onAviso("Oferta aceptada: sigue el apartado.")
            })}
            {puedeContraofertar(o, "comprador") &&
              prueba("el comprador contraoferta", () => {
                const antes = o.contras?.at(-2)?.valor ?? o.valor
                const valor = Math.round((antes + acordado(o)) / 2e6) * 1e6
                guardar(
                  {
                    contras: [
                      ...(o.contras ?? []),
                      { de: "comprador", valor, escrituras: o.escrituras },
                    ],
                  },
                  `Le llegó la contraoferta a ${o.vendedor}.`,
                  {
                    accion: "Contraofertó",
                    campo: "Valor",
                    antes: pesos(acordado(o)),
                    despues: pesos(valor),
                  },
                  o.comprador
                )
              })}
            {prueba("el comprador retira la oferta", () =>
              guardar(
                { cierre: "Retirada" },
                "El comprador retiró la oferta.",
                { accion: "Retiró la oferta" },
                o.comprador
              )
            )}
            {vence}
          </>
        )
      return (
        <>
          {nota(
            `Decide ${o.vendedor} desde su cuenta. Si te respondió por fuera, regístralo en su nombre: queda con tu usuario.`
          )}
          {recordar(o.vendedor, "Recordarle al vendedor")}
          <Button onClick={() => abrir("aceptar")}>Registrar aceptación</Button>
          <Button
            variant="outline"
            disabled={!puedeContraofertar(o, "vendedor")}
            onClick={() => abrir("contra")}
          >
            Registrar contraoferta
          </Button>
          {!puedeContraofertar(o, "vendedor") &&
            nota("Ya se usaron las 3 contraofertas: solo acepta o rechaza.")}
          <Button variant="destructive" onClick={() => abrir("rechazar")}>
            Registrar rechazo
          </Button>
          {vence}
        </>
      )
    }

    if (o.etapa === 2)
      return (
        <>
          {nota(
            `Tiene ${plazoDe(o, "apartado")}. Si no paga, la oferta cae${o.proyecto ? " y la unidad vuelve a estar disponible" : ", el inmueble sigue a la venta y se reactivan las que esperan"}.`
          )}
          {fallido}
          {!f && recordar(o.comprador, "Recordarle el pago")}
          {rechaza()}
          {prueba("la pasarela aprueba el pago", () => {
            const promesa = {
              nombre: "Generada por la plataforma",
              fecha: new Date().toLocaleDateString("es-CO"),
              texto: promesaDe(base),
            }
            guardar(
              { etapa: 3, documentos: { ...o.documentos, promesa } },
              o.proyecto
                ? "Unidad separada: el contrato ya está para firma."
                : "Apartado pagado: el inmueble salió de la venta y la promesa ya está para firma.",
              { accion: "Aprobó el pago del apartado" },
              PASARELA
            )
            rechazarEnEspera(base)
          })}
          {prueba("pasa el plazo sin pago", () => {
            guardar(
              { cierre: "Vencida" },
              "La oferta cayó. Se reactivaron las que estaban en espera.",
              { accion: "Venció sin el pago del apartado" },
              "Plataforma"
            )
            reactivarEnEspera(base)
          })}
        </>
      )

    if (o.etapa === 3) {
      const firmas = o.firmas ?? {}
      const faltan = (["comprador", "vendedor"] as const).filter(
        (p) => !firmas[p]
      )
      const debe: Parte =
        !firmas.comprador || (!o.proyecto && !o.promesaPagada)
          ? "comprador"
          : "vendedor"
      return (
        <>
          {fallido}
          {nota(
            `Tienen ${plazoDe(o, "promesa")}. Si no, cuenta como desistimiento de quien no cumplió.`
          )}
          {recordar(
            [...new Set([...faltan.map((p) => o[p]), o[debe]])].join(" y ")
          )}
          {faltan.map((p) => (
            <span key={p} className="contents">
              {prueba(`firma el ${p}`, () =>
                firma(
                  { firmas: { ...firmas, [p]: true } },
                  {
                    accion: `Firmó ${o.proyecto ? "el contrato" : "la promesa"}`,
                  },
                  o[p]
                )
              )}
            </span>
          ))}
          {!o.proyecto && !o.promesaPagada && rechaza()}
          {!o.proyecto &&
            !o.promesaPagada &&
            prueba("la pasarela aprueba el 10 %", () =>
              firma(
                { promesaPagada: true },
                { accion: "Aprobó el pago del 10 %" },
                PASARELA
              )
            )}
          {prueba("pasa el plazo", () =>
            guardar(
              {
                desistimiento: {
                  de: debe,
                  motivo: `No firmó o no pagó en ${plazoDe(o, "promesa")}.`,
                  estado: "En revisión",
                },
              },
              `Cuenta como desistimiento del ${debe}: revísalo.`,
              { accion: `Venció el plazo del ${debe}` },
              "Plataforma"
            )
          )}
        </>
      )
    }

    if (!l) {
      const { pagadas, total, mora, avisos } = planDe(o)
      const cuotas = { ...o.cuotas, pagadas }
      const plan = o.cuotas?.propuesta
      const numero = pagadas + 1
      const siguiente = avisos.find((d) => mora !== undefined && d > mora)
      const limite = moraLimite(o)
      if (plan)
        return (
          <>
            {nota(
              `${plan.cuotas} cuotas de ${pesos(plan.valor)}. Lo acepta desde su cuenta.`
            )}
            {recordar(o.comprador)}
            {prueba("el comprador acepta el plan", () =>
              guardar(
                {
                  cuotas: {
                    pagadas,
                    total: pagadas + plan.cuotas,
                    valor: plan.valor,
                  },
                },
                "Plan aceptado: la unidad está al día.",
                {
                  accion: "Aceptó el nuevo plan de pagos",
                  campo: "Cuotas",
                  despues: `${plan.cuotas} de ${pesos(plan.valor)}`,
                },
                o.comprador
              )
            )}
            {prueba("el comprador no lo acepta", () =>
              guardar(
                { cuotas: { ...cuotas, propuesta: undefined } },
                `${o.comprador} no aceptó el plan: arma otro o cierra según el contrato.`,
                { accion: "No aceptó el nuevo plan de pagos" },
                o.comprador
              )
            )}
          </>
        )
      return (
        <>
          {nota(
            limite
              ? "Arma un nuevo plan con el comprador o cierra la compra según el contrato del proyecto."
              : mora === undefined
                ? "La plataforma cobra y recuerda cada cuota."
                : `La plataforma avisa al vencer y a los ${avisos.slice(1, -1).join(" y ")} días. A los ${avisos.at(-1)}, nuevo plan o cierre.`
          )}
          {mora !== undefined && (
            <Button
              variant={limite ? "default" : "outline"}
              onClick={() => abrir("plan")}
            >
              Armar un nuevo plan de pagos
            </Button>
          )}
          {limite && (
            <Confirmar
              boton="Cerrar según el contrato"
              variant="destructive"
              titulo="Cerrar la compra de la unidad"
              detalle="Queda como desistimiento del comprador. En el siguiente paso defines cuánto se devuelve según el contrato del proyecto."
              onConfirmar={() =>
                guardar(
                  {
                    desistimiento: {
                      de: "comprador",
                      motivo: `La cuota ${numero} lleva ${dias(mora!)} en mora.`,
                      estado: "En revisión",
                    },
                  },
                  "La compra pasó a cierre: revisa cuánto se devuelve.",
                  {
                    accion: "Pasó la unidad a cierre por mora",
                    campo: "Cuota en mora",
                    despues: String(numero),
                  }
                )
              }
            />
          )}
          {pagadas < total && recordar(o.comprador, "Recordarle la cuota")}
          {pagadas < total &&
            prueba(`se paga la cuota ${numero}`, () =>
              guardar(
                { cuotas: { ...cuotas, pagadas: numero, mora: undefined } },
                `Cuota ${numero} pagada: la unidad está al día.`,
                {
                  accion: "Aprobó el pago de una cuota",
                  campo: "Cuota",
                  despues: `${numero} de ${total}`,
                },
                PASARELA
              )
            )}
          {pagadas < total &&
            mora === undefined &&
            prueba(`se vence la cuota ${numero}`, () =>
              guardar(
                { cuotas: { ...cuotas, mora: 0 } },
                `La cuota ${numero} venció: le avisamos a ${o.comprador}.`,
                {
                  accion: "Avisó que venció una cuota",
                  campo: "Cuota",
                  despues: String(numero),
                },
                PLATAFORMA
              )
            )}
          {siguiente !== undefined &&
            prueba(`pasan ${dias(siguiente)} sin pago`, () =>
              guardar(
                { cuotas: { ...cuotas, mora: siguiente } },
                siguiente === avisos.at(-1)
                  ? "Llegó al límite: arma un nuevo plan o cierra según el contrato."
                  : `Le avisamos otra vez a ${o.comprador}.`,
                {
                  accion: "Avisó de la mora",
                  campo: "Días en mora",
                  despues: String(siguiente),
                },
                PLATAFORMA
              )
            )}
          {mora === undefined &&
            prueba("terminan las cuotas y la obra", () =>
              guardar(
                {
                  liquidacion: { version: 1, estado: "Por validar" },
                  cuotas: { ...cuotas, pagadas: total },
                },
                "Cuotas al día: valida la liquidación.",
                { accion: "Terminaron las cuotas" },
                "Plataforma"
              )
            )}
        </>
      )
    }
    if (l.estado !== "Aceptada") {
      if (l.comentario || l.estado === "Por validar")
        return (
          <>
            {nota(
              l.comentario
                ? "Corrige la liquidación: queda una versión nueva y la vuelves a validar."
                : `Es obligatoria: nada avanza sin tu validación. Tienes ${plazoEquipo()}.`
            )}
            {!l.comentario && (
              <Button
                onClick={() =>
                  guardar(
                    { liquidacion: { ...l, estado: "Por aceptar" } },
                    "Costos validados: comprador y vendedor ya pueden aceptarlos.",
                    {
                      accion: "Validó los costos",
                      campo: "Versión",
                      despues: String(l.version),
                    }
                  )
                }
              >
                Validar los costos
              </Button>
            )}
            <Button
              variant={l.comentario ? "default" : "outline"}
              onClick={() => abrir("corregir")}
            >
              Corregir con una nota
            </Button>
          </>
        )
      return (
        <>
          {recordar(
            (["comprador", "vendedor"] as const)
              .filter((p) => !l.acepta?.[p])
              .map((p) => o[p])
              .join(" y ")
          )}
          {(["comprador", "vendedor"] as const)
            .filter((p) => !l.acepta?.[p])
            .map((p) => (
              <span key={p} className="contents">
                {prueba(`el ${p} acepta`, () => aceptaCostos(p))}
                {prueba(`el ${p} pide un ajuste`, () =>
                  guardar(
                    {
                      liquidacion: {
                        ...l,
                        comentario: {
                          de: p,
                          texto: "Falta sumar el pago de la hipoteca.",
                        },
                      },
                    },
                    "Pidieron un ajuste en los costos.",
                    { accion: "Pidió un ajuste en los costos" },
                    o[p]
                  )
                )}
              </span>
            ))}
        </>
      )
    }

    if (!o.escriturasFirmadas)
      return (
        <>
          {!o.cita ? (
            <Button onClick={() => abrir("cita")}>Programar la notaría</Button>
          ) : o.reprogramada ? (
            nota(
              "La cita ya se reprogramó una vez. Si vuelven a faltar, es un desistimiento de quien no asistió."
            )
          ) : (
            <Button variant="outline" onClick={() => abrir("cita")}>
              Reprogramar la cita
            </Button>
          )}
          {!o.saldoPagado && (
            <>
              {nota(
                `Paga ${pesos(cuentas(o).propio)} por la pasarela, ${plazoDe(o, "saldo")} antes de la firma. Si no paga, se aplaza la cita.`
              )}
              {fallido}
              {!f && recordar(o.comprador, "Recordarle el saldo")}
              {rechaza()}
              {prueba("la pasarela aprueba el saldo", () =>
                guardar(
                  { saldoPagado: true },
                  "Saldo pagado.",
                  { accion: "Aprobó el pago del saldo" },
                  PASARELA
                )
              )}
            </>
          )}
          {o.cita && o.saldoPagado && (
            <>
              <Button
                disabled={!o.documentos?.escritura}
                onClick={() =>
                  guardar(
                    { escriturasFirmadas: true },
                    "Escrituras firmadas: sigue el registro.",
                    { accion: "Marcó las escrituras firmadas" }
                  )
                }
              >
                Marcar escrituras firmadas
              </Button>
              {!o.documentos?.escritura &&
                nota("Adjunta la escritura firmada en Documentos.")}
            </>
          )}
          {o.cita && o.reprogramada && (
            <Button variant="destructive" onClick={() => abrir("desistir")}>
              Volvieron a faltar
            </Button>
          )}
        </>
      )

    if (o.registro !== "Registrada")
      return (
        <>
          {o.registro === "Devuelto" ? (
            <Button
              onClick={() =>
                guardar(
                  { registro: undefined, nota: undefined },
                  "Presentaste el trámite otra vez.",
                  { accion: "Presentó otra vez el registro" }
                )
              }
            >
              Presentarlo otra vez
            </Button>
          ) : (
            <>
              {nota(
                "La plataforma comprueba el registro con un certificado nuevo. Si lo devuelven, te toca corregirlo."
              )}
              {prueba("el certificado sale a nombre del comprador", () =>
                guardar(
                  { registro: "Registrada" },
                  `El inmueble ya está a nombre de ${o.comprador}.`,
                  { accion: "Comprobó el registro" },
                  PLATAFORMA
                )
              )}
              {prueba("el registro lo devuelve", () => abrir("devuelto"))}
            </>
          )}
        </>
      )
    if (o.financia && !o.desembolsado)
      return (
        <>
          {nota(
            `El banco gira ${pesos(cuentas(o).credito)} directo al vendedor. Confírmalo con el soporte antes de entregar.`
          )}
          <Button
            disabled={!o.documentos?.soporte}
            onClick={() => {
              guardar(
                { desembolsado: true },
                "Crédito desembolsado: se actualizó la solicitud del comprador.",
                {
                  accion: "Confirmó el desembolso del crédito",
                  campo: "Monto",
                  despues: pesos(cuentas(o).credito),
                }
              )
              confirmarDesembolso(o, quien)
            }}
          >
            Confirmar desembolso
          </Button>
          {!o.documentos?.soporte &&
            nota("Adjunta el soporte del banco en Documentos.")}
          <Button
            variant="outline"
            onClick={() =>
              onAviso(
                `Avisamos al banco y a ${o.comprador} que el crédito no ha llegado. (Modo de prueba.)`
              )
            }
          >
            El crédito no llega
          </Button>
        </>
      )
    return (
      <>
        {nota(
          `La fiduciaria descuenta la comisión y le gira ${pesos(cuentas(o).giro)} a ${o.vendedor}. Con el acta firmada, el inmueble pasa a Vendido.`
        )}
        {prueba("se gira el dinero y se firma el acta", () =>
          guardar(
            { cierre: "Vendida" },
            `Venta cerrada: avisamos a ${o.comprador} y a ${o.vendedor}.`,
            {
              accion: "Giró el dinero y cerró la venta",
              campo: "Giro al vendedor",
              despues: pesos(cuentas(o).giro),
            },
            PLATAFORMA
          )
        )}
      </>
    )
  }

  return (
    <Card className="gap-3 p-5">
      <h2 className="text-[22px]">
        {o.cierre ? "Cerrada" : serrano ? "Te toca" : "En espera"}
      </h2>
      <p className="text-muted-foreground">
        {o.cierre && o.nota ? o.nota : `${texto}.`}
      </p>
      {!o.cierre && !puede && (
        <p className="text-sm">
          Tu tipo de usuario no puede registrar este paso.
        </p>
      )}
      {!o.cierre && puede && (
        <>
          {acciones()}
          {!o.desistimiento &&
            o.etapa >= 2 &&
            !o.escriturasFirmadas &&
            prueba("alguien desiste", () => abrir("desistir"))}
        </>
      )}
    </Card>
  )
}
