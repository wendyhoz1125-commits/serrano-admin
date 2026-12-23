# Serrano Inmobiliaria · administrador

Panel con el que el equipo de Serrano atiende inmuebles, publicaciones, ofertas, créditos, seguros, clientes y la configuración de la plataforma. El sitio público y la cuenta de los clientes son otro proyecto: [`serrano`](https://github.com/wendyhoz1125-commits/serrano).

**Es un prototipo de interfaz funcional: no tiene servidor, base de datos ni autenticación real.** Los datos son de ejemplo y se guardan en el navegador.

- [Cómo ejecutarlo](#cómo-ejecutarlo)
- [Estructura](#estructura)
- [Principio: la plataforma decide, el equipo atiende excepciones](#principio-la-plataforma-decide-el-equipo-atiende-excepciones)
- [Reglas de negocio](#reglas-de-negocio)
- [Usuarios y permisos](#usuarios-y-permisos)
- [Registro de decisiones](#registro-de-decisiones)
- [Por confirmar](#por-confirmar)
- [Qué es demostración y qué falta](#qué-es-demostración-y-qué-falta)

## Tecnología

- Next.js 16.4 (App Router) con exportación estática (`output: "export"`, `trailingSlash`) · React 19 · TypeScript
- Tailwind CSS v4 · shadcn/ui sobre Base UI · íconos `lucide-react`
- pnpm

> Esta versión de Next.js tiene cambios incompatibles con versiones anteriores. Consulte `node_modules/next/dist/docs/` antes de escribir código (ver `AGENTS.md`).

## Cómo ejecutarlo

Requiere Node.js y pnpm (probado con Node 26 y pnpm 12).

```bash
pnpm install
pnpm dev          # desarrollo en http://localhost:3001
pnpm build        # genera el panel estático en out/
```

Antes de entregar cambios:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

| Variable (opcional) | Para qué | Sin ella |
| --- | --- | --- |
| `NEXT_PUBLIC_SITIO` | Dirección del sitio público, para los enlaces «Ver en el sitio» | `http://localhost:3000` |

### Usuarios de ejemplo

Todos entran con cualquier contraseña de 8 o más caracteres. No use contraseñas reales. Se definen en `lib/usuarios.ts`.

| Correo | Persona | Tipo |
| --- | --- | --- |
| `laura.mendez@serrano-inmobiliaria.com` | Laura Méndez | Administrador |
| `carlos.mejia@serrano-inmobiliaria.com` | Carlos Mejía | Director |
| `daniel.ruiz@serrano-inmobiliaria.com` | Daniel Ruiz | Asesor |
| `paula.rey@serrano-inmobiliaria.com` | Paula Rey | Asesor |
| `sandra.pena@serrano-inmobiliaria.com` | Sandra Peña | Comunicador |

Iván Cruz (Fotógrafo) está como Invitado y Marcela Soto (Captador), como Inactiva: no pueden entrar.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `app/(panel)/` | Las secciones del panel |
| `app/acceso/`, `app/recuperar/` | Inicio de sesión, crear y recuperar contraseña |
| `components/panel/` | Pantallas, ventanas y formularios |
| `components/ui/` | Componentes base (botón, campos, diálogo…) |
| `lib/` | Datos de ejemplo, reglas y estado local |

| Sección | Ruta | Reglas y datos |
| --- | --- | --- |
| Inicio | `/` | `lib/inicio.ts` |
| Mis tareas (se abre desde Inicio) | `/tareas` | `lib/tareas.ts` |
| Inventario → Usados | `/inmuebles` | `lib/inmuebles.ts` |
| Inventario → Proyectos | `/proyectos` | `lib/proyectos.ts` |
| Publicaciones y ofertas | `/publicaciones` | `lib/publicaciones.ts`, `lib/publicar.ts`, `lib/contrato.ts` |
| Cambio de un propietario (se abre desde el inmueble) | `/inmuebles/cambio` | `lib/cambios.ts` |
| Ofertas y cierres | `/ofertas` | `lib/ofertas.ts`, `lib/cierre.ts`, `lib/promesa.ts` |
| Créditos y seguros | `/creditos-seguros` | `lib/solicitudes.ts` |
| Clientes | `/clientes` | `lib/clientes.ts` |
| Agenda | `/agenda` | `lib/visitas.ts` |
| Conversaciones | `/conversaciones` | `lib/conversaciones.ts`, `lib/asistente-ia.ts` |
| Informes | `/informes` | `lib/informes.ts` |
| Usuarios, sedes, turnos y asistencia | `/usuarios` | `lib/usuarios.ts`, `lib/sedes.ts`, `lib/turnos.ts`, `lib/asistencia.ts` |
| Permisos | `/permisos` | `lib/permisos.ts`, `lib/permisos-datos.ts` |
| Sitio web | `/sitio-web` | `lib/sitio.ts`, `lib/sitio-paginas.ts` |
| Configuración | `/configuracion` | `lib/configuracion.ts` |
| Notificaciones | `/notificaciones` | `lib/notificaciones.ts` |
| Ayuda | `/ayuda` | `lib/ayuda.ts` |
| Recorrido guiado (botón Ayuda, arriba) | todas | `lib/recorrido.ts` |

Los casos de ejemplo (publicaciones, cambios, ofertas, solicitudes y visitas) están en `lib/casos.ts`.

## Principio: la plataforma decide, el equipo atiende excepciones

Lo que se puede comprobar con una regla no espera la aprobación de nadie.

| Lo hace la plataforma sola | Lo hace el equipo |
| --- | --- |
| Validar los documentos y publicar al firmar | Resolver las excepciones de una publicación |
| Aplicar los cambios del propietario que cumplen | Decidir los cambios que no pasan la validación |
| Enviar la oferta al vendedor | Registrar la respuesta en su nombre, si contestó por fuera |
| Confirmar pagos y generar la promesa | Pedirle al comprador que repita un pago rechazado |
| Confirmar la visita si el asesor tiene la hora libre | Registrar la respuesta del propietario, si contestó por fuera |
| Revisar los documentos de créditos y seguros | Gestionar con entidades y aseguradoras, y cargar las opciones y la póliza |
| Registrar la escritura y la entrega del cierre | Validar los costos, coordinar la notaría y confirmar el desembolso del crédito |
| Avisar la mora de una cuota | Armar un plan nuevo o cerrar la compra a los 30 días |
| Cerrar sin costo un desistimiento antes del 1 % | Revisar los demás desistimientos y cuánto se devuelve |

## Reglas de negocio

Resumen de lo que rige hoy. El paso a paso de cada flujo está en [Flujos de la plataforma](https://github.com/wendyhoz1125-commits/serrano/blob/master/docs/flujos-plataforma.md), en el proyecto del sitio. **Si una regla cambia, se actualizan este README, ese documento, el código y la respuesta de `lib/ayuda.ts`.** Si también la ve el cliente, además el README del sitio.

### Plazos

Se cambian en Configuración → Plazos. Estos son los valores iniciales (`PLAZOS`, en `lib/configuracion.ts`):

| Plazo | Valor | Si se vence |
| --- | --- | --- |
| Firma del contrato de corretaje | 5 días hábiles | La publicación vuelve a Borrador |
| Vigencia del contrato | 6 meses, con aviso 30 días antes | Sale del sitio |
| Vigencia de una oferta | 3, 5, 7 o 10 días calendario; la elige el comprador | Vence sola |
| Contraoferta | 3 días calendario | Vence sola |
| Apartado (1 %) | 3 días hábiles | Se libera el inmueble |
| Promesa y pago del 10 % | 5 días hábiles | Desistimiento de quien no cumplió |
| Saldo propio del comprador | 2 días hábiles antes de la firma | Se reprograma una vez |
| Crédito aprobado | 15 días antes de escriturar | Se amplía una vez |
| Respuesta del asesor y tareas del equipo | 2 días hábiles | Pasa a otro asesor |
| Respuesta del dueño a una visita | 1 día hábil | La atiende el asesor |
| Recordatorio de visita | 24 y 2 horas antes | Solo es un aviso |
| Mora de una cuota | Avisos al vencer, a los 5 y a los 15 días | A los 30, plan nuevo o cierre |
| Chat sin mensajes | 5 días | Se cierra solo |

Los días hábiles no cuentan sábados, domingos ni los 19 festivos de Colombia (`lib/festivos.ts`).

### Comisión y gastos

Se cambian en Configuración → Comisiones y Gastos. **Lo que ya se aceptó o firmó conserva sus valores;** el cambio aplica a los negocios nuevos.

| Concepto | Valor inicial | Quién lo paga |
| --- | --- | --- |
| Comisión, propietario | 5 % urbano · 3 % rural | Vendedor |
| Comisión, constructora y proyectos | 3,33 % urbano · 2 % rural | Vendedor |
| IVA de la comisión | 19 %, en línea aparte | Vendedor |
| Notaría | 0,27 % cada parte | Ambos |
| Impuesto y registro | 1,67 % + 0,5 % | Comprador |
| Retención en la fuente | 1 % | Vendedor |

Notaría, impuesto y registro son **valores de ejemplo** hasta que los confirme el abogado.

### Inmuebles, proyectos y publicaciones

- Solo hay venta: no hay arriendos.
- Solo publica el dueño, sin poder. En proyectos, el dueño es la constructora y firma su representante legal.
- Crear un inmueble o proyecto son 4 pasos. No se piden propietarios ni datos de contacto: en un inmueble se elige la cuenta del propietario y en un proyecto se toma la de la constructora.
- Al crear se elige con o sin exclusividad. Al firmar no se vuelve a preguntar; el equipo puede corregirla antes de la firma. No cambia la comisión ni el plazo.
- Si falta un campo o está mal, se marca en rojo con su mensaje debajo y la pantalla va al primero.
- Notaría, impuesto, registro y retención no se piden al crear: se suman al cierre como «Gastos agregados».
- Un inmueble o proyecto creado por el equipo queda en Borrador hasta tener los documentos y la firma. Al firmar se publica solo.
- Las fotos son opcionales: hasta 20, en JPG o PNG de máximo 10 MB. La sesión con fotógrafo es gratis y se ofrece en las ciudades marcadas en Configuración → Zonas. El propietario elige el día y la hora en la web, como en una visita. La agenda de cada fotógrafo se define en Publicaciones → Sesiones de fotos: tramos por día, días que no atiende, duración y antelación. La web ofrece la del fotógrafo encargado, sin festivos ni horas tomadas.
- La dirección exacta solo la ve el equipo; en el sitio se muestra la zona.
- Reasignar un inmueble exige permiso y un motivo.

Hay cuatro excepciones (`EXCEPCIONES`, en `lib/publicaciones.ts`):

| Excepción | Qué puede hacer el equipo |
| --- | --- |
| Documento con 2 rechazos | Aceptarlo o pedir otro |
| Matrícula repetida | Dejar la que está en línea o aceptar la nueva, que retira la anterior |
| Embargo en el certificado | Pedir un certificado nuevo o mantener el rechazo. Nadie publica a mano con un embargo |
| Identidad fallida 3 veces | Dar un intento más, confirmar en persona o mantenerla bloqueada |

Una publicación queda en Ajustes solo si, después de enviarla, los datos no coinciden con los documentos o el equipo pide otro documento. Al corregir, la validación se repite sola y pasa a firmar. Lo ilegible o vencido se rechaza al subirlo.

Cuando un cambio del propietario no pasa la validación, el sitio sigue mostrando los datos de antes. El asesor pide un soporte, aplica el cambio o lo deja como estaba. Le llega como notificación, como tarea y como aviso en la ficha del inmueble. Todos los cambios, también los que se aplican solos, quedan en la trazabilidad del inmueble.

### Ofertas y cierres

- El vendedor recibe la oferta al instante. El equipo no la aprueba.
- Hasta 3 contraofertas por cada parte. Con la tercera de una parte, la otra solo acepta o rechaza.
- Solo hay una oferta aceptada a la vez. Las demás quedan en espera: se rechazan si se paga el 1 % y se reactivan si no se paga.
- Si la pasarela rechaza un pago, no se cobra nada y el plazo no cambia.
- La liquidación la valida el asesor y la aceptan las dos partes. Corregirla exige una nota y crea una versión nueva; la anterior se guarda.
- La cita en la notaría se reprograma una sola vez.

Al desistir (`resultado`, en `lib/cierre.ts`):

| Caso | Qué se devuelve |
| --- | --- |
| No se ha pagado nada | Se cierra sin costo |
| Causa ajena: crédito negado, problema legal o documento falso | Todo, al comprador |
| Con el 1 % pagado, desiste el comprador | Nada: pierde el 1 % |
| Con el 1 % pagado, desiste el vendedor | Todo, al comprador |
| Con la promesa firmada | **Por definir:** lo revisa el equipo |
| Unidad de un proyecto | Según el contrato del proyecto |

Las unidades de un proyecto no llevan 1 %, 10 % ni promesa: siguen separación, contrato, cuotas y entrega. La separación, la cuota inicial y el número de cuotas los define cada proyecto. Un plan de pagos nuevo lo acepta el comprador.

### Créditos y seguros

- **Crédito:** el asesor consulta varias entidades, registra lo que responden y envía las opciones aprobadas. El cliente elige.
- **Seguro:** el asesor carga las opciones, el cliente elige y le paga a la aseguradora. Después el asesor carga la póliza.

### Tareas y avisos

- Mis tareas reúne lo que espera al equipo. Una tarea vencida pasa sola al asesor con menos tareas. Una visita vencida pasa al asesor del caso.
- Los avisos salen del estado de cada caso: cuando se resuelve, el aviso sale de la lista.
- A quién se avisa se cambia en Configuración → Avisos. Cada persona solo recibe avisos de los casos que puede ver.

| Situación | A quién se avisa al inicio |
| --- | --- |
| Oferta, avance del cierre, pago rechazado, liquidación, visita o mensaje | Asesor asignado |
| Excepción de una publicación o desistimiento | Quienes resuelven excepciones |
| Solicitud de crédito o seguro | Equipo de créditos y seguros |
| Conversación o tarea vencida, inmueble sin asesor | Director |

### Clientes y conversaciones

- Un cliente con casos en marcha no se puede borrar. Se cierran antes, o el cliente pasa a la etapa Perdido.
- Un embudo con clientes no se puede borrar.
- Dos clientes no pueden tener el mismo celular.
- Pasar una conversación a otro asesor exige un motivo.
- Al cambiar el asesor de un cliente, solo pueden pasar los casos que llevaba el asesor anterior.
- El cliente no ve las notas internas ni los cambios de asesor.
- El asistente no promete aprobaciones, precios ni fechas. Los temas de pagos, contratos, precios y asesoría legal pasan a una persona.

### Informes y sitio web

- El inventario solo cuenta lo que está a la venta. Los proyectos van en un bloque aparte.
- Las notas internas no cuentan como gestiones.
- En el sitio nada cambia hasta que se publica. Los borradores se guardan aparte.
- Solo la página de Inicio permite ordenar u ocultar secciones.
- Los textos los guarda quien pueda publicar. Si a un texto le falta la traducción, el sitio en inglés lo muestra en español.

### Configuración y trazabilidad

- Sin contrato, comisiones y zonas no se puede publicar.
- Cambiar algo que ya estaba guardado pide un motivo. Queda con el nombre y la fecha.

## Usuarios y permisos

| Tipo | Qué puede hacer al inicio |
| --- | --- |
| Administrador | Todo. Sus permisos no se pueden quitar |
| Director | Todo, menos crear usuarios, borrarlos y cambiar permisos |
| Asesor | Ver cualquier inmueble y trabajar sus propios casos |
| Captador | Sus inmuebles, publicaciones y clientes |
| Comunicador | Sitio web y portales |
| Fotógrafo | Ver inmuebles y sus eventos |

- Se pueden crear más tipos. Quien tiene varios suma los permisos de todos.
- «Cualquiera» y «solo lo suyo» no se marcan a la vez.
- La invitación vence en 48 horas y el enlace para recuperar la contraseña, en 1 hora.
- Nadie puede desactivar su propia cuenta.
- La organización sigue la de Wasi, el sistema que ya usa el equipo.

### Recorrido guiado

- La primera vez que alguien entra a Inicio ve una bienvenida y un recorrido general por el menú. Después, la primera vez que abre cada pantalla, se le explican sus acciones (27 pantallas, de 2 a 4 explicaciones).
- Los dos se pueden saltar y salen una sola vez por persona en cada navegador. Se repiten desde Ayuda: «Ver el recorrido» y «Cómo usar esta pantalla».
- Solo se explican las secciones que la persona puede abrir y las acciones que tiene a la vista.
- Desde un formulario, el recorrido general no cambia de pantalla, para no perder lo escrito.
- Los textos están en `lib/recorrido.ts`. Cada explicación ubica su botón o tarjeta por el nombre: **si se cambia el nombre en la pantalla, se cambia también ahí**; si no, esa explicación deja de salir.

## Registro de decisiones

Decisiones de Serrano sobre el administrador. Una decisión nueva se agrega al final, con su fecha; si reemplaza otra, se dice cuál. Las que comparte con el cliente están en el [README del sitio](https://github.com/wendyhoz1125-commits/serrano#registro-de-decisiones).

| Fecha | Decisión |
| --- | --- |
| 21 dic. 2026 | El equipo no aprueba publicaciones: solo atiende excepciones |
| 21 dic. 2026 | Clientes y embudos, y turnos y asistencia, entran en la primera versión. Arriendos no |
| 22 dic. 2026 | Los botones de cada excepción quedan como están |
| 22 dic. 2026 | Sin asesor y tarea vencida se avisan al Director; pago fallido y liquidación, al asesor; desistimiento, a quienes resuelven excepciones |
| 22 dic. 2026 | Sin turno ni guardia, el contacto se asigna a quien abre el siguiente turno en la zona |
| 22 dic. 2026 | La sesión de fotos empieza en Bucaramanga, Floridablanca, Girón y Piedecuesta |
| 22 dic. 2026 | La sesión de fotos se agenda como una visita y el administrador define la agenda de cada fotógrafo |
| 22 dic. 2026 | Un cliente con casos en marcha no se borra |
| 22 dic. 2026 | Al reasignar un cliente solo pasan los casos del asesor anterior |
| 22 dic. 2026 | Los días hábiles descuentan festivos |
| 22 dic. 2026 | Los textos del sitio los guarda quien pueda publicar |
| 22 dic. 2026 | El inventario cuenta solo lo que está a la venta e incluye los proyectos aparte |
| 22 dic. 2026 | Un aviso resuelto sale de la lista |
| 22 dic. 2026 | El panel no tiene tema oscuro |
| 22 dic. 2026 | Lo que se comprueba con una regla se decide solo: publicar al firmar, visitas, seguros, registro y entrega |
| 22 dic. 2026 | Un embudo con clientes no se borra |
| 22 dic. 2026 | Dos clientes no pueden tener el mismo celular |
| 22 dic. 2026 | Pasar una conversación a otro asesor exige un motivo |
| 22 dic. 2026 | Las notas internas no cuentan como gestiones |
| 22 dic. 2026 | En el sitio, solo Inicio permite ordenar u ocultar secciones |
| 22 dic. 2026 | Director, Captador y Fotógrafo conservan sus permisos iniciales |
| 22 dic. 2026 | Los gastos de escritura y la retención no se piden al crear: se suman al finalizar la compra como «Gastos agregados» |
| 22 dic. 2026 | Al crear o editar no se piden ni se muestran datos de contacto: salen de la cuenta |
| 22 dic. 2026 | La exclusividad se elige solo al crear el inmueble o proyecto; al firmar el contrato ya no se pregunta |
| 22 dic. 2026 | Al crear no se piden los propietarios: son 4 pasos y las observaciones van en el segundo. El proyecto es de la constructora |
| 22 dic. 2026 | Al crear no se pregunta si es usado o nuevo: lo que publica un propietario es usado y lo de una constructora es nuevo |
| 22 dic. 2026 | Todo inmueble y proyecto tiene un asesor de Serrano a cargo desde que se publica. No se le pregunta al dueño si lo quiere |
| 22 dic. 2026 | En los proyectos el cliente elige la tipología al agendar la visita y la Agenda la muestra |
| 22 dic. 2026 | El estado Ajustes se mantiene solo para dos casos: los datos no coinciden al validar después de enviar, o el equipo pide otro documento. Lo ilegible o vencido se rechaza al subirlo |
| 23 dic. 2026 | Todo el panel usa el diseño compacto de la plataforma del cliente: formularios en rejilla, secciones con línea fina y ventanas con los campos cortos de dos en dos. No cambia ninguna regla |
| 23 dic. 2026 | El menú tiene un módulo Inventario con dos submódulos: Usados y Proyectos. «Inmuebles» ya no se usa como nombre de sección |
| 23 dic. 2026 | Usados y Proyectos se ven como el listado del cliente: tarjetas, filtros y mapa. Se conservan el buscador, la tabla, los filtros de disponibilidad y asesor, y las acciones según permisos |
| 23 dic. 2026 | La validación de documentos es automática. El equipo solo los consulta y decide cuando el mismo documento se rechaza 2 veces; esa excepción se mantiene |
| 23 dic. 2026 | Publicaciones ya no tiene la pestaña «Cambios de propietarios»: los cambios se ven en la trazabilidad de cada inmueble y los que no pasan se deciden desde su ficha |
| 23 dic. 2026 | La lista de Publicaciones muestra si es usado o proyecto, el asesor (o «Sin asignar») y si tiene excepción, en columnas de texto; solo el estado lleva etiqueta. El detalle de la excepción se ve al abrirla. La columna de acciones queda fija al desplazar (`fija`, en `components/ui/table.tsx`) |
| 23 dic. 2026 | Los filtros de Publicaciones se abren con un ícono, en un panel lateral; en cada uno se pueden elegir varias opciones; el asesor va en lista desplegable (`SelectVarios`, en `components/ui/input.tsx`). Con filtros puestos aparece «Restablecer filtros» junto al ícono |
| 23 dic. 2026 | El detalle de una publicación ya publicada tiene las pestañas Ofertas y Métricas (las mismas del propietario). Las ofertas son las guardadas; las vistas y visitas son de ejemplo (`lib/metricas.ts`) hasta conectar el servidor |
| 23 dic. 2026 | «Ofertas y cierres» queda como lista general, con lo pendiente primero; «Ver ofertas» abre la pestaña Ofertas de la publicación. Un proyecto va en un solo renglón, con las ofertas de todas sus unidades. Lo que no tiene publicación se sigue viendo en `/ofertas?inmueble=` |
| 23 dic. 2026 | El módulo Publicaciones se llama «Publicaciones y ofertas». Los permisos y las categorías de avisos conservan «Publicaciones» y «Ofertas» por separado |
| 23 dic. 2026 | En las acciones de una publicación, «Detalle» la abre siempre, tenga o no excepción. «Asignar asesor» abre una ventana y pide motivo solo si ya tenía asesor. El usado publicado y su publicación tienen siempre el mismo asesor |
| 23 dic. 2026 | El panel tiene un recorrido guiado general y otro corto en cada pantalla con sus acciones internas. Se saltan y se repiten desde Ayuda |

## Por confirmar

| Tema | Quién | Mientras tanto |
| --- | --- | --- |
| Porcentajes de notaría, impuesto y registro | Abogado | Valores de ejemplo |
| Cómo se sabe que un inmueble tiene varios dueños, ahora que no se preguntan al crearlo | Serrano | Solo firma el dueño de la cuenta |
| Qué pasa con el 10 % si alguien desiste con la promesa firmada | Serrano y el abogado | El equipo revisa cada caso |
| Textos del contrato y la promesa | Abogado | Textos de ejemplo |

## Qué es demostración y qué falta

| Función | Hoy | Para la versión real |
| --- | --- | --- |
| Inicio de sesión | Acepta cualquier contraseña de 8 o más caracteres | Autenticación y permisos comprobados en el servidor |
| Datos | `localStorage`, con `crearAlmacen` (`lib/almacen.ts`) | API y base de datos |
| Unión con el sitio | No existe: son datos separados | La misma base de datos para los dos |
| Pasos del cliente, la pasarela y las validaciones | Botones «Modo de prueba» | Las integraciones reales |
| Reasignar tareas y conversaciones vencidas | Las tareas, con un botón de prueba; las conversaciones solo muestran «Atrasada» | Un proceso programado en el servidor |
| Asignar un contacto según turnos y guardias | No se hace: solo se guardan los horarios | Lo hace el servidor |
| Correos, WhatsApp y portales | No se envía nada | Los conecta el desarrollador |
| Mapas | Dibujo de ejemplo | Proveedor de mapas |
| Relación entre un cliente y sus casos | Por nombre | Por identificador |

Las claves de `localStorage` empiezan por `serrano-admin:`. Borrarlas reinicia la demostración. Si cambia la forma de unos datos de ejemplo, se sube el número de su clave (por ejemplo, `ofertas-3`) para no leer los viejos.

## Diseño

- Diseño del administrador: https://claude.ai/artifact/X1FZK2Y7o5Fc4tJcRevGVS
- [Guía de estilos](https://github.com/wendyhoz1125-commits/serrano/blob/master/docs/estilos.md), compartida con el sitio.
- Formularios y fichas: `components/panel/formulario.tsx` (`Seccion`, `Filas`, `g2`, `g3`). En una ventana, la clase `rejilla-ventana` (`app/globals.css`) pone los campos cortos de dos en dos.

Los repositorios y el diseño son privados: pida acceso al equipo de Serrano.
