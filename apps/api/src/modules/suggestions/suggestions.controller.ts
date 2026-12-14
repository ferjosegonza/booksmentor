import { Controller, Get, Post, Put, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { SuggestionsService } from './suggestions.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../../common/auth/roles.decorator.js';
import { RolesGuard } from '../../common/auth/roles.guard.js';
import { CreateAnonymousSuggestionDto, CreateSuggestionDto } from './dto/suggestion.dto.js';

@Controller('suggestions')
export class SuggestionsController {
  constructor(private suggestionsService: SuggestionsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  createSuggestion(@Request() req: any, @Body() body: CreateSuggestionDto) {
    return this.suggestionsService.createSuggestion({
      ...body,
      usuario_id: req.user.id,
      email: req.user.email,
    });
  }

  @Post('anonymous')
  createAnonymousSuggestion(@Body() body: CreateAnonymousSuggestionDto) {
    return this.suggestionsService.createSuggestion(body);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  getSuggestions(@Request() req: any) {
    return this.suggestionsService.getSuggestions(req.user.id);
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('administrador')
  getAllSuggestions() {
    return this.suggestionsService.getSuggestions();
  }

  @Get('types')
  getSuggestionTypes() {
    return this.suggestionsService.getSuggestionTypes();
  }

  @Get('unread')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('administrador')
  getUnreadSuggestions() {
    return this.suggestionsService.getUnreadSuggestions();
  }

  @Get('unattended')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('administrador')
  getUnattendedSuggestions() {
    return this.suggestionsService.getUnattendedSuggestions();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  getSuggestionById(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.suggestionsService.getSuggestionById(
      id,
      req.user.role === 'administrador' ? undefined : req.user.id,
    );
  }

  @Put(':id/read')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('administrador')
  markAsRead(@Param('id', ParseIntPipe) id: number) {
    return this.suggestionsService.markAsRead(id);
  }

  @Put(':id/attend')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('administrador')
  markAsAttended(@Param('id', ParseIntPipe) id: number, @Body() body: { respuesta: string }) {
    return this.suggestionsService.markAsAttended(id, body.respuesta);
  }
}
