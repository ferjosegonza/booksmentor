import { ArrayMinSize, ArrayUnique, IsArray, IsInt, Min } from 'class-validator';

export class CreateSubscriptionDto {
  @IsInt()
  @Min(1)
  bookId!: number;

  @IsArray()
  @ArrayUnique()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  @Min(1, { each: true })
  idiomaIds!: number[];
}

export class UpdateSubscriptionLanguagesDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  idiomaIds!: number[];
}
