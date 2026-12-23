/* Recorrido guiado del panel: el general (qué hay en cada sección) y el de cada
   pantalla (para qué sirve cada acción). Si cambia el nombre de un botón o de
   una tarjeta que se explica aquí, se cambia también en `donde`. */
import { visibles } from "@/components/panel/configuracion-pestanas"
import { crearAlmacen } from "@/lib/almacen"
import { permisosSitio } from "@/lib/sitio"

type Puede = (permiso: string) => boolean

export type Paso = {
  /**
   * Lo que se resalta. En el recorrido general, opciones del menú. En una
   * pantalla, el texto con que empieza un botón o un campo; con prefijo:
   * `C:` tarjeta por su título, `T:` pestañas por su nombre y `#` un
   * `data-recorrido`. Si son varios, se resaltan juntos.
   */
  donde: string[]
  titulo: string
  texto: string
}

export type PasoGeneral = Paso & { href: string }

export type Pantalla = {
  id: string
  nombre: string
  ruta: string
  /** Parámetros que debe traer la dirección; vacío, cualquier valor. */
  con?: Record<string, string>
  /** `data-recorrido` que la distingue de otra con la misma dirección. */
  marca?: string
  pasos: Paso[]
}

/** Qué recorridos vio o saltó cada persona en este navegador: `general` o el `id` de la pantalla. */
export const recorridos = crearAlmacen<Record<string, string[]>>(
  "serrano-admin:recorrido",
  {}
)

export const GENERAL = "general"

export function marcarVisto(usuario: string, cual: string) {
  const todos = recorridos.leer()
  const suyos = todos[usuario] ?? []
  if (!suyos.includes(cual))
    recorridos.guardar({ ...todos, [usuario]: [...suyos, cual] })
}

/** Dos opciones del menú en un solo paso; si solo puede abrir una, se explica esa. */
function juntos(
  puede: [boolean, boolean],
  ambos: Omit<PasoGeneral, "donde" | "href">,
  a: Omit<PasoGeneral, "donde">,
  b: Omit<PasoGeneral, "donde">
): PasoGeneral[] {
  if (puede[0] && puede[1])
    return [{ ...ambos, donde: [a.titulo, b.titulo], href: a.href }]
  if (puede[0]) return [{ ...a, donde: [a.titulo] }]
  return puede[1] ? [{ ...b, donde: [b.titulo] }] : []
}

