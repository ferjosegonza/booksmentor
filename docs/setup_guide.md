# Puesta en marcha local de BookMentor

Esta guía levanta el MVP localmente sin servicios de pago. El proyecto no está listo para producción; consulta el `README.md` para sus límites.

## Requisitos

- Node.js `>=22.22.3` y npm `>=9`.
- MySQL compatible, como el incluido con XAMPP.
- No necesitas Redis para el recorrido local con entrega `in_app`.

## Instalación

1. Inicia MySQL y crea una base de datos llamada `booksmentor`.
2. Desde la raíz del repositorio instala las dependencias:

   ```powershell
   npm ci
   ```

3. Copia `apps/api/.env.local.example` a `apps/api/.env` y ajusta `DATABASE_URL` a tu instalación local. Mantén estas opciones desactivadas:

   ```env
   ENABLE_CLOUD_AI="false"
   ENABLE_LIVE_PAYMENTS="false"
   USE_REDIS="false"
   ```

4. Copia `apps/web/.env.local.example` a `apps/web/.env.local`.
5. Desde `apps/api`, genera el cliente y aplica las migraciones a la base local vacía:

   ```powershell
   npx prisma generate
   npx prisma migrate dev
   npx prisma db seed
   ```

   Si ya tenías una base local creada antes de agregar las migraciones, no intentes aplicar esta cadena sobre ella sin respaldo y revisión: la base puede no tener el historial `_prisma_migrations` correspondiente.

## Ejecutar

Abre dos terminales desde la raíz:

```powershell
cd apps/api
npm run dev
```

```powershell
cd apps/web
npm run dev
```

La aplicación web estará en `http://localhost:3000`; la API en `http://localhost:3001` y Swagger en `http://localhost:3001/api/docs`.

## Probar el recorrido básico

1. Registra una cuenta desde `/register` y acepta la política de uso.
2. Un operador debe otorgar el rol de administrador de forma segura para utilizar el panel administrativo. El registro público no otorga ese rol.
3. En el panel, revisa los libros pendientes, agrega una enseñanza manual y apruébala.
4. Desde la cuenta de usuario, suscríbete al libro aprobado y consulta las enseñanzas recibidas en el dashboard.

El endpoint `POST /api/deliveries/:subscriptionId/process-now` requiere un JWT de administrador. No debe exponerse como una acción de usuario.

## Integraciones externas

No se necesitan claves de IA para la puesta en marcha local. Antes de habilitar un proveedor cloud, verifica directamente con él que la facturación y los cargos por excedente estén desactivados. Luego habilita `ENABLE_CLOUD_AI`, configura el catálogo desde la administración y activa explícitamente el proveedor. Los límites de la aplicación no garantizan que el proveedor no facture.

Los pagos en vivo, el correo, Google OAuth y Redis permanecen desactivados salvo configuración independiente. No habilites integraciones pagadas ni despliegues la aplicación sin una revisión adicional.
