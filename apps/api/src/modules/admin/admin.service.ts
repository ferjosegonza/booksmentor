import { BadRequestException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import { BooksService } from '../books/books.service.js';
import type { Prisma } from '../../generated/prisma/client.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private aiService: AiService,
    private booksService: BooksService,
  ) {}

  private async checkAdminRole(userId: number) {
    const user = await this.prisma.usuario.findUnique({
      where: { id: userId },
    });

    if (!user || user.role !== 'administrador') {
      throw new ForbiddenException('Admin access required');
    }
  }

  // Teaching Review and Approval
  async getPendingTeachings() {
    return this.prisma.ensenanza.findMany({
      where: { estado: 'generado_por_ia_pendiente_revision' },
      include: {
        libro: {
          include: { idioma_original: true },
        },
      },
      orderBy: { creado_en: 'asc' },
    });
  }

  async getPendingBooks() {
    return this.prisma.libro.findMany({
      where: {
        activo: true,
        estado: 'borrador_ia_pendiente_revision',
        ensenanzas: { none: {} },
      },
      select: { id: true, titulo: true, autor: true, creado_en: true },
      orderBy: { creado_en: 'asc' },
    });
  }

  async generateTeaching(bookId: number, adminId: number, theme?: string) {
    await this.checkAdminRole(adminId);
    const book = await this.prisma.libro.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    const text = await this.aiService.generateTeaching(book.titulo, book.autor, theme);
    return this.prisma.$transaction(async (transaction) => {
      const lastTeaching = await transaction.ensenanza.findFirst({
        where: { libro_id: bookId },
        orderBy: { orden: 'desc' },
        select: { orden: true },
      });
      const teaching = await transaction.ensenanza.create({
        data: {
          libro_id: bookId,
          orden: (lastTeaching?.orden ?? 0) + 1,
          texto_original: text,
          tema: theme,
          estado: 'generado_por_ia_pendiente_revision',
          fecha_generacion: new Date(),
        },
      });
      await transaction.libro.update({
        where: { id: bookId },
        data: {
          cantidad_ensenanzas: { increment: 1 },
          estado: 'borrador_ia_pendiente_revision',
        },
      });
      return teaching;
    });
  }

  async createManualTeaching(bookId: number, adminId: number, text: string, theme?: string) {
    await this.checkAdminRole(adminId);
    if (!text.trim()) {
      throw new BadRequestException('Teaching text cannot be empty');
    }
    const book = await this.prisma.libro.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    return this.prisma.$transaction(async (transaction) => {
      const lastTeaching = await transaction.ensenanza.findFirst({
        where: { libro_id: bookId },
        orderBy: { orden: 'desc' },
        select: { orden: true },
      });
      const teaching = await transaction.ensenanza.create({
        data: {
          libro_id: bookId,
          orden: (lastTeaching?.orden ?? 0) + 1,
          texto_original: text.trim(),
          tema: theme?.trim() || null,
          estado: 'generado_por_ia_pendiente_revision',
        },
      });
      await transaction.libro.update({
        where: { id: bookId },
        data: {
          cantidad_ensenanzas: { increment: 1 },
          estado: 'borrador_ia_pendiente_revision',
        },
      });
      return teaching;
    });
  }

  async approveTeaching(teachingId: number, adminId: number) {
    await this.checkAdminRole(adminId);

    const teaching = await this.prisma.ensenanza.findUnique({
      where: { id: teachingId },
      include: { libro: true },
    });

    if (!teaching) {
      throw new NotFoundException('Teaching not found');
    }

    // Update teaching status
    const updatedTeaching = await this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        estado: 'aprobado',
        fecha_aprobacion: new Date(),
        aprobado_por: adminId,
      },
    });

    // Check if all teachings for this book are approved
    const allTeachings = await this.prisma.ensenanza.findMany({
      where: { libro_id: teaching.libro_id },
    });

    const allApproved = allTeachings.every(t => t.estado === 'aprobado');

    if (allApproved) {
      await this.prisma.libro.update({
        where: { id: teaching.libro_id },
        data: {
          estado: 'aprobado',
          cantidad_ensenanzas: allTeachings.length,
        },
      });
    }

    return updatedTeaching;
  }

  async rejectTeaching(teachingId: number, adminId: number, reason?: string) {
    await this.checkAdminRole(adminId);

    const teaching = await this.prisma.ensenanza.findUnique({
      where: { id: teachingId },
    });

    if (!teaching) {
      throw new NotFoundException('Teaching not found');
    }

    const updatedTeaching = await this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        estado: 'rechazado',
      },
    });
    await this.prisma.libro.update({
      where: { id: teaching.libro_id },
      data: { estado: 'borrador_ia_pendiente_revision' },
    });
    return updatedTeaching;
  }

  async regenerateTeaching(teachingId: number, adminId: number) {
    await this.checkAdminRole(adminId);

    const teaching = await this.prisma.ensenanza.findUnique({
      where: { id: teachingId },
      include: { libro: true },
    });

    if (!teaching) {
      throw new NotFoundException('Teaching not found');
    }

    // Generate new teaching
    const newTeachingText = await this.aiService.generateTeaching(
      teaching.libro.titulo,
      teaching.libro.autor,
      teaching.tema || undefined,
    );

    // Update teaching
    const updatedTeaching = await this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        texto_original: newTeachingText,
        estado: 'generado_por_ia_pendiente_revision',
        version: { increment: 1 },
        fecha_generacion: new Date(),
      },
    });
    await this.prisma.libro.update({
      where: { id: teaching.libro_id },
      data: { estado: 'borrador_ia_pendiente_revision' },
    });
    return updatedTeaching;
  }

  async editTeaching(teachingId: number, adminId: number, newText: string) {
    await this.checkAdminRole(adminId);
    if (!newText.trim()) {
      throw new BadRequestException('Teaching text cannot be empty');
    }

    const teaching = await this.prisma.ensenanza.findUnique({
      where: { id: teachingId },
    });

    if (!teaching) {
      throw new NotFoundException('Teaching not found');
    }

    const updatedTeaching = await this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        texto_original: newText.trim(),
        estado: 'aprobado',
        fecha_aprobacion: new Date(),
        aprobado_por: adminId,
        version: { increment: 1 },
      },
    });
    const allTeachings = await this.prisma.ensenanza.findMany({
      where: { libro_id: teaching.libro_id },
    });
    if (allTeachings.every((item) => item.id === teachingId || item.estado === 'aprobado')) {
      await this.prisma.libro.update({
        where: { id: teaching.libro_id },
        data: { estado: 'aprobado' },
      });
    }
    return updatedTeaching;
  }

  // Catalog Management
  async getAllCatalogs() {
    const [planes, idiomas, frecuencias, estadosSuscripcion, estadosEnvio, tags, tiposSugerencia] = await Promise.all([
      this.prisma.cat_Planes.findMany(),
      this.prisma.cat_Idiomas.findMany(),
      this.prisma.cat_Frecuencias.findMany(),
      this.prisma.cat_Estados_Suscripcion.findMany(),
      this.prisma.cat_Estados_Envio.findMany(),
      this.prisma.cat_Tags.findMany(),
      this.prisma.cat_Tipos_Sugerencia.findMany(),
    ]);

    return {
      planes,
      idiomas,
      frecuencias,
      estadosSuscripcion,
      estadosEnvio,
      tags,
      tiposSugerencia,
    };
  }

  async updateCatalogItem(catalog: string, id: number, data: any, adminId: number) {
    await this.checkAdminRole(adminId);

    const catalogDelegates: Record<string, any> = {
      planes: this.prisma.cat_Planes,
      idiomas: this.prisma.cat_Idiomas,
      frecuencias: this.prisma.cat_Frecuencias,
      estadosSuscripcion: this.prisma.cat_Estados_Suscripcion,
      estadosEnvio: this.prisma.cat_Estados_Envio,
      tags: this.prisma.cat_Tags,
      tiposSugerencia: this.prisma.cat_Tipos_Sugerencia,
    };

    const catalogDelegate = catalogDelegates[catalog];
    if (!catalogDelegate) {
      throw new NotFoundException('Catalog not found');
    }

    return catalogDelegate.update({
      where: { id },
      data,
    });
  }

  // Provider Management
  async getProviderStatus() {
    const [aiProviders, emailProviders, paymentProviders] = await Promise.all([
      this.prisma.aiCatalog.findMany(),
      this.prisma.emailCatalog.findMany(),
      this.prisma.paymentProviders.findMany(),
    ]);

    return {
      ai: aiProviders,
      email: emailProviders,
      payments: paymentProviders,
    };
  }

  async updateAiProvider(id: number, data: unknown, adminId: number) {
    await this.checkAdminRole(adminId);
    if (!isRecord(data)) {
      throw new BadRequestException('Invalid AI provider update');
    }
    const allowedFields = new Set([
      'modelo',
      'limite_tokens',
      'limite_peticiones_diarias',
      'prioridad',
      'estado',
      'activo',
      'fecha_renovacion',
      'fecha_reinicio_diario',
      'periodo_renovacion_dias',
    ]);
    if (Object.keys(data).some((field) => !allowedFields.has(field))) {
      throw new BadRequestException('Unsupported AI catalog fields');
    }

    const updateData: Prisma.AiCatalogUpdateInput = {};
    if ('modelo' in data) {
      if (data.modelo !== null && (typeof data.modelo !== 'string' || !data.modelo.trim())) {
        throw new BadRequestException('modelo must be a non-empty string or null');
      }
      updateData.modelo = data.modelo;
    }

    const validatePositiveInteger = (value: unknown, field: string, nullable: boolean) => {
      if (nullable && value === null) {
        return null;
      }
      if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
        throw new BadRequestException(`${field} must be a positive integer${nullable ? ' or null' : ''}`);
      }
      return value;
    };
    if ('limite_tokens' in data) {
      updateData.limite_tokens = validatePositiveInteger(data.limite_tokens, 'limite_tokens', true);
    }
    if ('limite_peticiones_diarias' in data) {
      updateData.limite_peticiones_diarias = validatePositiveInteger(
        data.limite_peticiones_diarias,
        'limite_peticiones_diarias',
        true,
      );
    }
    if ('prioridad' in data) {
      const priority = validatePositiveInteger(data.prioridad, 'prioridad', false);
      if (priority === null) {
        throw new BadRequestException('prioridad must be a positive integer');
      }
      updateData.prioridad = priority;
    }
    if ('periodo_renovacion_dias' in data) {
      updateData.periodo_renovacion_dias = validatePositiveInteger(
        data.periodo_renovacion_dias,
        'periodo_renovacion_dias',
        true,
      );
    }
    if ('activo' in data) {
      if (typeof data.activo !== 'boolean') {
        throw new BadRequestException('activo must be a boolean');
      }
      updateData.activo = data.activo;
    }
    if ('estado' in data) {
      if (
        typeof data.estado !== 'string' ||
        !['activo', 'agotado', 'inactivo'].includes(data.estado)
      ) {
        throw new BadRequestException('Invalid AI provider state');
      }
      updateData.estado = data.estado;
    }

    const parseOptionalDate = (value: unknown, field: string) => {
      if (value === null) {
        return null;
      }
      if (typeof value === 'string') {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
          throw new BadRequestException(`${field} must be a valid ISO date`);
        }
        return date;
      }
      throw new BadRequestException(`${field} must be a valid ISO date or null`);
    };
    if ('fecha_renovacion' in data) {
      updateData.fecha_renovacion = parseOptionalDate(data.fecha_renovacion, 'fecha_renovacion');
    }
    if ('fecha_reinicio_diario' in data) {
      updateData.fecha_reinicio_diario = parseOptionalDate(
        data.fecha_reinicio_diario,
        'fecha_reinicio_diario',
      );
    }

    if (updateData.activo === true) {
      const current = await this.prisma.aiCatalog.findUnique({ where: { id } });
      const configuration = { ...current, ...updateData };
      if (
        typeof configuration.proveedor !== 'string' ||
        process.env.ENABLE_CLOUD_AI !== 'true' ||
        !configuration.modelo ||
        !this.isProviderConfigured(configuration.proveedor) ||
        typeof configuration.limite_tokens !== 'number' ||
        !Number.isInteger(configuration.limite_tokens) ||
        configuration.limite_tokens <= 0 ||
        typeof configuration.limite_peticiones_diarias !== 'number' ||
        !Number.isInteger(configuration.limite_peticiones_diarias) ||
        configuration.limite_peticiones_diarias <= 0
      ) {
        throw new BadRequestException(
          'Enable cloud AI explicitly and configure a model and positive quotas before activation',
        );
      }
    }

    return this.prisma.aiCatalog.update({
      where: { id },
      data: updateData,
    });
  }

  private isProviderConfigured(provider: string) {
    switch (provider) {
      case 'gemini':
        return Boolean(process.env.GEMINI_API_KEY);
      case 'groq':
        return Boolean(process.env.GROQ_API_KEY);
      case 'huggingface':
        return Boolean(process.env.HUGGINGFACE_API_KEY);
      default:
        return false;
    }
  }

  async updateEmailProvider(id: number, data: any, adminId: number) {
    await this.checkAdminRole(adminId);
    return this.prisma.emailCatalog.update({
      where: { id },
      data,
    });
  }

  async updatePaymentProvider(id: number, data: any, adminId: number) {
    await this.checkAdminRole(adminId);
    return this.prisma.paymentProviders.update({
      where: { id },
      data,
    });
  }

  // Dashboard Stats
  async getDashboardStats() {
    const [
      totalUsers,
      activeUsers,
      totalBooks,
      approvedBooks,
      pendingTeachings,
      totalSubscriptions,
      activeSubscriptions,
      todayDeliveries,
      aiUsage,
      emailUsage,
    ] = await Promise.all([
      this.prisma.usuario.count(),
      this.prisma.usuario.count({ where: { activo: true } }),
      this.prisma.libro.count(),
      this.prisma.libro.count({ where: { estado: 'aprobado' } }),
      this.prisma.ensenanza.count({ where: { estado: 'generado_por_ia_pendiente_revision' } }),
      this.prisma.suscripcion.count(),
      this.prisma.suscripcion.count({ where: { estado: { slug: 'activo' }, activo: true } }),
      this.prisma.historial_Envios.count({
        where: {
          fecha_envio: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      this.prisma.auditoria_IA.aggregate({
        _sum: { cuota_usada: true },
      }),
      this.prisma.emailCatalog.aggregate({
        _sum: { consumo_mensual: true },
      }),
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
      },
      books: {
        total: totalBooks,
        approved: approvedBooks,
      },
      teachings: {
        pending: pendingTeachings,
      },
      subscriptions: {
        total: totalSubscriptions,
        active: activeSubscriptions,
      },
      deliveries: {
        today: todayDeliveries,
      },
      usage: {
        ai: aiUsage._sum.cuota_usada || 0,
        email: emailUsage._sum.consumo_mensual || 0,
      },
    };
  }

  // User Management
  async getAllUsers() {
    return this.prisma.usuario.findMany({
      omit: { password: true },
      include: {
        plan: true,
        frecuencia: true,
      },
      orderBy: { fecha_registro: 'desc' },
    });
  }

  async updateUserRole(userId: number, role: string, adminId: number) {
    await this.checkAdminRole(adminId);
    if (!['usuario', 'administrador'].includes(role)) {
      throw new ForbiddenException('Invalid user role');
    }

    return this.prisma.usuario.update({
      where: { id: userId },
      data: { role },
    });
  }

  async updateUserPlan(userId: number, planId: number, adminId: number) {
    await this.checkAdminRole(adminId);
    return this.prisma.usuario.update({
      where: { id: userId },
      data: { plan_id: planId },
      include: { plan: true },
    });
  }

  async deactivateUser(userId: number, adminId: number) {
    await this.checkAdminRole(adminId);
    return this.prisma.usuario.update({
      where: { id: userId },
      data: { activo: false },
    });
  }
}
