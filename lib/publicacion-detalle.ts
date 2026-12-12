/* Lo que envía el propietario desde el portal. Sin servidor, se completa con
   datos de ejemplo a partir de lo que trae cada publicación. */
import { documentosDe, type Publicacion } from "@/lib/casos"
import type { Ciudad, Inmueble } from "@/lib/inmuebles"

const BARRIOS: Record<string, string> = {
  Bucaramanga: "Cabecera",
  Floridablanca: "Cañaveral",
  Girón: "Centro histórico",
  Piedecuesta: "La Castellana",
}

export function detalleDe(p: Publicacion): Inmueble {
  const n = Number(p.id.slice(3)) || 1
  const lote = p.tipo === "Lote"
  const apto = p.tipo === "Apartamento"
  const vivienda = apto || p.tipo === "Casa" || p.tipo === "Finca"
  const area = lote ? 150 + n * 20 : apto ? 50 + n * 9 : 110 + n * 14
  const barrio = BARRIOS[p.ciudad] ?? "Centro"
  const nombre = p.cliente.toLowerCase().normalize("NFD")

  return {
    id: p.id,
    titulo: p.titulo,
    tipo: p.tipo,
    ciudad: p.ciudad as Ciudad,
    zona: barrio,
    direccion: `Calle ${30 + n} #${10 + n}-${20 + n}`,
    conjunto: apto ? "Conjunto Mirador del Parque" : undefined,
    numero: apto ? `${(n % 8) + 1}02` : undefined,
    precioVenta: p.precio,
    administracion: apto ? 180_000 + n * 10_000 : undefined,
    areaTotal: area,
    areaConstruida: lote ? undefined : area,
    areaPrivada: apto ? area - 6 : undefined,
    alcobas: vivienda ? 2 + (n % 3) : undefined,
    banos: lote ? undefined : 1 + (n % 3),
    garajes: lote ? undefined : 1 + (n % 2),
    estrato: 3 + (n % 3),
    estado: "Usado",
    anio: lote ? undefined : 2008 + n,
    piso: apto ? (n % 8) + 1 : undefined,
    caracteristicas: lote ? [] : apto ? ["Balcón", "Ascensor"] : ["Balcón"],
    punto: { x: 30 + ((n * 17) % 45), y: 30 + ((n * 11) % 40) },
    descripcion: `${p.tipo} en ${barrio}, ${p.ciudad}, cerca de comercio y transporte.`,
    cercanos: "Supermercado\nParque\nColegio",
    gravamen: "Libre de deuda",
    ocupacion: n % 2 ? "Desocupado" : "Habitado por el propietario",
    propietario: p.cliente,
    propietarioDocumento: `Cédula de ciudadanía ${1_098_600_000 + n * 137}`,
    propietarioTelefono: `+57 31${n % 10} 555 0${100 + n}`,
    propietarioCorreo: `${nombre.replace(/[^a-z ]/g, "").replace(/ /g, ".")}@correo.com`,
    documentos: documentosDe(p),
    fotos: [0, 1, 2, 3, 4].map((k) => {
      const foto = ((p.foto - 1 + k) % 5) + 1
      return { id: `${p.id}-${foto}`, src: `/fotos/muestra-${foto}.jpg` }
    }),
    disponibilidad: "Disponible",
    sitio: "Borrador",
    aPortales: false,
    portales: 0,
    asesor: p.asesor,
    visitas: 0,
    orden: n,
  }
}