/** Solo las secciones que la persona puede abrir. */
export function pasosGenerales(puede: Puede): PasoGeneral[] {
  const ve = (uno: string, varios: string) =>
    puede(`ver-cualquier-${uno}`) || puede(`ver-solo-sus-${varios}`)
  const publicaciones = ve("publicacion", "publicaciones")
  const ofertas = ve("oferta", "ofertas")
  const solicitudes = ve("solicitud", "solicitudes")
  const agenda = ve("evento", "eventos")
  const conversaciones = ve("conversacion", "conversaciones")
  const sitio = permisosSitio(puede)
  const conTareas =
    publicaciones || ofertas || solicitudes || agenda || conversaciones

  const si = (veSeccion: boolean, paso: Omit<PasoGeneral, "donde">) =>
    veSeccion ? [{ ...paso, donde: [paso.titulo] }] : []

  return [
    ...si(true, {
      href: "/",
      titulo: "Inicio",
      texto: conTareas
        ? "Empieza el día aquí: ves lo que necesita atención. En Mis tareas está lo que debes hacer y cuándo vence."
        : "Empieza el día aquí. Vuelve cuando quieras desde el menú.",
    }),
    ...si(ve("inmueble", "inmuebles"), {
      href: "/inmuebles",
      titulo: "Inventario",
      texto: puede("crear-inmuebles-y-proyectos")
        ? "Todos los usados y proyectos, con su precio, estado, fotos y asesor. Desde aquí también creas uno nuevo."
        : "Todos los usados y proyectos, con su precio, estado, fotos y asesor.",
    }),
    ...si(publicaciones, {
      href: "/publicaciones",
      titulo: "Publicaciones y ofertas",
      texto:
        "La plataforma revisa y publica sola. Aquí resuelves las que quedaron con una excepción y ves las ofertas de cada una.",
    }),
    ...si(ofertas, {
      href: "/ofertas",
      titulo: "Ofertas y cierres",
      texto:
        "Sigue cada negocio de principio a fin: oferta, apartado, promesa, escrituras, registro y liquidación.",
    }),
    ...si(solicitudes, {
      href: "/creditos-seguros",
      titulo: "Créditos y seguros",
      texto:
        "Las solicitudes de crédito y de seguro de los clientes: en qué va cada una y qué paso sigue.",
    }),
    ...si(ve("cliente", "clientes"), {
      href: "/clientes",
      titulo: "Clientes",
      texto:
        "Tus contactos con su ficha, su etapa y su asesor. Registra cada llamada o visita para no perder el hilo.",
    }),
    ...juntos(
      [agenda, conversaciones],
      {
        titulo: "Agenda y conversaciones",
        texto:
          "Confirma las visitas o propón otra hora. En Conversaciones respondes los mensajes de los clientes.",
      },
      {
        href: "/agenda",
        titulo: "Agenda",
        texto: "Confirma las visitas o propón otra hora.",
      },
      {
        href: "/conversaciones",
        titulo: "Conversaciones",
        texto: "Aquí respondes los mensajes de los clientes.",
      }
    ),
    ...si(
      puede("ver-los-informes-de-todo-el-equipo") ||
        puede("ver-solo-sus-informes"),
      {
        href: "/informes",
        titulo: "Informes",
        texto:
          "Mira cómo van las ventas, los asesores y el inventario en el periodo que elijas.",
      }
    ),
    ...juntos(
      [
        puede("ver-la-lista-de-usuarios"),
        puede("crear-y-modificar-tipos-de-usuario-y-permisos"),
      ],
      {
        titulo: "Usuarios y permisos",
        texto:
          "Invita a tu equipo, revisa sus turnos y asistencia, y decide qué puede ver y hacer cada tipo de usuario.",
      },
      {
        href: "/usuarios",
        titulo: "Usuarios",
        texto: "Mira a tu equipo, sus sedes, sus turnos y su asistencia.",
      },
      {
        href: "/permisos",
        titulo: "Permisos",
        texto: "Decide qué puede ver y hacer cada tipo de usuario.",
      }
    ),
    ...juntos(
      [sitio.paginas || sitio.textos, visibles(puede).length > 0],
      {
        titulo: "Sitio web y configuración",
        texto:
          "Cambia los textos y fotos de la página web. En Configuración están la empresa, los plazos, las comisiones y los portales.",
      },
      {
        href: "/sitio-web",
        titulo: "Sitio web",
        texto: "Cambia los textos y fotos de la página web.",
      },
      {
        href: "/configuracion",
        titulo: "Configuración",
        texto: "Los datos y las reglas generales de la plataforma.",
      }
    ),
    {
      donde: ["Notificaciones"],
      href: "/notificaciones",
      titulo: "Notificaciones y tu cuenta",
      texto:
        "Te avisamos lo nuevo de tus casos. En Mi cuenta, al final del menú, cambias tu contraseña y marcas tu asistencia.",
    },
    {
      donde: ["ayuda"],
      href: "/",
      titulo: "¿Quieres verlo otra vez?",
      texto:
        "Pulsa Ayuda, aquí arriba. «Ver el recorrido» repite este, y «Cómo usar esta pantalla» te explica la sección donde estés.",
    },
  ]
}

