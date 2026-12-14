-- CreateTable
CREATE TABLE `cat_planes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `max_libros` INTEGER NOT NULL,
    `max_idiomas` INTEGER NOT NULL,
    `permite_audio` BOOLEAN NOT NULL DEFAULT false,
    `precio_mensual` DECIMAL(10, 2) NOT NULL,
    `orden` INTEGER NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cat_idiomas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `codigo` VARCHAR(191) NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cat_idiomas_codigo_key`(`codigo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cat_frecuencias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `dias_entre_envios` INTEGER NOT NULL,
    `orden` INTEGER NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cat_estados_suscripcion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `descripcion` VARCHAR(191) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cat_estados_suscripcion_nombre_key`(`nombre`),
    UNIQUE INDEX `cat_estados_suscripcion_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cat_estados_envio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `descripcion` VARCHAR(191) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cat_estados_envio_nombre_key`(`nombre`),
    UNIQUE INDEX `cat_estados_envio_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cat_tags` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `icono` VARCHAR(191) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cat_tags_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cat_tipos_sugerencia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `descripcion` VARCHAR(191) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cat_tipos_sugerencia_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_catalog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `proveedor` VARCHAR(191) NOT NULL,
    `tipo_uso` VARCHAR(191) NOT NULL,
    `modelo` VARCHAR(191) NULL,
    `limite_tokens` INTEGER NULL,
    `limite_peticiones_diarias` INTEGER NULL,
    `consumo_tokens` INTEGER NOT NULL DEFAULT 0,
    `consumo_peticiones_diarias` INTEGER NOT NULL DEFAULT 0,
    `fecha_renovacion` DATETIME(3) NULL,
    `prioridad` INTEGER NOT NULL,
    `estado` VARCHAR(191) NOT NULL DEFAULT 'activo',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ai_catalog_proveedor_key`(`proveedor`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `email_catalog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `proveedor` VARCHAR(191) NOT NULL,
    `limite_mensual` INTEGER NULL,
    `limite_diario` INTEGER NULL,
    `consumo_mensual` INTEGER NOT NULL DEFAULT 0,
    `consumo_diario` INTEGER NOT NULL DEFAULT 0,
    `fecha_renovacion` DATETIME(3) NULL,
    `prioridad` INTEGER NOT NULL,
    `estado` VARCHAR(191) NOT NULL DEFAULT 'activo',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `email_catalog_proveedor_key`(`proveedor`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_providers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `proveedor` VARCHAR(191) NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `prioridad` INTEGER NOT NULL,
    `region` VARCHAR(191) NULL,
    `configuracion` JSON NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payment_providers_proveedor_key`(`proveedor`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NULL,
    `google_id` VARCHAR(191) NULL,
    `plan_id` INTEGER NOT NULL,
    `frecuencia_id` INTEGER NOT NULL,
    `zona_horaria` VARCHAR(191) NOT NULL DEFAULT 'UTC',
    `hora_envio` INTEGER NOT NULL DEFAULT 9,
    `canal_entrega` VARCHAR(191) NOT NULL DEFAULT 'in_app',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_registro` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ultimo_acceso` DATETIME(3) NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'usuario',

    UNIQUE INDEX `usuarios_email_key`(`email`),
    UNIQUE INDEX `usuarios_google_id_key`(`google_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_legal_acceptance` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `version_politica` VARCHAR(191) NOT NULL,
    `fecha_hora` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ip_address` VARCHAR(191) NULL,
    `user_agent` VARCHAR(191) NULL,

    UNIQUE INDEX `user_legal_acceptance_usuario_id_version_politica_key`(`usuario_id`, `version_politica`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `libros` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(191) NOT NULL,
    `autor` VARCHAR(191) NOT NULL,
    `isbn` VARCHAR(191) NULL,
    `idioma_original_id` INTEGER NOT NULL,
    `anio_publicacion` INTEGER NULL,
    `portada_url` VARCHAR(191) NULL,
    `google_books_id` VARCHAR(191) NULL,
    `cantidad_ensenanzas` INTEGER NOT NULL DEFAULT 0,
    `estado` VARCHAR(191) NOT NULL DEFAULT 'borrador_ia_pendiente_revision',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `libros_isbn_key`(`isbn`),
    UNIQUE INDEX `libros_google_books_id_key`(`google_books_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `libro_tags` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `libro_id` INTEGER NOT NULL,
    `tag_id` INTEGER NOT NULL,

    UNIQUE INDEX `libro_tags_libro_id_tag_id_key`(`libro_id`, `tag_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ensenanzas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `libro_id` INTEGER NOT NULL,
    `orden` INTEGER NOT NULL,
    `texto_original` VARCHAR(191) NOT NULL,
    `tema` VARCHAR(191) NULL,
    `estado` VARCHAR(191) NOT NULL DEFAULT 'generado_por_ia_pendiente_revision',
    `version` INTEGER NOT NULL DEFAULT 1,
    `fecha_generacion` DATETIME(3) NULL,
    `fecha_aprobacion` DATETIME(3) NULL,
    `aprobado_por` INTEGER NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ensenanzas_libro_id_orden_key`(`libro_id`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `traducciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ensenanza_id` INTEGER NOT NULL,
    `idioma_id` INTEGER NOT NULL,
    `texto_traducido` VARCHAR(191) NOT NULL,
    `fecha_traduccion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `veces_usado` INTEGER NOT NULL DEFAULT 0,
    `ultimo_uso` DATETIME(3) NULL,
    `version` INTEGER NOT NULL DEFAULT 1,

    UNIQUE INDEX `traducciones_ensenanza_id_idioma_id_key`(`ensenanza_id`, `idioma_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suscripciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `libro_id` INTEGER NOT NULL,
    `estado_id` INTEGER NOT NULL,
    `ultima_ensenanza_enviada` INTEGER NULL,
    `fecha_proximo_envio` DATETIME(3) NULL,
    `fecha_inicio` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_fin` DATETIME(3) NULL,
    `porcentaje_avance` DOUBLE NOT NULL DEFAULT 0,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `suscripciones_usuario_id_libro_id_key`(`usuario_id`, `libro_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suscripcion_idiomas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `suscripcion_id` INTEGER NOT NULL,
    `idioma_id` INTEGER NOT NULL,

    UNIQUE INDEX `suscripcion_idiomas_suscripcion_id_idioma_id_key`(`suscripcion_id`, `idioma_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `historial_envios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `ensenanza_id` INTEGER NOT NULL,
    `idioma_id` INTEGER NOT NULL,
    `estado_id` INTEGER NOT NULL,
    `fecha_envio` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `canal` VARCHAR(191) NOT NULL,
    `proveedor_email` VARCHAR(191) NULL,
    `error` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sugerencias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NULL,
    `email` VARCHAR(191) NULL,
    `tipo_id` INTEGER NOT NULL,
    `libro_sugerido` VARCHAR(191) NULL,
    `mensaje` VARCHAR(191) NOT NULL,
    `leido` BOOLEAN NOT NULL DEFAULT false,
    `atendido` BOOLEAN NOT NULL DEFAULT false,
    `fecha_envio` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `respuesta_admin` VARCHAR(191) NULL,
    `fecha_respuesta` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auditoria_ia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ai_catalog_id` INTEGER NOT NULL,
    `proveedor` VARCHAR(191) NOT NULL,
    `modelo` VARCHAR(191) NOT NULL,
    `cuota_usada` INTEGER NOT NULL,
    `tokens_usados` INTEGER NULL,
    `solicitud` JSON NOT NULL,
    `resultado` JSON NULL,
    `error` VARCHAR(191) NULL,
    `exitoso` BOOLEAN NOT NULL,
    `fecha` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `cat_planes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_frecuencia_id_fkey` FOREIGN KEY (`frecuencia_id`) REFERENCES `cat_frecuencias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_legal_acceptance` ADD CONSTRAINT `user_legal_acceptance_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `libros` ADD CONSTRAINT `libros_idioma_original_id_fkey` FOREIGN KEY (`idioma_original_id`) REFERENCES `cat_idiomas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `libro_tags` ADD CONSTRAINT `libro_tags_libro_id_fkey` FOREIGN KEY (`libro_id`) REFERENCES `libros`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `libro_tags` ADD CONSTRAINT `libro_tags_tag_id_fkey` FOREIGN KEY (`tag_id`) REFERENCES `cat_tags`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ensenanzas` ADD CONSTRAINT `ensenanzas_libro_id_fkey` FOREIGN KEY (`libro_id`) REFERENCES `libros`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `traducciones` ADD CONSTRAINT `traducciones_ensenanza_id_fkey` FOREIGN KEY (`ensenanza_id`) REFERENCES `ensenanzas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `traducciones` ADD CONSTRAINT `traducciones_idioma_id_fkey` FOREIGN KEY (`idioma_id`) REFERENCES `cat_idiomas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `suscripciones` ADD CONSTRAINT `suscripciones_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `suscripciones` ADD CONSTRAINT `suscripciones_libro_id_fkey` FOREIGN KEY (`libro_id`) REFERENCES `libros`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `suscripciones` ADD CONSTRAINT `suscripciones_estado_id_fkey` FOREIGN KEY (`estado_id`) REFERENCES `cat_estados_suscripcion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `suscripcion_idiomas` ADD CONSTRAINT `suscripcion_idiomas_suscripcion_id_fkey` FOREIGN KEY (`suscripcion_id`) REFERENCES `suscripciones`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `suscripcion_idiomas` ADD CONSTRAINT `suscripcion_idiomas_idioma_id_fkey` FOREIGN KEY (`idioma_id`) REFERENCES `cat_idiomas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_envios` ADD CONSTRAINT `historial_envios_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_envios` ADD CONSTRAINT `historial_envios_ensenanza_id_fkey` FOREIGN KEY (`ensenanza_id`) REFERENCES `ensenanzas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_envios` ADD CONSTRAINT `historial_envios_idioma_id_fkey` FOREIGN KEY (`idioma_id`) REFERENCES `cat_idiomas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_envios` ADD CONSTRAINT `historial_envios_estado_id_fkey` FOREIGN KEY (`estado_id`) REFERENCES `cat_estados_envio`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sugerencias` ADD CONSTRAINT `sugerencias_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sugerencias` ADD CONSTRAINT `sugerencias_tipo_id_fkey` FOREIGN KEY (`tipo_id`) REFERENCES `cat_tipos_sugerencia`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auditoria_ia` ADD CONSTRAINT `auditoria_ia_ai_catalog_id_fkey` FOREIGN KEY (`ai_catalog_id`) REFERENCES `ai_catalog`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
