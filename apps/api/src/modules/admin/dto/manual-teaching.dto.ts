import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ManualTeachingDto {
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  text!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  theme?: string;
}
