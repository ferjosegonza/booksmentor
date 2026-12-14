import { Controller, Get, Post, Put, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../../common/auth/roles.decorator.js';
import { RolesGuard } from '../../common/auth/roles.guard.js';
import { ManualTeachingDto } from './dto/manual-teaching.dto.js';
import { EditTeachingDto, GenerateTeachingDto } from './dto/edit-teaching.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrador')
export class AdminController {
  constructor(private adminService: AdminService) {}

  // Teaching Review
  @Get('teachings/pending')
  getPendingTeachings() {
    return this.adminService.getPendingTeachings();
  }

  @Post('books/:id/generate-teaching')
  generateTeaching(@Param('id', ParseIntPipe) id: number, @Request() req: any, @Body() body: GenerateTeachingDto) {
    return this.adminService.generateTeaching(id, req.user.id, body?.theme);
  }

  @Post('books/:id/teachings')
  createManualTeaching(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
    @Body() body: ManualTeachingDto,
  ) {
    return this.adminService.createManualTeaching(
      id,
      req.user.id,
      body.text,
      body.theme,
    );
  }

  @Get('books/pending')
  getPendingBooks() {
    return this.adminService.getPendingBooks();
  }

  @Put('teachings/:id/approve')
  approveTeaching(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.adminService.approveTeaching(id, req.user.id);
  }

  @Put('teachings/:id/reject')
  rejectTeaching(@Param('id', ParseIntPipe) id: number, @Request() req: any, @Body() body?: { reason?: string }) {
    return this.adminService.rejectTeaching(id, req.user.id, body?.reason);
  }

  @Post('teachings/:id/regenerate')
  regenerateTeaching(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.adminService.regenerateTeaching(id, req.user.id);
  }

  @Put('teachings/:id/edit')
  editTeaching(@Param('id', ParseIntPipe) id: number, @Request() req: any, @Body() body: EditTeachingDto) {
    return this.adminService.editTeaching(id, req.user.id, body.newText);
  }

  // Catalog Management
  @Get('catalogs')
  getAllCatalogs() {
    return this.adminService.getAllCatalogs();
  }

  @Put('catalogs/:catalog/:id')
  updateCatalogItem(@Param('catalog') catalog: string, @Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return this.adminService.updateCatalogItem(catalog, id, body, req.user.id);
  }

  // Provider Management
  @Get('providers/status')
  getProviderStatus() {
    return this.adminService.getProviderStatus();
  }

  @Put('providers/ai/:id')
  updateAiProvider(@Param('id', ParseIntPipe) id: number, @Body() body: unknown, @Request() req: any) {
    return this.adminService.updateAiProvider(id, body, req.user.id);
  }

  @Put('providers/email/:id')
  updateEmailProvider(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return this.adminService.updateEmailProvider(id, body, req.user.id);
  }

  @Put('providers/payment/:id')
  updatePaymentProvider(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return this.adminService.updatePaymentProvider(id, body, req.user.id);
  }

  // Dashboard
  @Get('dashboard')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  // User Management
  @Get('users')
  getAllUsers() {
    return this.adminService.getAllUsers();
  }

  @Put('users/:id/role')
  updateUserRole(@Param('id', ParseIntPipe) id: number, @Body() body: { role: string }, @Request() req: any) {
    return this.adminService.updateUserRole(id, body.role, req.user.id);
  }

  @Put('users/:id/plan')
  updateUserPlan(@Param('id', ParseIntPipe) id: number, @Body() body: { planId: number }, @Request() req: any) {
    return this.adminService.updateUserPlan(id, body.planId, req.user.id);
  }

  @Put('users/:id/deactivate')
  deactivateUser(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.adminService.deactivateUser(id, req.user.id);
  }
}
