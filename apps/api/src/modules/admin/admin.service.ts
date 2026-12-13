import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import { BooksService } from '../books/books.service.js';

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
        data: { estado: 'aprobado' },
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

    return this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        estado: 'rechazado',
      },
    });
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
    return this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        texto_original: newTeachingText,
        estado: 'generado_por_ia_pendiente_revision',
        version: { increment: 1 },
        fecha_generacion: new Date(),
      },
    });
  }

  async editTeaching(teachingId: number, adminId: number, newText: string) {
    await this.checkAdminRole(adminId);

    const teaching = await this.prisma.ensenanza.findUnique({
      where: { id: teachingId },
    });

    if (!teaching) {
      throw new NotFoundException('Teaching not found');
    }

    return this.prisma.ensenanza.update({
      where: { id: teachingId },
      data: {
        texto_original: newText,
        estado: 'aprobado',
        fecha_aprobacion: new Date(),
        aprobado_por: adminId,
        version: { increment: 1 },
      },
    });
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

  async updateAiProvider(id: number, data: any, adminId: number) {
    await this.checkAdminRole(adminId);
    return this.prisma.aiCatalog.update({
      where: { id },
      data,
    });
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
      this.prisma.suscripcion.count({ where: { estado_id: 1, activo: true } }),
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
