import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ADMINISTRADOR } from "@/lib/permisos"
import { inicialesDe, type Usuario } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

/** Foto de la persona o sus iniciales (fondo oscuro para administradores). */
export function PersonaAvatar({ usuario }: { usuario: Usuario }) {
  return (
    <Avatar size="lg" aria-hidden>
      {usuario.foto && <AvatarImage src={usuario.foto} alt="" />}
      <AvatarFallback
        className={cn(
          "font-bold text-foreground",
          usuario.tipos.includes(ADMINISTRADOR) &&
            "bg-primary text-primary-foreground"
        )}
      >
        {inicialesDe(usuario)}
      </AvatarFallback>
    </Avatar>
  )
}
