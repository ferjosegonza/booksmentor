import {
  NotFoundException,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { HfInference } from '@huggingface/inference';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { getErrorMessage } from '../../common/utils/error-message.js';

interface AiResult {
  text: string;
  promptTokens?: number;
  completionTokens?: number;
}

export interface AiProvider {
  generateTeaching(bookTitle: string, bookAuthor: string, bookTheme: string | undefined, model: string): Promise<AiResult>;
  translate(text: string, targetLanguage: string, model: string): Promise<AiResult>;
}

interface CatalogEntry {
  id: number;
  proveedor: string;
  tipo_uso: string;
  modelo: string | null;
  limite_tokens: number | null;
  limite_peticiones_diarias: number | null;
  consumo_tokens: number;
  consumo_peticiones_diarias: number;
  fecha_renovacion: Date | null;
  fecha_reinicio_diario: Date | null;
  periodo_renovacion_dias: number | null;
  prioridad: number;
  estado: string;
  activo: boolean;
}

const estimateTokens = (text: string) => Math.ceil(text.length / 4);

class GeminiProvider implements AiProvider {
  private readonly client: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async generateTeaching(bookTitle: string, bookAuthor: string, bookTheme: string | undefined, modelName: string) {
    const model = this.client.getGenerativeModel({ model: modelName });
    const prompt = [
      `Escribe una enseñanza breve y práctica inspirada en ${JSON.stringify(bookTitle)} de ${JSON.stringify(bookAuthor)}.`,
      bookTheme ? `Tema: ${JSON.stringify(bookTheme)}.` : '',
      'Explica ideas generales con palabras propias. No cites, reproduzcas ni reconstruyas el texto del libro.',
    ].filter(Boolean).join('\n');
    const response = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 512, temperature: 0.6 },
    });
    const result = response.response;
    return {
      text: result.text().trim(),
      promptTokens: result.usageMetadata?.promptTokenCount,
      completionTokens: result.usageMetadata?.candidatesTokenCount,
    };
  }

  async translate(text: string, targetLanguage: string, modelName: string) {
    const model = this.client.getGenerativeModel({ model: modelName });
    const response = await model.generateContent({
      contents: [{
        role: 'user',
        parts: [{
          text: `Traduce el texto al ${targetLanguage}. Conserva su significado y tono, sin añadir comentarios:\n\n${text}`,
        }],
      }],
      generationConfig: { maxOutputTokens: 1024, temperature: 0.2 },
    });
    const result = response.response;
    return {
      text: result.text().trim(),
      promptTokens: result.usageMetadata?.promptTokenCount,
      completionTokens: result.usageMetadata?.candidatesTokenCount,
    };
  }
}

class GroqProvider implements AiProvider {
  private readonly client: Groq;

  constructor(apiKey: string) {
    this.client = new Groq({ apiKey });
  }

  async generateTeaching(bookTitle: string, bookAuthor: string, bookTheme: string | undefined, model: string) {
    const prompt = [
      `Escribe una enseñanza breve y práctica inspirada en ${JSON.stringify(bookTitle)} de ${JSON.stringify(bookAuthor)}.`,
      bookTheme ? `Tema: ${JSON.stringify(bookTheme)}.` : '',
      'Explica ideas generales con palabras propias. No cites, reproduzcas ni reconstruyas el texto del libro.',
    ].filter(Boolean).join('\n');
    return this.complete(prompt, model, 512, 0.6);
  }

  async translate(text: string, targetLanguage: string, model: string) {
    return this.complete(
      `Traduce el texto al ${targetLanguage}. Conserva su significado y tono, sin añadir comentarios:\n\n${text}`,
      model,
      1024,
      0.2,
    );
  }

  private async complete(prompt: string, model: string, maxTokens: number, temperature: number): Promise<AiResult> {
    const response = await this.client.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model,
      max_completion_tokens: maxTokens,
      temperature,
    });
    const text = response.choices[0]?.message?.content?.trim() ?? '';
    return {
      text,
      promptTokens: response.usage?.prompt_tokens,
      completionTokens: response.usage?.completion_tokens,
    };
  }
}

