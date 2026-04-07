import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { swaggerUUIDExample } from 'src/shared/constants/swagger-examples.constants';

export class CreateStatementResponsibleDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  organizationId: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  personId: string;
}
