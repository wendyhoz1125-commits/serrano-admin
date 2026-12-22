/* Páginas públicas de Serrano: qué secciones tienen y qué se edita en cada una.
   Los textos son los del sitio; sin inglés, el sitio en inglés los muestra en español. */
import { politica, terminos, type Documento } from "@/lib/sitio-legal"

export type Campo = {
  clave: string
  label: string
  tipo: "linea" | "parrafo" | "enlace" | "foto" | "alt"
  /** Lo que trae el sitio: texto, destino del botón o ruta de la foto. */
  valor: string
  en: string
  /** Medida mínima de la foto. */
  minimo?: [ancho: number, alto: number]
}
export type Seccion = { id: string; nombre: string; campos: Campo[] }
export type Pagina = {
  id: string
  nombre: string
  /** Como se llama en el filtro de Textos. */
  corto: string
  direccion: string
  edita: string
  /** Sus secciones se pueden ordenar y ocultar. */
  ordenable?: boolean
  /** El texto legal solo se cambia desde su página. */
  legal?: boolean
  secciones: Seccion[]
}

export const DESTINOS: [string, string][] = [
  ["/acceso", "Crear cuenta"],
  ["/acceso?modo=login", "Iniciar sesión"],
  ["/ventas", "Inmuebles"],
  ["/proyectos", "Proyectos"],
  ["/financiacion", "Financiación"],
  ["/proteccion", "Protección"],
  ["/ayuda", "Centro de ayuda"],
]

type Corto = Omit<Campo, "clave"> & { sufijo: string }

const l = (sufijo: string, label: string, valor: string, en = ""): Corto => ({
  sufijo,
  label,
  tipo: "linea",
  valor,
  en,
})
const p = (sufijo: string, label: string, valor: string, en = ""): Corto => ({
  ...l(sufijo, label, valor, en),
  tipo: "parrafo",
})
/** Etiqueta, título y texto con los que empieza casi toda sección. */
const cabeza = (
  etiqueta: [string, string?],
  titulo: [string, string?],
  texto?: [string, string?]
): Corto[] => [
  l("etiqueta", "Etiqueta", ...etiqueta),
  l("titulo", "Título", ...titulo),
  ...(texto ? [p("texto", "Texto", ...texto)] : []),
]
/** Un botón con su destino al lado. */
const boton = (
  sufijo: string,
  label: string,
  es: string,
  en: string,
  destino: string
): Corto[] => [
  l(sufijo, label, es, en),
  {
    ...l(`${sufijo}.enlace`, `Enlace del ${label.toLowerCase()}`, destino),
    tipo: "enlace",
  },
]
const foto = (
  label: string,
  archivo: string,
  alt: string,
  minimo: [number, number]
): Corto[] => [
  { ...l("foto", label, `/fotos/${archivo}`), tipo: "foto", minimo },
  { ...l("alt", "Texto alternativo de la foto (opcional)", alt), tipo: "alt" },
]
/** Grupos de título y texto numerados: pasos, opciones o temas. */
const pares = (
  sufijo: string,
  nombre: string,
  lista: [t: string, d: string, tEn?: string, dEn?: string][]
): Corto[] =>
  lista.flatMap(([t, d, tEn, dEn], n) => [
    l(`${sufijo}${n + 1}.titulo`, `${nombre} ${n + 1}`, t, tEn),
    p(
      `${sufijo}${n + 1}.texto`,
      `Texto de ${nombre.toLowerCase()} ${n + 1}`,
      d,
      dEn
    ),
  ])
const preguntas = (
  lista: [q: string, a: string, qEn?: string, aEn?: string][]
): Corto[] =>
  lista.flatMap(([q, a, qEn, aEn], n) => [
    l(`pregunta${n + 1}`, `Pregunta ${n + 1}`, q, qEn),
    p(`respuesta${n + 1}`, `Respuesta ${n + 1}`, a, aEn),
  ])
const lineas = (sufijo: string, nombre: string, lista: [string, string?][]) =>
  lista.map(([es, en], n) =>
    l(`${sufijo}${n + 1}`, `${nombre} ${n + 1}`, es, en)
  )

const seccion =
  (prefijo: string) =>
  (id: string, nombre: string, ...campos: Corto[]): Seccion => ({
    id,
    nombre,
    campos: campos.map(({ sufijo, ...c }) => ({
      ...c,
      clave: `${prefijo}.${id}.${sufijo}`,
    })),
  })

const FONDO: [number, number] = [1920, 800]
const APOYO: [number, number] = [1000, 700]

const h = seccion("home")
const v = seccion("ventas")
const o = seccion("proyectos")
const f = seccion("financiacion")
const s = seccion("proteccion")
const a = seccion("ayuda")
const c = seccion("cuenta")

