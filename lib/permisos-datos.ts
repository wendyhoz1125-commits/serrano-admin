/* Generado desde la lámina «Tipos de usuario y permisos» de Claude Design. */
export type Grupo = {
  id: string
  titulo: string
  descripcion: string
  columna: number
  permisos: [id: string, texto: string][]
}

export const GRUPOS: Grupo[] = [
  {
    id: "inmuebles-y-proyectos",
    titulo: "Inmuebles y proyectos",
    descripcion: "El inventario de la inmobiliaria.",
    columna: 0,
    permisos: [
      ["ver-cualquier-inmueble", "Puede ver cualquier inmueble"],
      ["ver-solo-sus-inmuebles", "Puede ver solo sus inmuebles"],
      ["crear-inmuebles-y-proyectos", "Puede crear inmuebles y proyectos"],
      ["modificar-cualquier-inmueble", "Puede modificar cualquier inmueble"],
      ["modificar-solo-sus-inmuebles", "Puede modificar solo sus inmuebles"],
      ["cambiar-la-disponibilidad", "Puede cambiar la disponibilidad"],
      [
        "publicar-en-el-sitio-y-en-portales",
        "Puede publicar en el sitio y en portales",
      ],
      [
        "asignar-un-inmueble-a-otro-usuario",
        "Puede asignar un inmueble a otro usuario",
      ],
      ["eliminar-inmuebles", "Puede eliminar inmuebles"],
    ],
  },
  {
    id: "publicaciones",
    titulo: "Publicaciones",
    descripcion: "Inmuebles y proyectos que suben los clientes.",
    columna: 0,
    permisos: [
      ["ver-cualquier-publicacion", "Puede ver cualquier publicación"],
      ["ver-solo-sus-publicaciones", "Puede ver solo sus publicaciones"],
      [
        "aprobar-o-devolver-cualquier-publicacion",
        "Puede resolver cualquier excepción",
      ],
      [
        "aprobar-o-devolver-solo-sus-publicaciones",
        "Puede resolver solo sus excepciones",
      ],
      [
        "modificar-cualquier-publicacion",
        "Puede modificar cualquier publicación",
      ],
      [
        "modificar-solo-sus-publicaciones",
        "Puede modificar solo sus publicaciones",
      ],
      [
        "eliminar-cualquier-publicacion",
        "Puede eliminar cualquier publicación",
      ],
      [
        "asignar-cualquier-publicacion-a-otro-usuario",
        "Puede asignar cualquier publicación a otro usuario",
      ],
      [
        "asignar-sus-publicaciones-a-otro-usuario",
        "Puede asignar sus publicaciones a otro usuario",
      ],
    ],
  },
  {
    id: "creditos-y-seguros",
    titulo: "Créditos y seguros",
    descripcion: "Solicitudes de crédito y de seguro.",
    columna: 0,
    permisos: [
      ["ver-cualquier-solicitud", "Puede ver cualquier solicitud"],
      ["ver-solo-sus-solicitudes", "Puede ver solo sus solicitudes"],
      ["gestionar-cualquier-solicitud", "Puede gestionar cualquier solicitud"],
      [
        "gestionar-solo-sus-solicitudes",
        "Puede gestionar solo sus solicitudes",
      ],
      [
        "asignar-una-solicitud-a-otro-usuario",
        "Puede asignar una solicitud a otro usuario",
      ],
    ],
  },
  {
    id: "agenda",
    titulo: "Agenda",
    descripcion: "Visitas y citas.",
    columna: 0,
    permisos: [
      [
        "asignar-un-nuevo-evento-a-otro-usuario",
        "Puede asignar un nuevo evento a otro usuario",
      ],
      [
        "asignar-sus-eventos-a-otro-usuario",
        "Puede asignar sus eventos a otro usuario",
      ],
      ["eliminar-cualquier-evento", "Puede eliminar cualquier evento"],
      ["eliminar-solo-sus-eventos", "Puede eliminar solo sus eventos"],
      ["ver-cualquier-evento", "Puede ver cualquier evento"],
      ["ver-solo-sus-eventos", "Puede ver solo sus eventos"],
      ["actualizar-cualquier-evento", "Puede actualizar cualquier evento"],
      ["actualizar-solo-sus-eventos", "Puede actualizar solo sus eventos"],
      [
        "cambiar-los-horarios-de-visitas",
        "Puede cambiar los horarios de visitas",
      ],
    ],
  },
  {
    id: "usuarios-y-permisos",
    titulo: "Usuarios y permisos",
    descripcion: "Quién entra al panel y qué puede hacer.",
    columna: 0,
    permisos: [
      ["crear-y-modificar-sedes", "Puede crear y modificar sedes"],
      ["definir-turnos-y-guardias", "Puede definir turnos y guardias"],
      [
        "ver-la-asistencia-de-todo-el-equipo",
        "Puede ver la asistencia de todo el equipo",
      ],
      ["ver-solo-su-asistencia", "Puede ver solo su asistencia"],
      ["ver-la-lista-de-usuarios", "Puede ver la lista de usuarios"],
      ["crear-y-modificar-usuarios", "Puede crear y modificar usuarios"],
      ["desactivar-o-borrar-usuarios", "Puede desactivar o borrar usuarios"],
      ["reenviar-invitaciones", "Puede reenviar invitaciones"],
      [
        "crear-y-modificar-tipos-de-usuario-y-permisos",
        "Puede crear y modificar tipos de usuario y permisos",
      ],
    ],
  },
  {
    id: "ofertas-y-cierres",
    titulo: "Ofertas y cierres",
    descripcion: "Ofertas, contraofertas y entrega de escrituras.",
    columna: 1,
    permisos: [
      ["ver-cualquier-oferta", "Puede ver cualquier oferta"],
      ["ver-solo-sus-ofertas", "Puede ver solo sus ofertas"],
      ["responder-cualquier-oferta", "Puede responder cualquier oferta"],
      ["responder-solo-sus-ofertas", "Puede responder solo sus ofertas"],
      [
        "actualizar-la-etapa-del-cierre",
        "Puede actualizar la etapa del cierre",
      ],
      ["subir-documentos-del-cierre", "Puede subir documentos del cierre"],
    ],
  },
  {
    id: "clientes",
    titulo: "Clientes",
    descripcion: "Personas que usan la plataforma.",
    columna: 1,
    permisos: [
      [
        "ver-los-informes-de-todo-el-equipo",
        "Puede ver los informes de todo el equipo",
      ],
      ["ver-solo-sus-informes", "Puede ver solo sus informes"],
      ["crear-y-modificar-embudos", "Puede crear y modificar embudos"],
      [
        "asignar-cualquier-cliente-a-otro-usuario",
        "Puede asignar cualquier cliente a otro usuario",
      ],
      [
        "asignar-sus-clientes-a-otro-usuario",
        "Puede asignar sus clientes a otro usuario",
      ],
      ["crear-clientes", "Puede crear clientes"],
      ["eliminar-cualquier-cliente", "Puede eliminar cualquier cliente"],
      ["eliminar-solo-sus-clientes", "Puede eliminar solo sus clientes"],
      ["ver-cualquier-cliente", "Puede ver cualquier cliente"],
      ["ver-solo-sus-clientes", "Puede ver solo sus clientes"],
      ["modificar-cualquier-cliente", "Puede modificar cualquier cliente"],
      ["modificar-solo-sus-clientes", "Puede modificar solo sus clientes"],
    ],
  },
  {
    id: "conversaciones",
    titulo: "Conversaciones",
    descripcion: "Mensajes con los clientes.",
    columna: 1,
    permisos: [
      ["ver-cualquier-conversacion", "Puede ver cualquier conversación"],
      ["ver-solo-sus-conversaciones", "Puede ver solo sus conversaciones"],
      [
        "responder-cualquier-conversacion",
        "Puede responder cualquier conversación",
      ],
      [
        "responder-solo-sus-conversaciones",
        "Puede responder solo sus conversaciones",
      ],
      ["reasignar-una-conversacion", "Puede reasignar una conversación"],
    ],
  },
  {
    id: "asistente-de-ia",
    titulo: "Asistente de IA",
    descripcion:
      "El chat que responde a los clientes y la revisión de publicaciones.",
    columna: 1,
    permisos: [
      [
        "ver-las-conversaciones-del-asistente",
        "Puede ver las conversaciones del asistente",
      ],
      ["calificar-sus-respuestas", "Puede calificar sus respuestas"],
      [
        "cambiar-las-instrucciones-y-reglas",
        "Puede cambiar las instrucciones y reglas",
      ],
      ["cambiar-la-revision-con-ia", "Puede cambiar la revisión con IA"],
    ],
  },
  {
    id: "sitio-web-y-portales",
    titulo: "Sitio web y portales",
    descripcion: "Lo que se ve en la web y a dónde se envían los inmuebles.",
    columna: 1,
    permisos: [
      ["editar-las-paginas-del-sitio", "Puede editar las páginas del sitio"],
      [
        "editar-los-textos-y-sus-traducciones",
        "Puede editar los textos y sus traducciones",
      ],
      [
        "publicar-los-cambios-del-sitio",
        "Puede publicar los cambios del sitio",
      ],
      [
        "conectar-y-configurar-portales",
        "Puede conectar y configurar portales",
      ],
      [
        "relacionar-barrios-con-los-portales",
        "Puede relacionar barrios con los portales",
      ],
    ],
  },
  {
    id: "configuracion",
    titulo: "Configuración",
    descripcion: "Comisiones, plazos, zonas y demás reglas.",
    columna: 1,
    permisos: [
      ["ver-la-configuracion", "Puede ver la configuración"],
      ["cambiar-la-configuracion", "Puede cambiar la configuración"],
    ],
  },
]

