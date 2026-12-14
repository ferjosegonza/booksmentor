import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service.js';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.prisma.usuario.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { plan: true, frecuencia: true },
    });

    if (!user || !user.password) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    const { password: _, ...result } = user;
    return result;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        role: user.role,
      },
    };
  }

  async register(email: string, password: string, nombre: string, acceptPolicy: boolean, ipAddress?: string, userAgent?: string) {
    if (!acceptPolicy) {
      throw new BadRequestException('Debe aceptar la Política de Uso para registrarse');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException('La contraseña supera el máximo permitido');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const defaultPlan = await transaction.cat_Planes.findFirst({
          where: { nombre: 'Gratuito', activo: true },
        });
        const defaultFrequency = await transaction.cat_Frecuencias.findFirst({
          where: { nombre: 'Semanal', activo: true },
        });

        if (!defaultPlan || !defaultFrequency) {
          throw new Error('Configuration error: default plan or frequency not found');
        }

        const user = await transaction.usuario.create({
          data: {
            email: normalizedEmail,
            password: hashedPassword,
            nombre: nombre.trim(),
            plan_id: defaultPlan.id,
            frecuencia_id: defaultFrequency.id,
            canal_entrega: 'in_app',
            zona_horaria: 'UTC',
            hora_envio: 9,
            role: 'usuario',
          },
          include: { plan: true, frecuencia: true },
        });

        await transaction.userLegalAcceptance.create({
          data: {
            usuario_id: user.id,
            version_politica: '1.0',
            ip_address: ipAddress,
            user_agent: userAgent,
          },
        });

        const { password: _, ...result } = user;
        return result;
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('El email ya está registrado');
      }
      throw error;
    }
  }

  async googleLogin(profile: any) {
    if (process.env.ENABLE_GOOGLE_OAUTH !== 'true') {
      throw new UnauthorizedException('Google sign-in is disabled');
    }

    const user = await this.prisma.usuario.findUnique({
      where: { google_id: profile.id },
      include: { plan: true, frecuencia: true },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Google sign-in is available only for accounts already linked to Google. Register and accept the policy first.',
      );
    }

    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        role: user.role,
      },
    };
  }
}
