import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateSubscriptionDto, UpdateSubscriptionLanguagesDto } from './dto/subscriptions.dto.js';

@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
  constructor(private subscriptionsService: SubscriptionsService) {}

  @Get('languages')
  getAvailableLanguages() {
    return this.subscriptionsService.getAvailableLanguages();
  }

  @Post()
  createSubscription(@Request() req: any, @Body() body: CreateSubscriptionDto) {
    return this.subscriptionsService.createSubscription(req.user.id, body.bookId, body.idiomaIds);
  }

  @Get()
  getSubscriptions(@Request() req: any) {
    return this.subscriptionsService.getSubscriptions(req.user.id);
  }

  @Get(':id')
  getSubscriptionById(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.getSubscriptionById(req.user.id, id);
  }

  @Put(':id/pause')
  pauseSubscription(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.pauseSubscription(req.user.id, id);
  }

  @Put(':id/resume')
  resumeSubscription(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.resumeSubscription(req.user.id, id);
  }

  @Delete(':id')
  cancelSubscription(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.cancelSubscription(req.user.id, id);
  }

  @Put(':id/languages')
  updateSubscriptionLanguages(@Request() req: any, @Param('id', ParseIntPipe) id: number, @Body() body: UpdateSubscriptionLanguagesDto) {
    return this.subscriptionsService.updateSubscriptionLanguages(req.user.id, id, body.idiomaIds);
  }

  @Get(':id/next-teaching')
  getNextTeaching(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.getNextTeaching(req.user.id, id);
  }
}