const legal = (d: Documento, nombre: string): Pagina => {
  const x = seccion(d.slug)
  return {
    id: d.slug,
    nombre,
    corto: nombre,
    direccion: `/${d.slug}`,
    edita: "Texto legal",
    legal: true,
    secciones: [
      x(
        "encabezado",
        "Encabezado",
        l("titulo", "Título", d.titulo),
        p("texto", "Presentación", d.intro),
        l("vigencia", "Vigencia", d.actualizado)
      ),
      ...d.secciones.map((sec) =>
        x(
          sec.id,
          sec.titulo,
          l("titulo", "Título", sec.titulo),
          p("texto", "Texto", sec.parrafos.join("\n\n"))
        )
      ),
    ],
  }
}

export const PAGINAS: Pagina[] = [
  {
    id: "inicio",
    nombre: "Inicio",
    corto: "Inicio",
    direccion: "/",
    edita: "Portada, cómo funciona, créditos, seguros y destacados",
    ordenable: true,
    secciones: [
      h(
        "portada",
        "Portada",
        ...cabeza(
          ["Tú decides cada paso", "You decide every step"],
          [
            "Tu próximo inmueble, a tu ritmo y bajo tu control.",
            "Your next home, at your pace and under your control.",
          ],
          [
            "Ve inmuebles, agenda visitas, negocia o publica el tuyo, todo desde tu cuenta, sin presiones.",
            "Browse properties, book visits, negotiate or list your own, all from your account, with no pressure.",
          ]
        ),
        ...boton(
          "boton",
          "Botón principal",
          "Empezar ahora",
          "Get started",
          "/acceso"
        ),
        ...boton(
          "boton2",
          "Botón secundario",
          "Ya tengo cuenta",
          "I already have an account",
          "/acceso?modo=login"
        ),
        ...foto("Foto de fondo", "hero-torres.jpg", "", FONDO)
      ),
      h(
        "buscador",
        "Buscador",
        l("tipo", "Nombre del campo Tipo", "Tipo de inmueble", "Property type"),
        l("zona", "Nombre del campo Zona", "Zona o ciudad", "Area or city"),
        l(
          "ejemplo",
          "Ejemplo en Zona",
          "¿Dónde quieres vivir?",
          "Where do you want to live?"
        ),
        l(
          "proyectos",
          "Botón al buscar proyectos",
          "Buscar proyectos",
          "Search projects"
        ),
        l(
          "ventas",
          "Botón al buscar usados",
          "Buscar inmuebles",
          "Search properties"
        )
      ),
      h(
        "porque",
        "Por qué Serrano",
        ...cabeza(
          ["Por qué Serrano", "Why Serrano"],
          [
            "No decidimos por ti: tú haces todo el proceso, a tu ritmo.",
            "We don't decide for you: you run the whole process, at your pace.",
          ],
          [
            "Con tu cuenta ves los inmuebles, agendas visitas, negocias y publicas el tuyo. Sin formularios sueltos y sin esperar una llamada.",
            "With your account you see properties, book visits, negotiate and list your own. No loose forms and no waiting for a call.",
          ]
        ),
        ...(
          [
            ["1.200+", "Inmuebles publicados", "Listed properties"],
            ["3.500+", "Visitas agendadas", "Booked visits"],
            ["85+", "Proyectos de constructoras", "Developer projects"],
            ["15", "Años de experiencia", "Years of experience"],
          ] as const
        ).flatMap(([cifra, es, en], n) => [
          l(`cifra${n + 1}`, `Cifra ${n + 1}`, cifra, cifra.replace(".", ",")),
          l(`cifra${n + 1}.texto`, `Qué cuenta la cifra ${n + 1}`, es, en),
        ]),
        ...foto(
          "Foto",
          "equipo-serrano.webp",
          "Equipo de asesores de Serrano Inmobiliaria",
          APOYO
        )
      ),
      h(
        "como",
        "Cómo funciona",
        ...cabeza(
          ["Cómo funciona", "How it works"],
          [
            "Tres pasos, todo desde tu cuenta",
            "Three steps, all from your account",
          ]
        ),
        ...boton(
          "boton",
          "Botón",
          "Inicia sesión o regístrate",
          "Sign in or sign up",
          "/acceso"
        ),
        ...pares("paso", "Paso", [
          [
            "Regístrate",
            "Crea tu cuenta una sola vez. Sirve para comprar y para vender.",
            "Sign up",
            "Create your account once. It works for buying and selling.",
          ],
          [
            "Elige",
            "Comprar, vender o ambas. Tú decides qué hacer y cuándo.",
            "Choose",
            "Buy, sell or both. You decide what to do and when.",
          ],
          [
            "Hazlo desde tu cuenta",
            "Visitas, ofertas, fotos y publicación, todo en un solo lugar.",
            "Do it from your account",
            "Visits, offers, photos and listing, all in one place.",
          ],
        ])
      ),
      h(
        "proyectos",
        "Proyectos de constructoras",
        ...cabeza(
          ["Proyectos de constructoras", "Developer projects"],
          [
            "Inmuebles nuevos, directamente desde el proyecto",
            "New homes, straight from the project",
          ],
          [
            "Conoce los planos, precios y fechas de entrega, agenda tu visita y negocia desde tu cuenta.",
            "See floor plans, prices and delivery dates, book your visit and negotiate from your account.",
          ]
        ),
        ...boton(
          "boton",
          "Botón",
          "Ver todos los proyectos",
          "See all projects",
          "/proyectos"
        )
      ),
      h(
        "creditos",
        "Créditos",
        ...cabeza(
          ["Créditos", "Loans"],
          [
            "Tu crédito, 100 % desde tu cuenta",
            "Your loan, 100% from your account",
          ],
          [
            "Simula tu cuota, sube tus documentos y sigue el estado de tu solicitud en un solo lugar, sin filas y a tu ritmo.",
            "Estimate your payment, upload your documents and follow your application in one place, with no lines and at your pace.",
          ]
        ),
        ...boton(
          "boton",
          "Botón principal",
          "Simular mi crédito",
          "Estimate my loan",
          "/acceso?modo=login"
        ),
        ...boton(
          "boton2",
          "Botón secundario",
          "Conocer los créditos",
          "Learn about loans",
          "/financiacion"
        ),
        ...pares("paso", "Paso", [
          [
            "Simula",
            "Calcula tu cuota con el valor del inmueble y el plazo que prefieras.",
            "Estimate",
            "Work out your payment with the property value and the term you prefer.",
          ],
          [
            "Sube tus documentos",
            "Adjúntalos desde tu cuenta, sin desplazarte.",
            "Upload your documents",
            "Attach them from your account, without going anywhere.",
          ],
          [
            "Sigue tu solicitud",
            "Consulta el estado en línea cuando quieras.",
            "Follow your application",
            "Check its status online whenever you want.",
          ],
        ])
      ),
      h(
        "seguros",
        "Seguros",
        ...cabeza(
          ["Seguros", "Insurance"],
          [
            "Protege tu inmueble desde el primer día",
            "Protect your property from day one",
          ],
          [
            "Elige el seguro para tu inmueble, contrátalo desde tu cuenta y descarga tu póliza cuando la necesites.",
            "Choose the insurance for your property, buy it from your account and download your policy when you need it.",
          ]
        ),
        ...lineas("punto", "Punto", [
          ["Compara y elige tu cobertura", "Compare and choose your coverage"],
          ["Contrata en línea, sin papeleo", "Buy online, with no paperwork"],
          [
            "Descarga tu póliza y revisa tus pagos",
            "Download your policy and check your payments",
          ],
        ]),
        ...boton(
          "boton",
          "Botón principal",
          "Cotizar mi seguro",
          "Get a quote",
          "/acceso?modo=login"
        ),
        ...boton(
          "boton2",
          "Botón secundario",
          "Ver coberturas",
          "See coverage",
          "/proteccion"
        ),
        ...foto(
          "Foto",
          "familia-seguros.jpg",
          "Familia sonriendo bajo un techo de cartón entre cajas de mudanza",
          APOYO
        )
      ),
      h(
        "disponibles",
        "Inmuebles disponibles",
        ...cabeza(
          ["Inmuebles disponibles", "Available properties"],
          ["Mira lo que hay para ti", "See what's there for you"],
          [
            "Puedes explorar sin cuenta. Para agendar una visita o negociar, inicia sesión.",
            "You can browse without an account. To book a visit or negotiate, sign in.",
          ]
        ),
        ...boton(
          "boton",
          "Botón",
          "Ver todos los inmuebles",
          "See all properties",
          "/ventas"
        )
      ),
      h(
        "preguntas",
        "Preguntas frecuentes",
        ...cabeza(
          ["Ayuda", "Help"],
          ["Preguntas frecuentes", "Frequently asked questions"]
        ),
        ...preguntas([
          [
            "¿Necesito una cuenta para ver los inmuebles?",
            "No. Puedes explorar inmuebles y proyectos sin cuenta. Para agendar una visita, negociar o guardar favoritos, inicia sesión.",
            "Do I need an account to see the properties?",
            "No. You can browse properties and projects without an account. To book a visit, negotiate or save favorites, sign in.",
          ],
          [
            "¿Cómo agendo una visita?",
            "Inicia sesión, abre la ficha del inmueble o del proyecto y elige la opción para agendar tu visita.",
            "How do I book a visit?",
            "Sign in, open the property or project page and choose the option to book your visit.",
          ],
          [
            "¿Puedo publicar mi propio inmueble?",
            "Sí. Desde tu cuenta cargas los datos y las fotos y lo publicas. La misma cuenta sirve para comprar y para vender.",
            "Can I list my own property?",
            "Yes. From your account you add the details and photos and list it. The same account works for buying and selling.",
          ],
          [
            "¿Qué diferencia hay entre Usados y Proyectos?",
            "En Usados encuentras inmuebles disponibles para comprar. En Proyectos ves obras de constructoras, con sus planos, precios y fechas de entrega.",
            "What is the difference between Pre-owned and Projects?",
            "In Pre-owned you find properties available to buy. In Projects you see developers' buildings, with floor plans, prices and delivery dates.",
          ],
          [
            "¿Cómo contrato un seguro para mi inmueble?",
            "Compara las coberturas, contrata en línea desde tu cuenta y descarga allí tu póliza cuando la necesites.",
            "How do I insure my property?",
            "Compare the coverage, buy online from your account and download your policy there when you need it.",
          ],
        ])
      ),
    ],
  },
  {
    id: "ventas",
    nombre: "Inmuebles",
    corto: "Inmuebles",
    direccion: "/ventas",
    edita: "Títulos y textos de la lista y filtros",
    secciones: [
      v(
        "lista",
        "Lista",
        l("titulo", "Título", "Inmuebles en venta", "Properties for sale"),
        l("ordenar", "Ordenar", "Ordenar", "Sort"),
        l(
          "vacia",
          "Sin resultados",
          "No encontramos inmuebles con esos filtros."
        ),
        l("limpiar", "Botón sin resultados", "Limpiar filtros", "Clear filters")
      ),
      v(
        "filtros",
        "Filtros",
        l("zona", "Ubicación", "Ubicación", "Location"),
        l(
          "ejemplo",
          "Ejemplo en Ubicación",
          "Ej. Floridablanca",
          "E.g. Floridablanca"
        ),
        l("tipo", "Tipo", "Tipo de inmueble", "Property type"),
        l("precio", "Precio", "Precio", "Price"),
        l("habitaciones", "Habitaciones", "Habitaciones", "Bedrooms"),
        l("banos", "Baños", "Baños", "Bathrooms"),
        l("area", "Área", "Área", "Area"),
        l("caracteristicas", "Características", "Características", "Features")
      ),
      v(
        "cuenta",
        "Franja de cuenta",
        l(
          "titulo",
          "Título",
          "Agenda visitas y negocia desde tu cuenta",
          "Book visits and negotiate from your account"
        ),
        p(
          "texto",
          "Texto",
          "Crea tu cuenta una sola vez y úsala para comprar y para vender.",
          "Create your account once and use it to buy and to sell."
        )
      ),
    ],
  },
  {
    id: "proyectos",
    nombre: "Proyectos de constructoras",
    corto: "Proyectos",
    direccion: "/proyectos",
    edita: "Títulos y textos de la lista",
    secciones: [
      o(
        "lista",
        "Lista",
        l("titulo", "Título", "Proyectos", "Projects"),
        l(
          "ayuda",
          "Aviso bajo el título",
          "Para agendar una visita o negociar, inicia sesión.",
          "To book a visit or negotiate, sign in."
        ),
        l(
          "vacia",
          "Sin resultados",
          "No encontramos proyectos con esos filtros."
        ),
        l("limpiar", "Botón sin resultados", "Limpiar filtros", "Clear filters")
      ),
      o(
        "etapas",
        "Etapas",
        l("todas", "Todas", "Todas", "All"),
        l("planos", "Sobre planos", "Sobre planos", "Off-plan"),
        l(
          "construccion",
          "En construcción",
          "En construcción",
          "Under construction"
        ),
        l("inmediata", "Entrega inmediata", "Entrega inmediata")
      ),
    ],
  },
  {
    id: "financiacion",
    nombre: "Financiación",
    corto: "Financiación",
    direccion: "/financiacion",
    edita: "Qué es el crédito, pasos y preguntas",
    secciones: [
      f(
        "portada",
        "Portada",
        ...cabeza(
          ["Solicitud 100 % en línea", "100% online application"],
          [
            "Tu crédito, 100 % desde tu cuenta.",
            "Your loan, 100% from your account.",
          ],
          [
            "Solicita y sube tus documentos en un solo lugar. Solo necesitas crear tu cuenta.",
            "Apply and upload your documents in one place. You only need to create your account.",
          ]
        ),
        ...boton(
          "boton",
          "Botón principal",
          "Crear cuenta y solicitar",
          "Create account and apply",
          "/acceso"
        ),
        ...boton(
          "boton2",
          "Botón secundario",
          "Ya tengo cuenta",
          "I already have an account",
          "/acceso?modo=login"
        ),
        ...foto("Foto de fondo", "financiacion.jpg", "", FONDO)
      ),
      f(
        "opciones",
        "Opciones de crédito",
        ...cabeza(
          ["Opciones de crédito", "Loan options"],
          [
            "Hay un camino para cada comprador",
            "There is a way for every buyer",
          ],
          [
            "Te explicamos cada opción en palabras sencillas para que elijas con tranquilidad.",
            "We explain each option in plain words so you can choose with peace of mind.",
          ]
        ),
        ...pares("opcion", "Opción", [
          [
            "Crédito hipotecario",
            "Para comprar vivienda nueva o usada. El mismo inmueble queda como garantía del crédito.",
            "Mortgage",
            "To buy a new or pre-owned home. The property itself secures the loan.",
          ],
          [
            "Leasing habitacional",
            "Pagas un canon mensual y, al terminar el contrato, puedes quedarte con el inmueble.",
            "Housing lease",
            "You pay a monthly fee and, when the contract ends, you can keep the property.",
          ],
          [
            "Crédito de libre inversión",
            "Para usar el dinero en lo que necesites, como remodelar tu inmueble o cubrir otros gastos, sin justificar el destino.",
            "Personal loan",
            "To use the money for whatever you need, such as remodeling or other expenses, with no need to justify it.",
          ],
        ])
      ),
      f(
        "pasos",
        "Pasos",
        ...cabeza(
          ["Cómo te ayudamos", "How we help you"],
          [
            "Tu crédito, también por tu cuenta",
            "Your loan, also from your account",
          ]
        ),
        ...pares("paso", "Paso", [
          [
            "Simula tu crédito",
            "Mira cuánto pagarías y pasa a la solicitud con esos mismos datos.",
            "Estimate your loan",
            "See how much you would pay and move on to the application with the same details.",
          ],
          [
            "Solicita con tus documentos",
            "Los subes al solicitar y se revisan solos. Si falta algo, queda guardada.",
            "Apply with your documents",
            "You upload them when applying and they are checked automatically. If something is missing, your application is saved.",
          ],
          [
            "Elige entre varias entidades",
            "Tu asesor te trae las opciones y tú eliges desde tu cuenta.",
            "Choose among several lenders",
            "Your agent brings you the options and you choose from your account.",
          ],
        ])
      ),
      f(
        "documentos",
        "Documentos",
        ...cabeza(
          ["Ten a la mano", "Have at hand"],
          [
            "Documentos que subes al solicitar",
            "Documents you upload when applying",
          ],
          [
            "El certificado cambia si eres pensionado o independiente. La lista exacta te aparece en la solicitud.",
            "The certificate changes if you are retired or self-employed. The exact list appears in the application.",
          ]
        ),
        ...lineas("documento", "Documento", [
          ["Cédula de ciudadanía", "National ID card"],
          [
            "Certificado laboral o de ingresos",
            "Employment or income certificate",
          ],
          ["Extractos bancarios recientes", "Recent bank statements"],
          [
            "Declaración de renta, si la presentas",
            "Income tax return, if you file one",
          ],
        ]),
        ...foto("Foto", "muestra-2.jpg", "Casa de líneas modernas", APOYO)
      ),
      f(
        "preguntas",
        "Preguntas frecuentes",
        ...cabeza(
          ["Preguntas frecuentes", "Frequently asked questions"],
          ["Resolvemos tus dudas", "We answer your questions"]
        ),
        ...preguntas([
          [
            "¿Cuánto me prestan para comprar?",
            "Depende de tus ingresos, tus deudas y el valor del inmueble. La entidad financiera define el monto final.",
            "How much can I borrow?",
            "It depends on your income, your debts and the property value. The lender sets the final amount.",
          ],
          [
            "¿Necesito cuota inicial?",
            "Normalmente sí: se aporta un porcentaje del valor del inmueble. Tu cuenta te muestra el que aplica a tu caso.",
            "Do I need a down payment?",
            "Usually yes: you pay a percentage of the property value. Your account shows the one that applies to you.",
          ],
          [
            "¿Cuánto tarda la aprobación?",
            "Cada entidad tiene sus tiempos. Con tus documentos completos desde el inicio, el proceso es más ágil.",
            "How long does approval take?",
            "Each lender has its own times. With all your documents from the start, the process is faster.",
          ],
          [
            "¿Puedo pedir el crédito si compro un inmueble usado?",
            "Sí. Hay opciones para inmuebles nuevos, usados y de proyectos de constructoras.",
            "Can I apply if I buy a pre-owned property?",
            "Yes. There are options for new and pre-owned properties and for developer projects.",
          ],
        ])
      ),
      f(
        "cierre",
        "Franja final",
        l(
          "titulo",
          "Título",
          "Empieza tu solicitud hoy, desde tu cuenta.",
          "Start your application today, from your account."
        ),
        p(
          "texto",
          "Texto",
          "Sube tus documentos y sigue el estado de tu crédito, todo por tu cuenta.",
          "Upload your documents and follow your loan, all from your account."
        ),
        l(
          "nota",
          "Aclaración",
          "Las tasas, montos y condiciones los define cada entidad financiera."
        )
      ),
    ],
  },
  {
    id: "proteccion",
    nombre: "Protección (seguros)",
    corto: "Protección",
    direccion: "/proteccion",
    edita: "Coberturas, pasos y preguntas",
    secciones: [
      s(
        "portada",
        "Portada",
        ...cabeza(
          ["Seguros para tu inmueble", "Insurance for your property"],
          [
            "Protege tu hogar, 100 % desde tu cuenta.",
            "Protect your home, 100% from your account.",
          ],
          [
            "Elige, contrata y descarga tu póliza en un solo lugar. Solo necesitas crear tu cuenta.",
            "Choose, buy and download your policy in one place. You only need to create your account.",
          ]
        ),
        ...boton(
          "boton",
          "Botón principal",
          "Crear mi cuenta",
          "Create my account",
          "/acceso"
        ),
        ...boton(
          "boton2",
          "Botón secundario",
          "Ya tengo cuenta",
          "I already have an account",
          "/acceso?modo=login"
        ),
        ...foto("Foto de fondo", "proteccion.jpg", "", FONDO)
      ),
      s(
        "opciones",
        "Coberturas",
        ...cabeza(
          ["Opciones de seguro", "Insurance options"],
          [
            "Elige la protección que necesitas",
            "Choose the protection you need",
          ],
          [
            "Te explicamos cada seguro en palabras sencillas para que elijas con tranquilidad.",
            "We explain each insurance in plain words so you can choose with peace of mind.",
          ]
        ),
        ...pares("opcion", "Opción", [
          [
            "Seguro de hogar",
            "Cuida tu casa o apartamento y lo que hay dentro frente a imprevistos.",
            "Home insurance",
            "Looks after your house or apartment and what is inside against the unexpected.",
          ],
          [
            "Seguro de vida deudor",
            "Si tienes un crédito de vivienda, protege a tu familia de la deuda ante lo inesperado.",
            "Mortgage life insurance",
            "If you have a home loan, it protects your family from the debt if the unexpected happens.",
          ],
          [
            "Incendio y terremoto",
            "Protege la construcción de tu inmueble. Suele pedirse al financiar con un crédito.",
            "Fire and earthquake",
            "Protects your property's structure. It is usually required when financing with a loan.",
          ],
        ])
      ),
      s(
        "pasos",
        "Pasos",
        ...cabeza(
          ["Cómo funciona", "How it works"],
          [
            "Tu seguro, también por tu cuenta",
            "Your insurance, also from your account",
          ]
        ),
        ...pares("paso", "Paso", [
          [
            "Elige tu seguro",
            "Mira las coberturas de cada seguro, sin salir de tu cuenta.",
            "Choose your insurance",
            "See what each insurance covers, without leaving your account.",
          ],
          [
            "Contrata en línea",
            "Confirma tus datos y paga cuando tú quieras.",
            "Buy online",
            "Confirm your details and pay when you want.",
          ],
          [
            "Descarga tu póliza",
            "Tu póliza y tus pagos quedan guardados en tu cuenta.",
            "Download your policy",
            "Your policy and payments are kept in your account.",
          ],
        ])
      ),
      s(
        "cubre",
        "Qué suele cubrir",
        ...cabeza(
          ["Qué suele cubrir", "What it usually covers"],
          [
            "Tranquilidad para ti y para tu inmueble",
            "Peace of mind for you and your property",
          ],
          [
            "Las coberturas pueden variar según la aseguradora. El detalle exacto lo ves en tu cuenta antes de contratar.",
            "Coverage may vary by insurer. You see the exact detail in your account before buying.",
          ]
        ),
        ...lineas("cobertura", "Cobertura", [
          ["Incendio, explosión y terremoto", "Fire, explosion and earthquake"],
          ["Inundación y daños por agua", "Flood and water damage"],
          ["Robo y hurto", "Burglary and theft"],
          ["Responsabilidad civil frente a terceros", "Third-party liability"],
        ]),
        ...foto(
          "Foto",
          "familia-seguros.jpg",
          "Familia sonriendo bajo un techo de cartón entre cajas de mudanza",
          APOYO
        )
      ),
      s(
        "preguntas",
        "Preguntas frecuentes",
        ...cabeza(
          ["Preguntas frecuentes"],
          ["Resolvemos tus dudas", "We answer your questions"]
        ),
        ...preguntas([
          [
            "¿Cuándo empieza a cubrirme el seguro?",
            "Al contratar y pagar, la aseguradora te confirma la fecha de inicio de la póliza en tu cuenta.",
            "When does my coverage start?",
            "When you buy and pay, the insurer confirms the policy's start date in your account.",
          ],
          [
            "¿Necesito seguro si compro con un crédito?",
            "Normalmente la entidad financiera pide seguros asociados al crédito. Tu cuenta te muestra cuáles aplican a tu caso.",
            "Do I need insurance if I buy with a loan?",
            "Lenders usually require insurance tied to the loan. Your account shows which ones apply to you.",
          ],
          [
            "¿Puedo asegurar un inmueble usado?",
            "Sí. Hay seguros para inmuebles nuevos, usados y de proyectos de constructoras.",
            "Can I insure a pre-owned property?",
            "Yes. There is insurance for new and pre-owned properties and for developer projects.",
          ],
          [
            "¿Dónde veo mi póliza?",
            "En tu cuenta: puedes descargarla y revisar tus pagos cuando quieras.",
            "Where do I see my policy?",
            "In your account: you can download it and check your payments whenever you want.",
          ],
        ])
      ),
      s(
        "cierre",
        "Franja final",
        l(
          "titulo",
          "Título",
          "Contrata tu seguro hoy, desde tu cuenta.",
          "Buy your insurance today, from your account."
        ),
        p(
          "texto",
          "Texto",
          "Elige tu seguro, contrata en línea y descarga tu póliza cuando quieras.",
          "Choose your insurance, buy online and download your policy whenever you want."
        ),
        l(
          "nota",
          "Aclaración",
          "Los precios y coberturas los define cada aseguradora."
        )
      ),
    ],
  },
  {
    id: "ayuda",
    nombre: "Centro de ayuda",
    corto: "Centro de ayuda",
    direccion: "/ayuda",
    edita: "Categorías y preguntas frecuentes",
    secciones: [
      a(
        "portada",
        "Encabezado",
        ...cabeza(
          ["Centro de ayuda", "Help center"],
          ["¿En qué podemos ayudarte?", "How can we help you?"],
          [
            "Encuentra respuestas rápidas sobre tu cuenta, tus compras, tus ventas, créditos y seguros.",
            "Find quick answers about your account, your purchases, your sales, loans and insurance.",
          ]
        ),
        l(
          "ejemplo",
          "Ejemplo en el buscador",
          "Busca tu duda",
          "Search your question"
        ),
        l(
          "vacia",
          "Sin resultados",
          "No encontramos respuestas. Prueba con otras palabras o escríbenos."
        )
      ),
      a(
        "temas",
        "Categorías",
        ...cabeza(
          ["Temas de ayuda", "Help topics"],
          ["Elige el tema que necesitas", "Choose the topic you need"],
          [
            "Todo se resuelve desde tu cuenta, a tu ritmo.",
            "Everything is solved from your account, at your pace.",
          ]
        ),
        ...pares("tema", "Categoría", [
          [
            "Mi cuenta",
            "Crea tu cuenta, inicia sesión y elige si quieres comprar, vender o ambas.",
            "My account",
            "Create your account, sign in and choose whether to buy, sell or both.",
          ],
          [
            "Comprar un inmueble",
            "Busca, agenda visitas y haz tu oferta.",
            "Buy a property",
            "Search, book visits and make your offer.",
          ],
          [
            "Vender mi inmueble",
            "Registra tus datos, sube las fotos.",
            "Sell my property",
            "Enter your details, upload the photos.",
          ],
          [
            "Proyectos de constructoras",
            "Conoce los inmuebles nuevos, sus planos, precios y fechas de entrega.",
            "Developer projects",
            "Discover new homes, their floor plans, prices and delivery dates.",
          ],
          [
            "Créditos",
            "Solicita tu crédito, sube tus documentos y sigue el estado en línea.",
            "Loans",
            "Apply for your loan, upload your documents and follow it online.",
          ],
          [
            "Seguros",
            "Elige y contrata el seguro de tu inmueble, y descarga tu póliza.",
            "Insurance",
            "Choose and buy your property's insurance, and download your policy.",
          ],
        ])
      ),
      a(
        "preguntas",
        "Preguntas frecuentes",
        ...cabeza(
          ["Preguntas frecuentes", "Frequently asked questions"],
          ["Lo que más nos preguntan", "What people ask us most"]
        ),
        ...preguntas([
          [
            "¿Necesito una cuenta para usar la plataforma?",
            "Puedes explorar los inmuebles sin cuenta. Para agendar visitas, negociar, solicitar un crédito o contratar un seguro, necesitas crear tu cuenta o iniciar sesión.",
            "Do I need an account to use the platform?",
            "You can browse properties without an account. To book visits, negotiate, apply for a loan or buy insurance, you need to create your account or sign in.",
          ],
          [
            "¿Puedo comprar y vender con la misma cuenta?",
            "Sí. Creas tu cuenta una sola vez y desde ella eliges si quieres comprar, vender o ambas.",
            "Can I buy and sell with the same account?",
            "Yes. You create your account once and choose whether to buy, sell or both.",
          ],
          [
            "¿Cómo agendo una visita a un inmueble?",
            "Inicia sesión, entra al inmueble que te interesa y elige el día y la hora que prefieras.",
            "How do I book a visit to a property?",
            "Sign in, open the property you like and choose the day and time you prefer.",
          ],
          [
            "¿Cómo publico mi inmueble?",
            "Desde tu cuenta registras los datos de tu inmueble y subes tus fotos.",
            "How do I list my property?",
            "From your account you enter your property's details and upload your photos.",
          ],
          [
            "¿Cómo solicito un crédito?",
            "En la sección Créditos, desde tu cuenta, solicitas tu crédito y subes tus documentos. Ves el estado de tu solicitud en línea.",
            "How do I apply for a loan?",
            "In the Loans section of your account, you apply and upload your documents. You see your application's status online.",
          ],
          [
            "¿Dónde veo mi póliza de seguro?",
            "En tu cuenta, en la sección Seguros. Puedes descargarla y revisar tus pagos cuando quieras.",
            "Where do I see my insurance policy?",
            "In your account, in the Insurance section. You can download it and check your payments whenever you want.",
          ],
        ])
      ),
      a(
        "contacto",
        "Contacto",
        ...cabeza(
          ["¿No encuentras lo que buscas?", "Can't find what you need?"],
          ["Escríbenos o llámanos", "Write to us or call us"]
        ),
        ...pares("canal", "Canal", [
          [
            "Llámanos",
            "Habla con nuestro equipo por teléfono.",
            "Call us",
            "Talk to our team by phone.",
          ],
          [
            "Escríbenos",
            "Cuéntanos tu duda por correo.",
            "Write to us",
            "Tell us your question by email.",
          ],
          ["Visítanos", "Nuestra oficina está en Bucaramanga."],
        ])
      ),
    ],
  },
  legal(politica, "Política de datos"),
  legal(terminos, "Términos de uso"),
]

