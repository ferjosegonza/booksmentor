# Estado y trabajo pendiente — BookMentor

Este tablero refleja el alcance presente en el código. La implementación de una función no implica que esté lista para producción: los flujos principales aún necesitan pruebas automatizadas y validación operativa.

## Implementado en el MVP

- Monorepo con API NestJS, web Next.js y aplicación móvil Expo.
- Registro e inicio de sesión con contraseña y aceptación de la política de uso.
- Catálogo de libros, búsqueda, suscripciones y consulta de entregas `in_app`.
- Revisión administrativa de libros y enseñanzas, con creación manual de borradores.
- Controles de rol y propiedad en operaciones administrativas y datos de usuario.
- Catálogo de IA con límites configurables, registro de consumo y fallback por cuota; cloud AI permanece desactivada hasta habilitarla explícitamente.
- Pagos, OAuth, correo y colas Redis desactivados de forma predeterminada.
- Documentación de instalación local y variables de entorno de ejemplo sin credenciales reales.

## Pendiente antes de una validación fiable

- [ ] Probar la cadena de migraciones en una base MySQL vacía y definir el proceso de actualización desde bases locales anteriores sin historial de migraciones.
- [x] Ejecutar Prisma validate/generate, pruebas unitarias API, build API/web, typecheck web/móvil y export Android sin minificación.
- [ ] Revalidar la instalación con una versión de Node que satisfaga todos los motores declarados; npm reportó advertencias de motor con Node 24.14.
- [ ] Resolver el fallo del compilador Hermes al exportar Android con minificación; la exportación sin minificación sí termina correctamente.
- [ ] Añadir pruebas de integración para registro, permisos, revisión, suscripción y entrega.
- [ ] Revisar el flujo completo de las pantallas móviles y la accesibilidad de la web.
- [ ] Eliminar o completar las rutas y pantallas que aún no tengan un flujo funcional, documentando errores conocidos.

## Pendiente antes de producción

- [ ] Revisión independiente de autenticación, sesiones, autorización, límites de tasa y manejo de secretos.
- [ ] Sustituir almacenamiento de tokens de sesión web en `localStorage` por una estrategia apropiada para producción.
- [ ] Implementar entrega idempotente, trabajos reintentables, correo/push y observabilidad operativa.
- [ ] Implementar y probar OAuth, pagos y webhooks sólo después de aprobación explícita y revisión de costos.
- [ ] Definir respaldos restaurables, despliegue HTTPS, gestión de secretos y recuperación ante incidentes.
- [ ] Completar revisión legal, privacidad, seguridad y accesibilidad.
- [ ] Verificar límites gratuitos directamente con cada proveedor; dejar cloud AI desactivada si no se puede confirmar que no habrá cargos.

## Regla de aceptación

Marcar una tarea como completada sólo después de ejecutar la validación correspondiente, registrar cualquier limitación y actualizar la documentación afectada. No activar servicios de pago ni desplegar a producción sin aprobación explícita.
