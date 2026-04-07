import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsNotEmpty, IsString, IsUUID, ValidateNested } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { FileBufferResponse } from '../../../shared/dto/file-buffer.dto';
import { CompactTemplateFieldDto } from '../../template-fields/dto/template-field.dto';
import { StatementAnswerType } from '../entities/statement.entity';

export class CreateSignedStatementDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  employeeId: string;

  @ApiProperty({ type: FileBufferResponse })
  @ValidateNested()
  @Type(() => FileBufferResponse)
  fileBuffer: FileBufferResponse;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  statementTypeId: string;

  @ApiProperty()
  @IsUUID()
  processId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  code: string;

  @ApiProperty({ type: CompactTemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => CompactTemplateFieldDto)
  @IsArray()
  templateFields: CompactTemplateFieldDto[];

  @ApiProperty({ enum: StatementAnswerType, enumName: 'EStatementAnswerType' })
  @IsEnum(StatementAnswerType)
  answerType: StatementAnswerType;

  @ApiProperty({ type: 'string', nullable: true })
  @IsString()
  @IsNullable()
  comment: string | null;
}
