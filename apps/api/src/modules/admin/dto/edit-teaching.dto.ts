import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class EditTeachingDto {
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  newText!: string;
}

export class TeachingThemeDto {
  @IsString()
  @MaxLength(100)
  theme!: string;
}

export class GenerateTeachingDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  theme?: string;
}
