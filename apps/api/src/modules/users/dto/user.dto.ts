import { IsIn, IsInt, IsOptional, IsString, IsTimeZone, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  @IsTimeZone()
  @MaxLength(64)
  zona_horaria?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(23)
  hora_envio?: number;
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  frecuencia_id?: number;

  @IsOptional()
  @IsIn(['in_app'])
  canal_entrega?: 'in_app';

  @IsOptional()
  @IsString()
  @IsTimeZone()
  @MaxLength(64)
  zona_horaria?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(23)
  hora_envio?: number;
}
