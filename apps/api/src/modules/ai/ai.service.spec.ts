import { afterAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { AiProvider, AiService } from './ai.service.js';

const catalogEntry = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  proveedor: 'gemini',
  tipo_uso: 'generacion_ensenanzas',
  modelo: 'test-model',
  limite_tokens: 10000,
  limite_peticiones_diarias: 10,
  consumo_tokens: 0,
  consumo_peticiones_diarias: 0,
  fecha_renovacion: null,
  fecha_reinicio_diario: null,
  periodo_renovacion_dias: null,
  prioridad: 1,
  estado: 'activo',
  activo: true,
  ...overrides,
});

function createService(entries: ReturnType<typeof catalogEntry>[]) {
  const prisma = {
    aiCatalog: {
      findMany: jest.fn(({ where }: { where: Record<string, unknown> }) =>
        'fecha_reinicio_diario' in where || 'fecha_renovacion' in where
          ? Promise.resolve([])
          : Promise.resolve(entries),
      ),
      updateMany: jest.fn<() => Promise<{ count: number }>>().mockResolvedValue({ count: 1 }),
      update: jest.fn<() => Promise<object>>().mockResolvedValue({}),
    },
    auditoria_IA: {
      create: jest.fn<() => Promise<object>>().mockResolvedValue({}),
    },
  };
  const service = new AiService(prisma as unknown as PrismaService);
  const providers = Reflect.get(service, 'providers') as Map<string, AiProvider>;
  return { service, prisma, providers };
}

describe('AiService', () => {
  const originalAiEnabled = process.env.ENABLE_CLOUD_AI;

  beforeEach(() => {
    process.env.ENABLE_CLOUD_AI = 'true';
  });

  afterAll(() => {
    if (originalAiEnabled === undefined) {
      delete process.env.ENABLE_CLOUD_AI;
    } else {
      process.env.ENABLE_CLOUD_AI = originalAiEnabled;
    }
  });

  it('falls back after an upstream quota response and records each attempt', async () => {
    const first = catalogEntry();
    const second = catalogEntry({ id: 2, proveedor: 'groq', prioridad: 2 });
    const { service, prisma, providers } = createService([first, second]);
    providers.set('gemini', {
      generateTeaching: jest.fn<AiProvider['generateTeaching']>().mockImplementation(async () => {
        throw { status: 429 };
      }),
      translate: jest.fn<AiProvider['translate']>().mockImplementation(async () => ({ text: '' })),
    });
    providers.set('groq', {
      generateTeaching: jest.fn<AiProvider['generateTeaching']>().mockImplementation(async () => ({
        text: 'Una enseñanza original.',
        promptTokens: 20,
        completionTokens: 8,
      })),
      translate: jest.fn<AiProvider['translate']>().mockImplementation(async () => ({ text: '' })),
    });

    await expect(service.generateTeaching('Libro', 'Autora')).resolves.toBe(
      'Una enseñanza original.',
    );
    expect(prisma.aiCatalog.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: first.id },
        data: expect.objectContaining({ estado: 'agotado' }),
      }),
    );
    expect(prisma.auditoria_IA.create).toHaveBeenCalledTimes(2);
  });

  it('does not make a provider request when the configured token budget cannot cover the reservation', async () => {
    const entry = catalogEntry({ limite_tokens: 10 });
    const { service, providers } = createService([entry]);
    const provider: AiProvider = {
      generateTeaching: jest.fn<AiProvider['generateTeaching']>(),
      translate: jest.fn<AiProvider['translate']>(),
    };
    providers.set('gemini', provider);

    await expect(service.generateTeaching('Libro', 'Autora')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(provider.generateTeaching).not.toHaveBeenCalled();
  });

  it('never initializes or calls cloud providers while cloud AI is disabled', async () => {
    process.env.ENABLE_CLOUD_AI = 'false';
    const { service, providers } = createService([catalogEntry()]);

    await expect(service.translate('texto', 'inglés')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(providers.size).toBe(0);
  });
});
