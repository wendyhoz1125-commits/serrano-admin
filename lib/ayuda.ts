/* Preguntas y respuestas de Ayuda. Si cambia cómo funciona una sección, su
   respuesta se corrige aquí. */
import { VER, visibles } from "@/components/panel/configuracion-pestanas"
import { habiles, type Configuracion } from "@/lib/configuracion"
import { MAX_CONTRAS } from "@/lib/ofertas"

export type Pregunta = {
  pregunta: string
  /** Los plazos salen de Configuración, para que no queden viejos. */
  respuesta: string | ((c: Configuracion) => string)
  enlace?: { texto: string; href: string }
  /** Permiso que hace falta para verla; sin dato, basta con ver el tema. */
  permiso?: string
}

export type TemaAyuda = {
  id: string
  nombre: string
  /** Quién lo ve; sin dato, todos. */
  ve?: (puede: (permiso: string) => boolean) => boolean
  preguntas: Pregunta[]
}

const alguno =
  (...permisos: string[]) =>
  (puede: (permiso: string) => boolean) =>
    permisos.some(puede)

export const TEMAS_AYUDA: TemaAyuda[] = [
  {
    id: "primeros-pasos",
    nombre: "Primeros pasos",
    preguntas: [
      {
        pregunta: "¿Por dónde empiezo cada día?",
        respuesta:
          "Por Inicio: ahí ves lo que necesita atención. En Notificaciones está lo nuevo de tus casos.",
        enlace: { texto: "Ir a Inicio", href: "/" },
      },
      {
        pregunta: "¿Dónde veo todo lo que tengo pendiente?",
        respuesta: (c) =>
          `En Mis tareas, desde Inicio. Muestra qué hacer, de qué módulo es y cuándo vence. Tienes ${habiles(c.plazos.asesor[0])} para cada una: si se vence, pasa a otro asesor y sale en Notificaciones.`,
        enlace: { texto: "Ver mis tareas", href: "/tareas" },
      },
      {
        pregunta: "¿Cómo vuelvo a ver el recorrido del panel?",
        respuesta:
          "Pulsa Ayuda, arriba a la derecha. «Ver el recorrido» te muestra cada sección y «Cómo usar esta pantalla» te explica las acciones de la que tienes abierta.",
      },
      {
        pregunta: "¿Por qué no puedo entrar a una sección?",
        respuesta:
          "Tu tipo de usuario no la incluye. Si la necesitas para tu trabajo, pídesela a quien administra el panel.",
      },
      {
        pregunta: "¿Cómo cambio mi contraseña?",
        respuesta:
          "En Mi cuenta, al final del menú. Escribe la contraseña actual y la nueva: mínimo 8 caracteres, con letras y números. Te enviamos un correo cuando cambia.",
        enlace: { texto: "Ir a Mi cuenta", href: "/mi-cuenta" },
      },
      {
        pregunta: "Olvidé mi contraseña, ¿qué hago?",
        respuesta:
          "En la pantalla de ingreso, usa «Olvidé mi contraseña». Te llega un enlace al correo que funciona durante 1 hora y solo se puede usar una vez.",
      },
      {
        pregunta: "¿Cómo marco mi entrada?",
        respuesta:
          "En Mi cuenta, Mi asistencia. Guardamos la hora y tu ubicación, así que el navegador te pedirá permiso. Si no la pudimos leer, revisa que el GPS esté encendido y vuelve a intentarlo.",
        enlace: { texto: "Ir a Mi asistencia", href: "/mi-cuenta/asistencia" },
      },
      {
        pregunta: "¿Por qué me piden el motivo de un cambio?",
        respuesta:
          "Cuando cambias algo que ya estaba guardado, el motivo queda en la trazabilidad junto con tu nombre y la fecha. Así cualquiera entiende después qué pasó.",
      },
    ],
  },
  {
    id: "inmuebles",
    nombre: "Inventario",
    ve: alguno("ver-cualquier-inmueble", "ver-solo-sus-inmuebles"),
    preguntas: [
      {
        pregunta: "¿Qué necesita un inmueble para salir en el sitio?",
        respuesta:
          "Los datos, el precio, la ubicación en el mapa, los documentos validados y la firma del propietario. Al firmar se publica solo. Las fotos son opcionales. En su ficha ves qué está listo y qué falta.",
        enlace: { texto: "Ver usados", href: "/inmuebles" },
      },
      {
        pregunta: "¿Quién puede publicar un inmueble?",
        respuesta:
          "Solo el dueño, porque es quien firma el contrato. En los proyectos firma el representante legal de la constructora.",
      },
      {
        pregunta: "¿Cómo deben ser las fotos?",
        respuesta:
          "En horizontal y con luz del día, en JPG o PNG de hasta 10 MB. Evita que salgan personas, placas o documentos. Una revisión automática marca las que conviene mirar.",
      },
      {
        pregunta: "¿Se ve la dirección exacta en el sitio?",
        respuesta:
          "No. La dirección solo la ve Serrano; en el sitio se muestra la zona.",
      },
      {
        pregunta: "¿Cómo paso un inmueble a otro asesor?",
        respuesta:
          "Con «Reasignar», en las acciones del inmueble. Solo aparece si tienes el permiso para asignar inmuebles. Escribe el motivo del cambio.",
      },
      {
        pregunta: "¿Qué es una tipología en un proyecto?",
        respuesta:
          "Es un tipo de unidad que se repite. Al crearla indicas en qué pisos está y cuánto cuesta en cada grupo de pisos.",
        enlace: { texto: "Ver proyectos", href: "/proyectos" },
      },
    ],
  },
  {
    id: "publicaciones",
    nombre: "Publicaciones y ofertas",
    ve: alguno("ver-cualquier-publicacion", "ver-solo-sus-publicaciones"),
    preguntas: [
      {
        pregunta: "¿Qué es una excepción?",
        respuesta:
          "Es algo que la validación no pudo resolver sola: un documento con 2 rechazos, una matrícula repetida, un embargo o una identidad que falló 3 veces. Las demás publicaciones avanzan y se publican solas.",
        enlace: { texto: "Ver publicaciones", href: "/publicaciones" },
      },
      {
        pregunta: "¿Cómo resuelvo una excepción?",
        respuesta:
          "Abre la publicación: arriba ves qué pasó y las opciones para resolverla. Elige una y escribe el motivo. Si le pides algo al propietario, él recibe ese mensaje.",
      },
      {
        pregunta: "¿Qué hago si la matrícula está repetida?",
        respuesta:
          "Compara las dos publicaciones y elige cuál sigue. Si dejas la que está en línea, la nueva queda rechazada. Si aceptas la nueva, pasa a firma y la anterior sale del sitio.",
      },
      {
        pregunta: "¿Puedo publicar un inmueble con embargo?",
        respuesta:
          "No, nadie puede hacerlo a mano. Pide un certificado nuevo: cuando muestre que el embargo se canceló, la publicación sigue.",
      },
      {
        pregunta: "¿Quién firma el contrato y cuánto tiempo tiene?",
        respuesta: (c) =>
          `Lo firma el propietario desde su cuenta, en ${habiles(c.plazos.firma[0])}. Si no firma a tiempo, la publicación vuelve a Borrador. Cada contrato se llena solo con el contrato general.`,
      },
      {
        pregunta: "¿Qué pasa cuando un propietario cambia su publicación?",
        respuesta:
          "El cambio se valida y se aplica al instante. Si no pasa, el sitio sigue mostrando los datos de antes y te llega como tarea y como aviso en la ficha del inmueble para que decidas: pedir un soporte, aplicarlo o dejarlo como estaba. Todos los cambios quedan en la trazabilidad del inmueble.",
        enlace: { texto: "Ver mis tareas", href: "/tareas" },
      },
      {
        pregunta: "¿Dónde veo quién cambió algo?",
        respuesta:
          "En el botón de trazabilidad de cada publicación, el del reloj. Muestra qué cambió, quién lo hizo, cuándo y por qué.",
      },
    ],
  },
  {
    id: "ofertas",
    nombre: "Ofertas y cierres",
    ve: alguno("ver-cualquier-oferta", "ver-solo-sus-ofertas"),
    preguntas: [
      {
        pregunta: "¿Qué pasos tiene una compra?",
        respuesta:
          "La oferta se envía y la decide el vendedor. Si la acepta, el comprador paga el 1 % para apartar, las dos partes firman la promesa y se paga el 10 %. Después vienen los costos, la notaría, el registro y la entrega.",
        enlace: { texto: "Ver ofertas", href: "/ofertas" },
      },
      {
        pregunta: "¿Cuántas contraofertas se pueden hacer?",
        respuesta: (c) =>
          `Hasta ${MAX_CONTRAS} cada parte. Cada contraoferta vale ${c.plazos.contraoferta[0]} días calendario y después vence sola.`,
      },
      {
        pregunta: "¿Por qué una oferta está en espera?",
        respuesta:
          "Porque el vendedor aceptó otra oferta por el mismo inmueble. Si esa persona paga el 1 %, las demás se rechazan solas. Si no paga, vuelven a estar activas.",
      },
      {
        pregunta: "¿Qué hago si la pasarela rechaza un pago?",
        respuesta:
          "No se cobró nada y el plazo no cambia. Escríbele al comprador para que lo intente otra vez o use otro medio de pago. Cuando el pago entra, la compra sigue sola.",
      },
      {
        pregunta: "¿Qué pasa si se atrasa una cuota de un proyecto?",
        respuesta: (c) =>
          `La plataforma le avisa al comprador al vencer y a los ${c.plazos.mora[0]} y ${c.plazos.mora[1]} días. A los ${c.plazos.mora[2]}, armas un nuevo plan de pagos o cierras según el contrato del proyecto.`,
      },
      {
        pregunta: "¿Qué hago cuando los costos esperan validación?",
        respuesta:
          "Revisa la liquidación y valídala para que comprador y vendedor puedan aceptarla. Si algo está mal, corrígela con una nota: queda una versión nueva y la anterior se guarda.",
      },
      {
        pregunta: "¿Puedo cambiar la cita de la notaría?",
        respuesta:
          "Sí, una sola vez. Si alguien vuelve a faltar, se toma como desistimiento de quien no asistió.",
      },
      {
        pregunta: "¿Qué pasa si una de las partes desiste?",
        respuesta:
          "Revisas el motivo y confirmas el desistimiento, o lo pasas al área legal. El dinero sigue en la fiduciaria hasta que haya una decisión.",
      },
    ],
  },
  {
    id: "creditos-seguros",
    nombre: "Créditos y seguros",
    ve: alguno("ver-cualquier-solicitud", "ver-solo-sus-solicitudes"),
    preguntas: [
      {
        pregunta: "¿Cómo avanza una solicitud de crédito?",
        respuesta:
          "Empiezas la gestión, consultas las entidades y registras lo que respondan. Cuando haya aprobaciones, envías las opciones al cliente para que elija una en su cuenta.",
        enlace: {
          texto: "Ver créditos",
          href: "/creditos-seguros?tipo=credito",
        },
      },
      {
        pregunta: "¿Cómo avanza una solicitud de seguro?",
        respuesta:
          "La plataforma revisa que la información esté completa. Tú agregas las opciones de las aseguradoras y se las envías al cliente. Él elige y le paga a la aseguradora; después cargas la póliza.",
        enlace: { texto: "Ver seguros", href: "/creditos-seguros" },
      },
      {
        pregunta: "¿Qué hago si falta un documento?",
        respuesta:
          "Pídeselo al cliente desde la solicitud y escribe qué debe enviar. Cuando llegue, la plataforma lo revisa y la solicitud sigue.",
      },
      {
        pregunta: "¿Y si ninguna entidad aprueba el crédito?",
        respuesta:
          "Puedes intentar con otra entidad o avisarle al cliente. Si sabes cuánto le prestarían, escribe ese monto para orientarlo.",
      },
    ],
  },
  {
    id: "clientes",
    nombre: "Clientes",
    ve: alguno("ver-cualquier-cliente", "ver-solo-sus-clientes"),
    preguntas: [
      {
        pregunta: "¿De dónde salen los clientes de la lista?",
        respuesta:
          "Aparecen cuando alguien crea su cuenta, escribe desde el sitio o llega por un portal. También puedes crearlos a mano.",
        enlace: { texto: "Ver clientes", href: "/clientes" },
      },
      {
        pregunta: "¿Cómo dejo programada una llamada?",
        respuesta:
          "En la ficha del cliente, programa el siguiente paso con su fecha y hora. Si pasa la hora y nadie lo atendió, se avisa a quien esté definido en Configuración.",
      },
      {
        pregunta: "¿Por qué no puedo borrar un cliente?",
        respuesta:
          "Porque todavía tiene inmuebles, ofertas, solicitudes, visitas o conversaciones en marcha. Ciérralos antes, o muévelo a la etapa Perdido.",
      },
      {
        pregunta: "El celular ya existe, ¿qué hago?",
        respuesta:
          "Esa persona ya está registrada. Abre su ficha desde el mismo aviso y sigue trabajando ahí, para que no quede repetida.",
      },
    ],
  },
  {
    id: "agenda",
    nombre: "Agenda y conversaciones",
    ve: alguno(
      "ver-cualquier-evento",
      "ver-solo-sus-eventos",
      "ver-cualquier-conversacion",
      "ver-solo-sus-conversaciones"
    ),
    preguntas: [
      {
        pregunta: "¿Quién confirma una visita?",
        respuesta: (c) =>
          `Quien la atiende. Si es el propietario, responde desde su cuenta en ${habiles(c.plazos.visita[0])}; si te respondió por fuera, regístralo en su nombre. Si no responde, pasa al asesor. Las del asesor se confirman solas cuando tiene la hora libre; si no, se proponen las 3 horas más cercanas.`,
        enlace: { texto: "Ver agenda", href: "/agenda" },
      },
      {
        pregunta: "¿Cuánto tiempo tengo para responder un mensaje?",
        respuesta: (c) =>
          `${habiles(c.plazos.asesor[0])}. No cuentan sábados, domingos ni festivos. Si se vence el plazo, la conversación pasa a otro asesor y se avisa al administrador.`,
        enlace: { texto: "Ver conversaciones", href: "/conversaciones" },
      },
      {
        pregunta: "¿El cliente ve las notas internas?",
        respuesta:
          "No. Las notas y los cambios de asesor solo los ve el equipo.",
      },
      {
        pregunta: "¿Cuándo se cierra una conversación?",
        respuesta: (c) =>
          `Cuando la marcas como resuelta, cuando el cliente la cierra, o sola después de ${c.plazos.chat[0]} días sin mensajes. Si hace falta, puedes reabrirla.`,
      },
    ],
  },
  {
    id: "usuarios",
    nombre: "Usuarios y permisos",
    ve: alguno(
      "ver-la-lista-de-usuarios",
      "crear-y-modificar-tipos-de-usuario-y-permisos"
    ),
    preguntas: [
      {
        pregunta: "¿Cómo invito a alguien del equipo?",
        respuesta:
          "En Usuarios, con «Nuevo usuario». Completa sus datos y elige su tipo. Le llega un correo para crear su contraseña y queda como Invitado hasta que lo haga.",
        enlace: { texto: "Ir a Usuarios", href: "/usuarios" },
      },
      {
        pregunta: "Invité a alguien y no ha creado su contraseña",
        respuesta:
          "El enlace del correo vence en 48 horas. Búscalo en la lista de usuarios y usa «Reenviar invitación».",
      },
      {
        pregunta: "¿Cómo cambio lo que puede hacer una persona?",
        respuesta:
          "Cambia su tipo de usuario, o los permisos de ese tipo. Si cambias un tipo, el cambio aplica a todas las personas que lo tienen. Quien tiene varios tipos suma los permisos de todos.",
      },
      {
        pregunta: "¿Es mejor borrar o desactivar a alguien?",
        respuesta:
          "Si solo quieres quitarle el acceso, déjalo Inactivo. Borrar lo saca de la lista y no se puede deshacer.",
      },
      {
        pregunta: "¿Para qué sirven los turnos y las guardias?",
        respuesta:
          "Con los turnos, la plataforma avisa si agendas una cita fuera del horario de la persona. Quien está de guardia recibe los contactos que llegan fuera de horario.",
      },
    ],
  },
  {
    id: "configuracion",
    nombre: "Configuración",
    ve: (puede) => visibles(puede).length > 0,
    preguntas: [
      {
        pregunta: "Cambié una comisión, ¿afecta los negocios en curso?",
        permiso: VER,
        respuesta:
          "No. Lo que ya se aceptó o firmó conserva sus valores. El cambio aplica a los negocios nuevos.",
        enlace: { texto: "Ir a Configuración", href: "/configuracion" },
      },
      {
        pregunta: "¿Cómo decido a quién se le avisa?",
        permiso: VER,
        respuesta:
          "En Configuración, Avisos. Para cada situación eliges el canal y a quién avisar. Cada persona solo recibe avisos de los casos que puede ver.",
      },
      {
        pregunta: "¿Cómo envío los inmuebles a los portales?",
        enlace: { texto: "Ir a Portales", href: "/configuracion/portales" },
        respuesta:
          "En Configuración, Portales, conectas cada portal con la clave o el archivo que pide. También relacionas los barrios, porque cada portal usa sus propios nombres.",
      },
    ],
  },
  {
    id: "sitio-web",
    nombre: "Sitio web",
    ve: alguno(
      "editar-las-paginas-del-sitio",
      "editar-los-textos-y-sus-traducciones",
      "publicar-los-cambios-del-sitio"
    ),
    preguntas: [
      {
        pregunta: "¿Cómo cambio un texto o una foto del sitio?",
        respuesta:
          "En Sitio web, abre la página y elige la sección. Puedes guardar un borrador y ver cómo queda. El sitio sigue igual hasta que se publiquen los cambios.",
        enlace: { texto: "Ir a Sitio web", href: "/sitio-web" },
      },
      {
        pregunta: "¿Qué pasa si un texto no tiene traducción?",
        respuesta:
          "El sitio en inglés lo muestra en español. En la pestaña Textos puedes ver los que faltan y traducirlos.",
      },
      {
        pregunta: "¿Por qué no puedo publicar mis cambios?",
        respuesta:
          "Te falta el permiso para publicar los cambios del sitio. Guarda el borrador para que lo publique alguien que lo tenga.",
      },
    ],
  },
]