/** Pantallas sin formularios a medias: solo desde ellas el recorrido va abriendo cada sección. */
export const SIN_FORMULARIO = [
  "/",
  "/tareas",
  "/inmuebles",
  "/inmuebles/ficha",
  "/proyectos",
  "/proyectos/ficha",
  "/publicaciones",
  "/ofertas",
  "/creditos-seguros",
  "/clientes",
  "/clientes/embudo",
  "/clientes/ficha",
  "/agenda",
  "/informes",
  "/informes/inventario",
  "/usuarios",
  "/sitio-web",
  "/notificaciones",
  "/ayuda",
]

/** Las acciones de cada pantalla. */
export const PANTALLAS: Pantalla[] = [
  {
    id: "inicio",
    nombre: "Inicio",
    ruta: "/",
    pasos: [
      {
        donde: ["#resumen"],
        titulo: "Lo que pasa hoy",
        texto:
          "Cuatro datos para empezar el día. Pulsa uno para abrir su lista.",
      },
      {
        donde: ["#atencion"],
        titulo: "Lo más urgente",
        texto:
          "Cada fila es un caso que espera por el equipo. El botón de la derecha te lleva a resolverlo.",
      },
      {
        donde: ["Ver todas las tareas"],
        titulo: "Todas las tareas",
        texto: "Abre Mis tareas, con todo lo pendiente y cuándo vence.",
      },
    ],
  },
  {
    id: "tareas",
    nombre: "Mis tareas",
    ruta: "/tareas",
    pasos: [
      {
        donde: ["Tipo de tarea"],
        titulo: "Separa por tema",
        texto: "Mira todas, solo las vencidas o las de un módulo.",
      },
      {
        donde: ["Persona", "Orden"],
        titulo: "Elige de quién",
        texto:
          "Revisa las tareas de una persona o de todo el equipo, y ordénalas por vencimiento.",
      },
      {
        donde: ["Atender: "],
        titulo: "Atiende cada una",
        texto: "El botón abre el caso en su módulo, listo para resolverlo.",
      },
    ],
  },
  {
    id: "usados",
    nombre: "Usados",
    ruta: "/inmuebles",
    pasos: [
      {
        donde: ["Nuevo inmueble"],
        titulo: "Agrega un usado",
        texto: "Regístralo tú mismo, paso a paso, y queda en el inventario.",
      },
      {
        donde: ["#filtros"],
        titulo: "Busca y filtra",
        texto:
          "Escribe un título, una dirección o un código. También puedes filtrar por zona, tipo y precio.",
      },
      {
        donde: ["Fichas", "Ocultar mapa"],
        titulo: "Cambia la vista",
        texto: "Míralos en fichas o en tabla, con mapa o sin él.",
      },
      {
        donde: ["Acciones de "],
        titulo: "Acciones rápidas",
        texto:
          "Desde aquí lo editas, se lo pasas a otro asesor o ves su trazabilidad.",
      },
    ],
  },
  {
    id: "usadoficha",
    nombre: "Ficha de un usado",
    ruta: "/inmuebles/ficha",
    con: { id: "" },
    pasos: [
      {
        donde: ["Trazabilidad", "Editar"],
        titulo: "Edita o reasigna",
        texto:
          "Cambia sus datos o pásalo a otro asesor. Cada cambio queda en Trazabilidad.",
      },
      {
        donde: ["Gestionar fotos"],
        titulo: "Gestiona las fotos",
        texto: "Sube, ordena o quita las fotos que se ven en la página web.",
      },
      {
        donde: ["C:Publicación"],
        titulo: "Cómo está publicado",
        texto: "Mira si está en el sitio y abre su publicación con «Ver».",
      },
      {
        donde: ["C:Clientes interesados"],
        titulo: "Quién está interesado",
        texto: "Los clientes vinculados a este usado.",
      },
    ],
  },
  {
    id: "proyectos",
    nombre: "Proyectos",
    ruta: "/proyectos",
    pasos: [
      {
        donde: ["Nuevo proyecto"],
        titulo: "Agrega un proyecto",
        texto: "Regístralo con su constructora, sus tipologías y sus precios.",
      },
      {
        donde: ["Acciones de "],
        titulo: "Acciones rápidas",
        texto: "Edítalo, pásalo a otro asesor o mira su trazabilidad.",
      },
    ],
  },
  {
    id: "proyectoficha",
    nombre: "Ficha de un proyecto",
    ruta: "/proyectos/ficha",
    con: { id: "" },
    pasos: [
      {
        donde: ["C:Tipologías"],
        titulo: "Tipologías y precios",
        texto: "El área, el precio y las unidades disponibles de cada tipo.",
      },
      {
        donde: ["C:Unidades en venta"],
        titulo: "Unidades en venta",
        texto:
          "Quién compra cada unidad y cómo van sus cuotas. «Ver» abre el negocio.",
      },
    ],
  },
  {
    id: "publicaciones",
    nombre: "Publicaciones y ofertas",
    ruta: "/publicaciones",
    pasos: [
      {
        donde: ["Buscar publicaciones", "Filtros"],
        titulo: "Busca y filtra",
        texto:
          "En Filtros eliges tipo, estado, asesor y excepción, y puedes marcar varios a la vez.",
      },
      {
        donde: ["Acciones de "],
        titulo: "Acciones de cada publicación",
        texto: "Abre el detalle, asigna un asesor o mira su trazabilidad.",
      },
      {
        donde: ["Configuración de publicaciones"],
        titulo: "Configuración",
        texto: "Aquí están las sesiones de fotos y el contrato general.",
      },
    ],
  },
  {
    id: "excepcion",
    nombre: "Una excepción",
    ruta: "/publicaciones/revisar",
    con: { id: "" },
    marca: "excepcion",
    pasos: [
      {
        donde: ["#excepcion"],
        titulo: "Qué la detuvo",
        texto: "La plataforma explica por qué no pudo publicarla sola.",
      },
      {
        donde: ["C:Qué hacer"],
        titulo: "Resuélvela",
        texto:
          "Pide lo que falta, mantén el rechazo o escríbele al propietario.",
      },
      {
        donde: ["C:Equipo"],
        titulo: "Asesor y nota interna",
        texto: "Cambia el asesor o deja una nota que solo ve el equipo.",
      },
    ],
  },
  {
    id: "publicacion",
    nombre: "Una publicación",
    ruta: "/publicaciones/revisar",
    con: { id: "" },
    pasos: [
      {
        donde: ["Qué se ve de la publicación"],
        titulo: "Todo en un solo lugar",
        texto:
          "En Ofertas ves quién ofertó y cuánto. En Métricas, cuántas personas la han visto.",
      },
      {
        donde: ["C:Cómo se publicó"],
        titulo: "Cómo se publicó",
        texto: "Las fechas de cada paso, desde el envío hasta la publicación.",
      },
      {
        donde: ["C:Documentos"],
        titulo: "Documentos",
        texto: "Abre con «Ver» cada documento que subió el propietario.",
      },
    ],
  },
  {
    id: "ofertas",
    nombre: "Ofertas y cierres",
    ruta: "/ofertas",
    pasos: [
      {
        donde: ["Buscar usados", "Estado"],
        titulo: "Encuentra un negocio",
        texto:
          "Busca por nombre, ciudad, vendedor o comprador, y filtra por estado.",
      },
      {
        donde: ["Ver ofertas"],
        titulo: "Ver las ofertas",
        texto:
          "Abre todas las ofertas de ese usado o proyecto. En «Pendiente» ves si algo espera por el equipo.",
      },
    ],
  },
  {
    id: "negocio",
    nombre: "Un negocio",
    ruta: "/ofertas",
    con: { id: "" },
    pasos: [
      {
        donde: ["C:Te toca"],
        titulo: "Te toca",
        texto: "Lo que el equipo debe hacer ahora para que el negocio avance.",
      },
      {
        donde: ["C:Pagos y firmas"],
        titulo: "Pagos y firmas",
        texto: "Qué se pagó, qué se firmó y qué falta.",
      },
      {
        donde: ["C:Etapa "],
        titulo: "En qué etapa va",
        texto: "Los pasos que ya pasó el negocio y los que faltan.",
      },
    ],
  },
  {
    id: "creditos",
    nombre: "Créditos y seguros",
    ruta: "/creditos-seguros",
    pasos: [
      {
        donde: ["Tipo de solicitud"],
        titulo: "Seguros o créditos",
        texto: "Cambia entre las solicitudes abiertas de cada tipo.",
      },
      {
        donde: ["Buscar solicitudes", "Estado"],
        titulo: "Busca y filtra",
        texto: "Encuentra una solicitud por código, cliente o inmueble.",
      },
      {
        donde: ["Acciones de la solicitud "],
        titulo: "Acciones de cada solicitud",
        texto: "Mírala, revísala o consulta su trazabilidad.",
      },
    ],
  },
  {
    id: "credito",
    nombre: "Un crédito",
    ruta: "/creditos-seguros",
    con: { id: "", tipo: "credito" },
    pasos: [
      {
        donde: ["C:Entidades consultadas"],
        titulo: "Entidades consultadas",
        texto: "Registra aquí la respuesta de cada banco.",
      },
      {
        donde: ["C:Te toca"],
        titulo: "Te toca",
        texto:
          "Envía las opciones al cliente, consulta otra entidad o pide correcciones.",
      },
    ],
  },
  {
    id: "seguro",
    nombre: "Un seguro",
    ruta: "/creditos-seguros",
    con: { id: "", tipo: "seguro" },
    pasos: [
      {
        donde: ["C:Te toca"],
        titulo: "Te toca",
        texto:
          "Agrega hasta 3 opciones de seguro o pídele al cliente la información que falta.",
      },
      {
        donde: ["C:Etapa "],
        titulo: "En qué etapa va",
        texto: "Los pasos que ya pasó la solicitud y los que faltan.",
      },
    ],
  },
  {
    id: "clientes",
    nombre: "Clientes",
    ruta: "/clientes",
    pasos: [
      {
        donde: ["Nuevo cliente"],
        titulo: "Agrega un cliente",
        texto: "Registra a quien llegó por llamada, valla u oficina.",
      },
      {
        donde: ["Lista", "Embudo"],
        titulo: "Lista o embudo",
        texto: "En el embudo ves a los clientes por etapa.",
      },
      {
        donde: ["#filtros"],
        titulo: "Busca y filtra",
        texto: "Por etapa, origen, asesor, embudo o interés.",
      },
      {
        donde: ["Acciones de "],
        titulo: "Acciones de cada cliente",
        texto: "Abre su ficha, modifica sus datos o mira su trazabilidad.",
      },
    ],
  },
  {
    id: "embudo",
    nombre: "Embudo",
    ruta: "/clientes/embudo",
    pasos: [
      {
        donde: ["Mover a "],
        titulo: "Cambia la etapa",
        texto: "Mueve al cliente a otra etapa y deja una nota si hace falta.",
      },
      {
        donde: ["Gestionar embudos"],
        titulo: "Gestiona los embudos",
        texto: "Crea embudos y cambia sus etapas.",
      },
    ],
  },
  {
    id: "cliente",
    nombre: "Ficha de un cliente",
    ruta: "/clientes/ficha",
    con: { id: "" },
    pasos: [
      {
        donde: ["WhatsApp", "Registrar gestión"],
        titulo: "Contacta y registra",
        texto:
          "Escríbele, cámbialo de etapa y deja anotada cada llamada o visita.",
      },
      {
        donde: ["C:Siguiente paso"],
        titulo: "Siguiente paso",
        texto:
          "Lo próximo que debes hacer con este cliente. Márcalo como hecho o cambia la fecha.",
      },
      {
        donde: ["C:Historial"],
        titulo: "Historial",
        texto: "Todo lo que ha pasado con el cliente, lo más reciente primero.",
      },
      {
        donde: ["C:Inmuebles vinculados"],
        titulo: "Usados y proyectos vinculados",
        texto: "Los que le interesan. Con «Vincular inmueble» agregas otro.",
      },
    ],
  },
  {
    id: "agenda",
    nombre: "Agenda",
    ruta: "/agenda",
    pasos: [
      {
        donde: ["#dia"],
        titulo: "Las visitas por día",
        texto: "Aquí ves la hora, el lugar, quién visita y quién atiende.",
      },
      {
        donde: ["Registrar en su nombre"],
        titulo: "Registra una respuesta",
        texto:
          "Si el dueño te respondió por teléfono, regístrala aquí en su nombre.",
      },
      {
        donde: ["Ver o reagendar"],
        titulo: "Mira o reagenda",
        texto: "Abre la cita para ver el detalle o cambiar la hora.",
      },
    ],
  },
  {
    id: "conversaciones",
    nombre: "Conversaciones",
    ruta: "/conversaciones",
    pasos: [
      {
        donde: ["Sin responder", "Cerradas"],
        titulo: "Tus bandejas",
        texto:
          "Empieza por las que están sin responder. En Mías ves solo las tuyas.",
      },
      {
        donde: ["Asignar", "Ver cliente"],
        titulo: "Asigna o mira al cliente",
        texto:
          "Pásale la conversación a otro asesor o abre la ficha del cliente.",
      },
      {
        donde: ["Respuesta rápida"],
        titulo: "Respuesta rápida",
        texto: "Elige un texto listo y edítalo antes de enviarlo.",
      },
      {
        donde: ["Chat del asistente", "Reglas del asistente"],
        titulo: "El asistente de IA",
        texto:
          "Revisa qué respondió el asistente y cambia las reglas que sigue.",
      },
    ],
  },
  {
    id: "informes",
    nombre: "Informes",
    ruta: "/informes",
    pasos: [
      {
        donde: ["Periodo"],
        titulo: "Elige el periodo",
        texto: "Todos los datos cambian según las fechas que elijas.",
      },
      {
        donde: ["Comercial", "Inventario"],
        titulo: "Dos informes",
        texto:
          "Comercial muestra clientes y asesores. Inventario, los usados y proyectos.",
      },
      {
        donde: ["Descargar"],
        titulo: "Descarga",
        texto: "Guarda el informe para compartirlo o abrirlo en Excel.",
      },
    ],
  },
  {
    id: "usuarios",
    nombre: "Usuarios",
    ruta: "/usuarios",
    pasos: [
      {
        donde: ["Nuevo usuario"],
        titulo: "Invita a alguien",
        texto:
          "Escribe sus datos y su tipo de usuario. Le llega un correo para crear su contraseña.",
      },
      {
        donde: ["Personas", "Asistencia"],
        titulo: "El equipo",
        texto:
          "Además de las personas, aquí están las sedes, los turnos y la asistencia.",
      },
      {
        donde: ["Modificar a ", "Borrar a "],
        titulo: "Modifica o borra",
        texto: "Cambia los datos de una persona o quítale el acceso.",
      },
    ],
  },
  {
    id: "permisos",
    nombre: "Permisos",
    ruta: "/permisos",
    pasos: [
      {
        donde: ["#tipo"],
        titulo: "Elige el tipo de usuario",
        texto: "Revisa los permisos de cada tipo o crea uno nuevo.",
      },
      {
        donde: ["C:Inventario"],
        titulo: "Marca lo que puede hacer",
        texto: "Cada casilla es un permiso. Están agrupados por módulo.",
      },
      {
        donde: ["Descartar cambios", "Guardar permisos"],
        titulo: "Guarda los cambios",
        texto: "Nada cambia hasta que pulses «Guardar permisos».",
      },
    ],
  },
  {
    id: "sitio",
    nombre: "Sitio web",
    ruta: "/sitio-web",
    pasos: [
      {
        donde: ["Páginas", "Textos"],
        titulo: "Páginas y textos",
        texto:
          "En Páginas cambias el contenido. En Textos, las traducciones al inglés.",
      },
      {
        donde: ["Editar contenido: ", "Ver en el sitio: "],
        titulo: "Edita una página",
        texto: "Cambia sus textos y fotos, o mírala como la ve el público.",
      },
    ],
  },
  {
    id: "pagina",
    nombre: "Editar una página",
    ruta: "/sitio-web/pagina",
    con: { id: "" },
    pasos: [
      {
        donde: ["C:Secciones de "],
        titulo: "Ordena las secciones",
        texto:
          "Arrástralas para cambiar el orden. Desmarca las que no quieras mostrar.",
      },
      {
        donde: ["Ver cómo queda"],
        titulo: "Mira antes de publicar",
        texto: "Revisa la página con tus cambios, sin que el público los vea.",
      },
      {
        donde: ["Guardar borrador", "Publicar cambios"],
        titulo: "Guarda o publica",
        texto:
          "El borrador queda solo para el equipo. Al publicar, sale en la página web.",
      },
    ],
  },
  {
    id: "configuracion",
    nombre: "Configuración",
    ruta: "/configuracion",
    pasos: [
      {
        donde: ["T:Configuración"],
        titulo: "Un tema en cada pestaña",
        texto:
          "Datos de la empresa, horarios, portales, comisiones, plazos y más.",
      },
      {
        donde: ["¿Está todo configurado?"],
        titulo: "Revisa qué falta",
        texto: "Una lista de lo que ya está listo y lo que falta por llenar.",
      },
      {
        donde: ["Trazabilidad"],
        titulo: "Quién cambió qué",
        texto: "Cada cambio queda con su fecha y la persona que lo hizo.",
      },
    ],
  },
  {
    id: "notificaciones",
    nombre: "Notificaciones",
    ruta: "/notificaciones",
    pasos: [
      {
        donde: ["Todas", "Sin leer"],
        titulo: "Lo nuevo primero",
        texto: "Mira todas o solo las que no has leído.",
      },
      {
        donde: ["Configurar avisos"],
        titulo: "Elige qué te avisa",
        texto: "Decide qué avisos se envían y a quién.",
      },
      {
        donde: ["Marcar todo como leído"],
        titulo: "Ponte al día",
        texto: "Deja el contador en cero cuando ya revisaste todo.",
      },
    ],
  },
  {
    id: "cuenta",
    nombre: "Mi cuenta",
    ruta: "/mi-cuenta",
    pasos: [
      {
        donde: ["Mi asistencia"],
        titulo: "Marca tu entrada",
        texto: "En Mi asistencia registras tu llegada y ves tus últimos días.",
      },
      {
        donde: ["C:Cambiar contraseña"],
        titulo: "Cambia tu contraseña",
        texto:
          "Escribe la actual y la nueva. Te avisamos por correo cuando cambia.",
      },
    ],
  },
]

/** La pantalla de esa dirección; si coinciden varias, la más específica. */
export function pantallaDe(
  pathname: string,
  busqueda: string,
  hayMarca: (marca: string) => boolean
) {
  const ruta = pathname.replace(/\/$/, "") || "/"
  const q = new URLSearchParams(busqueda)
  const peso = (p: Pantalla) =>
    Object.keys(p.con ?? {}).length + (p.marca ? 1 : 0)
  return PANTALLAS.filter(
    (p) =>
      p.ruta === ruta &&
      Object.entries(p.con ?? {}).every(([k, v]) =>
        v ? q.get(k) === v : q.has(k)
      ) &&
      (!p.marca || hayMarca(p.marca))
  ).sort((a, b) => peso(b) - peso(a))[0]
}
