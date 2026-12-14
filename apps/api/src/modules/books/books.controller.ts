import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, ParseIntPipe } from '@nestjs/common';
import { BooksService } from './books.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../../common/auth/roles.decorator.js';
import { RolesGuard } from '../../common/auth/roles.guard.js';
import { AddBookTagDto, CreateBookFromGoogleDto } from './dto/books.dto.js';

@Controller('books')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BooksController {
  constructor(private booksService: BooksService) {}

  @Get('search')
  searchBooks(@Query('q') query: string) {
    return this.booksService.searchBooks(query);
  }

  @Post('create-from-google')
  createBookFromGoogle(@Body() body: CreateBookFromGoogleDto) {
    return this.booksService.createBookFromGoogle(body.googleBooksId);
  }

  @Get(':id')
  getBookById(@Param('id', ParseIntPipe) id: number) {
    return this.booksService.getBookById(id);
  }

  @Post(':id/tags')
  @Roles('administrador')
  addTagToBook(@Param('id', ParseIntPipe) id: number, @Body() body: AddBookTagDto) {
    return this.booksService.addTagToBook(id, body.tagId);
  }

  @Delete(':id/tags/:tagId')
  @Roles('administrador')
  removeTagFromBook(
    @Param('id', ParseIntPipe) id: number,
    @Param('tagId', ParseIntPipe) tagId: number,
  ) {
    return this.booksService.removeTagFromBook(id, tagId);
  }
}