/** Lo que ve quien ya entró: no es una página pública, solo tiene textos. */
export const CUENTA: Pick<Pagina, "corto" | "secciones"> = {
  corto: "Cuenta y plataforma",
  secciones: [
    c(
      "menu",
      "Menú",
      l("inicio", "Inicio", "Inicio", "Home"),
      l("comprar", "Comprar", "Comprar", "Buy"),
      l("proyectos", "Proyectos", "Proyectos", "Projects"),
      l("usados", "Usados", "Usados", "Pre-owned"),
      l("ofertas", "Mis ofertas", "Mis ofertas", "My offers"),
      l("vender", "Vender", "Vender", "Sell"),
      l("agenda", "Agenda", "Agenda", "Calendar"),
      l("creditos", "Créditos", "Créditos", "Loans"),
      l("seguros", "Seguros", "Seguros", "Insurance"),
      l("notificaciones", "Notificaciones", "Notificaciones", "Notifications"),
      l("perfil", "Mi perfil", "Mi perfil", "My profile"),
      l("ayuda", "Ayuda", "Ayuda", "Help")
    ),
    c(
      "visitas",
      "Visitas",
      l("estado", "Estado", "Estado de tu solicitud", "Status of your request"),
      l("confirmada", "Confirmada", "Confirmada", "Confirmed"),
      l("rechazada", "No aceptada", "No aceptada"),
      l("calendario", "Calendario", "Agregar al calendario", "Add to calendar"),
      l("llegar", "Cómo llegar", "Cómo llegar", "Directions"),
      l("reprogramar", "Otra hora", "Pedir otra hora"),
      l("otros", "Otros inmuebles", "Ver otros inmuebles")
    ),
    c(
      "avisos",
      "Notificaciones",
      l("vacia", "Sin avisos", "No tienes notificaciones sin leer")
    ),
  ],
}

/** Un texto con el lugar donde aparece. */
export type Texto = Campo & { pagina: string; donde: string }

export const esTexto = (x: Campo) => x.tipo === "linea" || x.tipo === "parrafo"

/** Lo que se busca y se traduce en la pestaña Textos. */
export const TEXTOS: Texto[] = [
  ...PAGINAS.filter((x) => !x.legal),
  CUENTA,
].flatMap(({ corto, secciones }) =>
  secciones.flatMap((sec) =>
    sec.campos.filter(esTexto).map((x) => ({
      ...x,
      pagina: corto,
      donde: `${corto} · ${sec.nombre}`,
    }))
  )
)
