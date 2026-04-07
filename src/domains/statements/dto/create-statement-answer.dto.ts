import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { swaggerUUIDExample } from 'src/shared/constants/swagger-examples.constants';

export class CreateStatementAnswerDto {
  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsOptional()
  @IsUUID()
  signerPersonId: string;

  @ApiProperty({ type: 'string' })
  @IsString()
  number: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  fileId: string;
}
