import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.usuario.findUnique({
      where: { email },
      omit: { password: true },
      include: { plan: true, frecuencia: true },
    });
  }

  async findById(id: number) {
    return this.prisma.usuario.findUnique({
      where: { id },
      omit: { password: true },
      include: { plan: true, frecuencia: true },
    });
  }

  async updateProfile(userId: number, data: { nombre?: string; zona_horaria?: string; hora_envio?: number }) {
    this.validateTimeZone(data.zona_horaria);
    return this.prisma.usuario.update({
      where: { id: userId },
      data: {
        ...(data.nombre !== undefined ? { nombre: data.nombre.trim() } : {}),
        ...(data.zona_horaria !== undefined ? { zona_horaria: data.zona_horaria } : {}),
        ...(data.hora_envio !== undefined ? { hora_envio: data.hora_envio } : {}),
      },
      omit: { password: true },
      include: { plan: true, frecuencia: true },
    });
  }

  async updatePreferences(
    userId: number,
    data: {
      frecuencia_id?: number;
      canal_entrega?: string;
      zona_horaria?: string;
      hora_envio?: number;
    },
  ) {
    this.validateTimeZone(data.zona_horaria);
    if (data.canal_entrega && data.canal_entrega !== 'in_app') {
      throw new BadRequestException('Only in-app delivery is enabled');
    }

    return this.prisma.usuario.update({
      where: { id: userId },
      data: {
        ...(data.frecuencia_id !== undefined ? { frecuencia_id: data.frecuencia_id } : {}),
        ...(data.canal_entrega !== undefined ? { canal_entrega: data.canal_entrega } : {}),
        ...(data.zona_horaria !== undefined ? { zona_horaria: data.zona_horaria } : {}),
        ...(data.hora_envio !== undefined ? { hora_envio: data.hora_envio } : {}),
      },
      omit: { password: true },
      include: { plan: true, frecuencia: true },
    });
  }

  private validateTimeZone(timeZone?: string) {
    if (!timeZone) return;
    try {
      new Intl.DateTimeFormat('en-US', { timeZone });
    } catch {
      throw new BadRequestException('Invalid time zone');
    }
  }

  async getSubscriptionLimits(userId: number) {
    const user = await this.prisma.usuario.findUnique({
      where: { id: userId },
      include: { plan: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const activeState = await this.prisma.cat_Estados_Suscripcion.findUnique({
      where: { slug: 'activo' },
    });
    if (!activeState) {
      throw new NotFoundException('Active subscription state is not configured');
    }

    const activeSubscriptions = await this.prisma.suscripcion.count({
      where: {
        usuario_id: userId,
        estado_id: activeState.id,
        activo: true,
      },
    });

    return {
      max_libros: user.plan.max_libros,
      max_idiomas: user.plan.max_idiomas,
      permite_audio: user.plan.permite_audio,
      current_libros: activeSubscriptions,
      can_add_more: activeSubscriptions < user.plan.max_libros,
    };
  }
}