class HuggingFaceProvider implements AiProvider {
  private readonly client: HfInference;

  constructor(apiKey: string) {
    this.client = new HfInference(apiKey);
  }

  async generateTeaching(bookTitle: string, bookAuthor: string, bookTheme: string | undefined, model: string) {
    const prompt = [
      `Escribe una enseñanza breve y práctica inspirada en ${JSON.stringify(bookTitle)} de ${JSON.stringify(bookAuthor)}.`,
      bookTheme ? `Tema: ${JSON.stringify(bookTheme)}.` : '',
      'Explica ideas generales con palabras propias. No cites, reproduzcas ni reconstruyas el texto del libro.',
    ].filter(Boolean).join('\n');
    return this.generate(prompt, model, 512);
  }

  async translate(text: string, targetLanguage: string, model: string) {
    return this.generate(
      `Traduce el texto al ${targetLanguage}. Conserva su significado y tono, sin añadir comentarios:\n\n${text}`,
      model,
      1024,
    );
  }

  private async generate(prompt: string, model: string, maxTokens: number): Promise<AiResult> {
    const response = await this.client.textGeneration({
      model,
      inputs: prompt,
      parameters: { max_new_tokens: maxTokens, return_full_text: false },
    });
    return { text: response.generated_text.trim() };
  }
}

