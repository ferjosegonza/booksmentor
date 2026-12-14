import { IsEmail, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateSuggestionDto {
  @IsInt()
  @Min(1)
  tipo_id!: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  libro_sugerido?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  mensaje!: string;
}

export class CreateAnonymousSuggestionDto extends CreateSuggestionDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}