/** Permisos «de todos» y «solo lo propio» que no pueden estar marcados a la vez. */
export const PAREJAS: [todos: string, propio: string][] = [
  ["ver-cualquier-inmueble", "ver-solo-sus-inmuebles"],
  ["modificar-cualquier-inmueble", "modificar-solo-sus-inmuebles"],
  ["ver-cualquier-publicacion", "ver-solo-sus-publicaciones"],
  [
    "aprobar-o-devolver-cualquier-publicacion",
    "aprobar-o-devolver-solo-sus-publicaciones",
  ],
  ["modificar-cualquier-publicacion", "modificar-solo-sus-publicaciones"],
  [
    "asignar-cualquier-publicacion-a-otro-usuario",
    "asignar-sus-publicaciones-a-otro-usuario",
  ],
  ["ver-cualquier-solicitud", "ver-solo-sus-solicitudes"],
  ["gestionar-cualquier-solicitud", "gestionar-solo-sus-solicitudes"],
  [
    "asignar-un-nuevo-evento-a-otro-usuario",
    "asignar-sus-eventos-a-otro-usuario",
  ],
  ["eliminar-cualquier-evento", "eliminar-solo-sus-eventos"],
  ["ver-cualquier-evento", "ver-solo-sus-eventos"],
  ["actualizar-cualquier-evento", "actualizar-solo-sus-eventos"],
  ["ver-la-asistencia-de-todo-el-equipo", "ver-solo-su-asistencia"],
  ["ver-cualquier-oferta", "ver-solo-sus-ofertas"],
  ["responder-cualquier-oferta", "responder-solo-sus-ofertas"],
  ["ver-los-informes-de-todo-el-equipo", "ver-solo-sus-informes"],
  [
    "asignar-cualquier-cliente-a-otro-usuario",
    "asignar-sus-clientes-a-otro-usuario",
  ],
  ["eliminar-cualquier-cliente", "eliminar-solo-sus-clientes"],
  ["ver-cualquier-cliente", "ver-solo-sus-clientes"],
  ["modificar-cualquier-cliente", "modificar-solo-sus-clientes"],
  ["ver-cualquier-conversacion", "ver-solo-sus-conversaciones"],
  ["responder-cualquier-conversacion", "responder-solo-sus-conversaciones"],
]

export const PERMISOS_ASESOR: string[] = [
  "ver-cualquier-inmueble",
  "crear-inmuebles-y-proyectos",
  "modificar-solo-sus-inmuebles",
  "cambiar-la-disponibilidad",
  "ver-solo-sus-publicaciones",
  "aprobar-o-devolver-solo-sus-publicaciones",
  "modificar-solo-sus-publicaciones",
  "asignar-sus-publicaciones-a-otro-usuario",
  "ver-solo-sus-solicitudes",
  "gestionar-solo-sus-solicitudes",
  "asignar-sus-eventos-a-otro-usuario",
  "eliminar-solo-sus-eventos",
  "ver-solo-sus-eventos",
  "actualizar-solo-sus-eventos",
  "ver-solo-su-asistencia",
  "ver-solo-sus-ofertas",
  "responder-solo-sus-ofertas",
  "actualizar-la-etapa-del-cierre",
  "subir-documentos-del-cierre",
  "ver-solo-sus-informes",
  "asignar-sus-clientes-a-otro-usuario",
  "crear-clientes",
  "ver-solo-sus-clientes",
  "modificar-solo-sus-clientes",
  "ver-solo-sus-conversaciones",
  "responder-solo-sus-conversaciones",
]
