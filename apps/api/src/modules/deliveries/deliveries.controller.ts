import { Controller, Get, Post, Param, UseGuards, Request } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../../common/auth/roles.decorator.js';
import { RolesGuard } from '../../common/auth/roles.guard.js';

@Controller('deliveries')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DeliveriesController {
  constructor(private deliveriesService: DeliveriesService) {}

  @Get('history')
  getDeliveryHistory(@Request() req: any) {
    return this.deliveriesService.getDeliveryHistory(req.user.id);
  }

  @Post('reschedule-all')
  @Roles('administrador')
  rescheduleAllDeliveries() {
    return this.deliveriesService.rescheduleAllDeliveries();
  }

  @Post(':subscriptionId/process-now')
  processDeliveryNow(@Request() req: any, @Param('subscriptionId') subscriptionId: string) {
    return this.deliveriesService.processDeliveryNow(req.user.id, parseInt(subscriptionId));
  }
}
