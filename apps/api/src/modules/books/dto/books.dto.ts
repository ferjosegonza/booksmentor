import { IsInt, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateBookFromGoogleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  googleBooksId!: string;
}

export class AddBookTagDto {
  @IsInt()
  @Min(1)
  tagId!: number;
}
