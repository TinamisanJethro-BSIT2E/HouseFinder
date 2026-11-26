import { Transform } from 'class-transformer';
import { IsString, IsUrl, MaxLength } from 'class-validator';

export class CreatePropertyImageDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  imageUrl: string;
}
