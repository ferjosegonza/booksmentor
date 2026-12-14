ALTER TABLE `ai_catalog`
  DROP INDEX `ai_catalog_proveedor_key`,
  ADD COLUMN `fecha_reinicio_diario` DATETIME(3) NULL,
  ADD COLUMN `periodo_renovacion_dias` INTEGER NULL,
  ADD UNIQUE INDEX `ai_catalog_proveedor_tipo_uso_key` (`proveedor`, `tipo_uso`);

ALTER TABLE `auditoria_ia`
  ADD COLUMN `tipo_uso` VARCHAR(191) NOT NULL DEFAULT '';

UPDATE `auditoria_ia` AS audit
JOIN `ai_catalog` AS catalog ON catalog.`id` = audit.`ai_catalog_id`
SET audit.`tipo_uso` = catalog.`tipo_uso`;

ALTER TABLE `auditoria_ia`
  ALTER COLUMN `tipo_uso` DROP DEFAULT;

ALTER TABLE `ai_catalog`
  ALTER COLUMN `estado` SET DEFAULT 'inactivo',
  ALTER COLUMN `activo` SET DEFAULT 0;

UPDATE `ai_catalog`
SET `estado` = 'inactivo',
    `activo` = 0,
    `modelo` = NULL,
    `limite_tokens` = NULL,
    `limite_peticiones_diarias` = NULL;

ALTER TABLE `email_catalog`
  ALTER COLUMN `estado` SET DEFAULT 'inactivo',
  ALTER COLUMN `activo` SET DEFAULT 0;

UPDATE `email_catalog`
SET `estado` = 'inactivo',
    `activo` = 0;

ALTER TABLE `payment_providers`
  ALTER COLUMN `activo` SET DEFAULT 0;

UPDATE `payment_providers`
SET `activo` = 0;