@Injectable()
export class AiService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AiService.name);
  private readonly providers = new Map<string, AiProvider>();
  private renewalTimer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {
    this.initializeProviders();
  }

  onModuleInit() {
    if (process.env.ENABLE_CLOUD_AI === 'true') {
      this.renewalTimer = setInterval(() => {
        this.checkAndRenewProviders().catch((error: unknown) => {
          this.logger.error(`AI quota renewal failed: ${getErrorMessage(error)}`);
        });
      }, 60_000);
      this.checkAndRenewProviders().catch((error: unknown) => {
        this.logger.error(`AI quota renewal failed: ${getErrorMessage(error)}`);
      });
    }
  }

  onModuleDestroy() {
    if (this.renewalTimer) {
      clearInterval(this.renewalTimer);
    }
  }

  private initializeProviders() {
    if (process.env.ENABLE_CLOUD_AI !== 'true') {
      this.logger.log('Cloud AI disabled; no external AI providers initialized');
      return;
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;
    const huggingFaceKey = process.env.HUGGINGFACE_API_KEY;
    if (geminiKey) this.providers.set('gemini', new GeminiProvider(geminiKey));
    if (groqKey) this.providers.set('groq', new GroqProvider(groqKey));
    if (huggingFaceKey) this.providers.set('huggingface', new HuggingFaceProvider(huggingFaceKey));
    this.logger.log(`Initialized ${this.providers.size} explicitly enabled AI providers`);
  }

  private async withProviderFallback(
    useType: string,
    input: string,
    maxOutputTokens: number,
    request: (provider: AiProvider, model: string) => Promise<AiResult>,
    auditRequest: Record<string, string | number>,
  ): Promise<string> {
    if (process.env.ENABLE_CLOUD_AI !== 'true') {
      throw new ServiceUnavailableException(
        'Cloud AI is disabled. Enable it only after confirming provider billing is disabled.',
      );
    }

    await this.checkAndRenewProviders();
    const catalog = await this.prisma.aiCatalog.findMany({
      where: { tipo_uso: useType, estado: 'activo', activo: true },
      orderBy: [{ prioridad: 'asc' }, { id: 'asc' }],
    }) as CatalogEntry[];
    const reservation = Math.ceil(estimateTokens(input) * 2) + maxOutputTokens;

    for (const entry of catalog) {
      const provider = this.providers.get(entry.proveedor);
      if (!provider || !entry.modelo || !entry.limite_tokens || !entry.limite_peticiones_diarias) {
        continue;
      }

      const now = new Date();
      if (entry.fecha_reinicio_diario && entry.fecha_reinicio_diario <= now) {
        await this.prisma.aiCatalog.update({
          where: { id: entry.id },
          data: {
            consumo_peticiones_diarias: 0,
            fecha_reinicio_diario: nextUtcMidnight(now),
          },
        });
        entry.consumo_peticiones_diarias = 0;
        entry.fecha_reinicio_diario = nextUtcMidnight(now);
      }

      if (entry.consumo_peticiones_diarias >= entry.limite_peticiones_diarias) {
        if (!entry.fecha_reinicio_diario) {
          await this.prisma.aiCatalog.update({
            where: { id: entry.id },
            data: { fecha_reinicio_diario: nextUtcMidnight(now) },
          });
        }
        continue;
      }

      if (entry.consumo_tokens + reservation > entry.limite_tokens) {
        await this.prisma.aiCatalog.update({
          where: { id: entry.id },
          data: {
            estado: 'agotado',
            fecha_renovacion: entry.fecha_renovacion ??
              nextQuotaReset(null, entry.periodo_renovacion_dias, now),
          },
        });
        continue;
      }

      const reserved = await this.prisma.aiCatalog.updateMany({
        where: {
          id: entry.id,
          activo: true,
          estado: 'activo',
          modelo: entry.modelo,
          limite_tokens: entry.limite_tokens,
          limite_peticiones_diarias: entry.limite_peticiones_diarias,
          consumo_tokens: { lte: entry.limite_tokens - reservation },
          consumo_peticiones_diarias: { lt: entry.limite_peticiones_diarias },
        },
        data: {
          consumo_tokens: { increment: reservation },
          consumo_peticiones_diarias: { increment: 1 },
          fecha_reinicio_diario: entry.fecha_reinicio_diario ?? nextUtcMidnight(now),
        },
      });
      if (reserved.count !== 1) {
        continue;
      }

      let result: AiResult;
      try {
        result = await request(provider, entry.modelo);
        if (!result.text) {
          throw new Error('Provider returned an empty response');
        }
      } catch (error) {
        const message = getErrorMessage(error);
        await this.recordFailure(entry, auditRequest, reservation, message);
        if (isQuotaError(error)) {
          await this.prisma.aiCatalog.update({
            where: { id: entry.id },
            data: {
              estado: 'agotado',
              fecha_renovacion:
                entry.fecha_renovacion && entry.fecha_renovacion > now
                  ? entry.fecha_renovacion
                  : nextUtcMidnight(now),
            },
          });
        }
        this.logger.warn(`AI provider ${entry.proveedor} failed; trying the next configured provider`);
        continue;
      }

      const tokensUsed = Math.max(
        1,
        (result.promptTokens ?? estimateTokens(input)) +
          (result.completionTokens ?? estimateTokens(result.text)),
      );
      await this.prisma.aiCatalog.update({
        where: { id: entry.id },
        data: {
          consumo_tokens: { increment: tokensUsed - reservation },
          ...(tokensUsed > reservation
            ? {
                estado: 'agotado',
                fecha_renovacion: entry.fecha_renovacion ??
                  nextQuotaReset(null, entry.periodo_renovacion_dias, now),
              }
            : {}),
        },
      });
      if (tokensUsed > reservation) {
        this.logger.warn(`AI provider ${entry.proveedor} response exceeded its conservative token reservation`);
      }
      await this.recordUsage(entry, auditRequest, tokensUsed, result.text.length);
      return result.text;
    }

    throw new ServiceUnavailableException('No configured AI provider has available quota');
  }

  private async recordUsage(
    entry: CatalogEntry,
    request: Record<string, string | number>,
    tokensUsed: number,
    responseCharacters: number,
  ) {
    await this.prisma.auditoria_IA.create({
      data: {
        ai_catalog_id: entry.id,
        proveedor: entry.proveedor,
        tipo_uso: entry.tipo_uso,
        modelo: entry.modelo ?? 'unspecified',
        cuota_usada: tokensUsed,
        tokens_usados: tokensUsed,
        solicitud: request,
        resultado: { response_characters: responseCharacters },
        exitoso: true,
      },
    });
  }

  private async recordFailure(
    entry: CatalogEntry,
    request: Record<string, string | number>,
    reservedTokens: number,
    errorMessage: string,
  ) {
    await this.prisma.auditoria_IA.create({
      data: {
        ai_catalog_id: entry.id,
        proveedor: entry.proveedor,
        tipo_uso: entry.tipo_uso,
        modelo: entry.modelo ?? 'unspecified',
        cuota_usada: reservedTokens,
        tokens_usados: reservedTokens,
        solicitud: request,
        error: errorMessage.slice(0, 1000),
        exitoso: false,
      },
    });
  }

  async generateTeaching(bookTitle: string, bookAuthor: string, bookTheme?: string): Promise<string> {
    const promptSize = [bookTitle, bookAuthor, bookTheme ?? ''].join('\n');
    return this.withProviderFallback(
      'generacion_ensenanzas',
      promptSize,
      512,
      (provider, model) => provider.generateTeaching(bookTitle, bookAuthor, bookTheme, model),
      { input_characters: promptSize.length },
    );
  }

  async translate(text: string, targetLanguage: string): Promise<string> {
    return this.withProviderFallback(
      'traduccion',
      `${targetLanguage}\n${text}`,
      1024,
      (provider, model) => provider.translate(text, targetLanguage, model),
      { target_language: targetLanguage, input_characters: text.length },
    );
  }

  async regenerateTeaching(bookId: number, teachingOrder: number): Promise<string> {
    const teaching = await this.prisma.ensenanza.findFirst({
      where: { libro_id: bookId, orden: teachingOrder },
      include: { libro: true },
    });

    if (!teaching) {
      throw new NotFoundException('Teaching not found');
    }

    return this.generateTeaching(teaching.libro.titulo, teaching.libro.autor, teaching.tema ?? undefined);
  }

  async checkAndRenewProviders() {
    const now = new Date();
    const [expiredDaily, expiredQuotas] = await Promise.all([
      this.prisma.aiCatalog.findMany({
        where: { fecha_reinicio_diario: { lte: now }, activo: true },
      }),
      this.prisma.aiCatalog.findMany({
        where: { fecha_renovacion: { lte: now }, activo: true },
      }),
    ]);

    for (const entry of expiredDaily) {
      await this.prisma.aiCatalog.updateMany({
        where: { id: entry.id, fecha_reinicio_diario: { lte: now }, activo: true },
        data: {
          consumo_peticiones_diarias: 0,
          fecha_reinicio_diario: nextUtcMidnight(now),
        },
      });
    }

    for (const entry of expiredQuotas as CatalogEntry[]) {
      const nextReset = nextQuotaReset(entry.fecha_renovacion, entry.periodo_renovacion_dias, now);
      await this.prisma.aiCatalog.updateMany({
        where: { id: entry.id, fecha_renovacion: { lte: now }, activo: true },
        data: {
          consumo_tokens: 0,
          estado: 'activo',
          fecha_renovacion: nextReset,
        },
      });
    }
  }
}

function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const providerError = error as { status?: number; statusCode?: number; code?: string; message?: string };
  return providerError.status === 429 ||
    providerError.statusCode === 429 ||
    providerError.code === 'RESOURCE_EXHAUSTED' ||
    /quota|rate.?limit|resource exhausted/i.test(providerError.message ?? '');
}

function nextUtcMidnight(from: Date): Date {
  const next = new Date(from);
  next.setUTCHours(24, 0, 0, 0);
  return next;
}

function nextQuotaReset(resetAt: Date | null, periodDays: number | null, now: Date): Date | null {
  if (!periodDays || periodDays < 1) {
    return null;
  }

  let next = resetAt ? new Date(resetAt) : new Date(now);
  if (!resetAt) {
    next.setUTCDate(next.getUTCDate() + periodDays);
  }
  while (next <= now) {
    next.setUTCDate(next.getUTCDate() + periodDays);
  }
  return next;
}
