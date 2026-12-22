/* Las publicaciones avanzan solas: la validación revisa, el propietario firma y
   se publica. El equipo solo atiende las excepciones. */
import type { EstadoPublicacion, Excepcion, Publicacion } from "@/lib/casos"

export const insigniaPublicacion: Record<
  EstadoPublicacion,
  "secondary" | "info" | "brand" | "success" | "destructive"
> = {
  Validación: "secondary",
  Ajustes: "info",
  Contrato: "brand",
  Borrador: "secondary",
  Publicado: "success",
  Rechazado: "destructive",
}

export const conExcepcion = (p: Publicacion) => !!p.excepcion

type Salida = {
  boton: string
  /** Lo que cambia en la publicación. */
  cambio: Partial<Publicacion>
  aviso: string
  /** Lo que ve el propietario es el motivo que se escribe. */
  avisa?: boolean
  /** Saca del sitio la publicación que ya estaba en línea. */
  retiraOtra?: boolean
}

export const EXCEPCIONES: Record<
  Excepcion["tipo"],
  {
    titulo: string
    corto: (p: Publicacion) => string
    explica: string
    pie: string
    salidas: Salida[]
  }
> = {
  documento: {
    titulo: "Documento con 2 rechazos",
    corto: (p) => p.excepcion?.documento ?? "",
    explica:
      "La validación rechazó 2 veces el mismo documento y el propietario pidió ayuda.",
    pie: "Si sirve, el propietario pasa a firmar y se publica solo.",
    salidas: [
      {
        boton: "El documento sirve",
        cambio: { estado: "Contrato", mensaje: undefined },
        aviso: "Caso resuelto: el propietario ya puede firmar.",
      },
      {
        boton: "Pedir otro",
        cambio: { estado: "Ajustes" },
        aviso: "Le pedimos otro documento al propietario.",
        avisa: true,
      },
    ],
  },
  matricula: {
    titulo: "Matrícula repetida",
    corto: () => "Ya está en otra publicación",
    explica:
      "Dos publicaciones tienen la misma matrícula. La nueva queda en espera; la que ya está en línea sigue igual.",
    pie: "La que no siga queda como Rechazado y su dueño recibe el motivo.",
    salidas: [
      {
        boton: "Dejar la que está en línea",
        cambio: { estado: "Rechazado" },
        aviso: "La publicación nueva quedó rechazada.",
        avisa: true,
      },
      {
        boton: "Aceptar la nueva",
        cambio: { estado: "Contrato", mensaje: undefined },
        aviso: "La nueva sigue a firma y la anterior salió del sitio.",
        retiraOtra: true,
      },
    ],
  },
  embargo: {
    titulo: "Embargo en el certificado",
    corto: () => "No se puede publicar",
    explica: "Con un embargo vigente no se publica.",
    pie: "Nadie puede publicar a mano con un embargo: se valida el certificado nuevo.",
    salidas: [
      {
        boton: "Pedir certificado nuevo",
        cambio: { estado: "Ajustes" },
        aviso: "Le pedimos un certificado nuevo al propietario.",
        avisa: true,
      },
      {
        boton: "Mantener el rechazo",
        cambio: { estado: "Rechazado" },
        aviso: "La publicación sigue rechazada.",
        avisa: true,
      },
    ],
  },
  identidad: {
    titulo: "Identidad fallida 3 veces",
    corto: () => "No puede firmar ni ofertar",
    explica:
      "La verificación automática falló 3 veces. Puede navegar y publicar, pero no firmar ni ofertar.",
    pie: "Para confirmar en persona, compara la cédula original y deja el motivo.",
    salidas: [
      {
        boton: "Dar un intento más",
        cambio: { bloqueada: undefined },
        aviso: "El propietario tiene un intento más.",
      },
      {
        boton: "Confirmar en persona",
        cambio: { bloqueada: undefined },
        aviso: "Identidad confirmada: el propietario ya puede firmar.",
      },
      {
        boton: "Mantener bloqueada",
        cambio: { bloqueada: true },
        aviso: "La cuenta sigue bloqueada para firmar.",
        avisa: true,
      },
    ],
  },
}
