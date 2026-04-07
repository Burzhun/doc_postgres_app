import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class PoaCreateResponse {
  @ApiProperty({ type: Boolean })
  @Expose()
  success: boolean;

  @ApiPropertyOptional({ type: String, isArray: true })
  @Expose()
  @Type(() => String)
  errors?: string[];

  @ApiPropertyOptional({ type: String })
  @Expose()
  errorTitle?: string;
}
