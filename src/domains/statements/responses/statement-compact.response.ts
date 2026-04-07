import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { swaggerDateTimeStringExample } from '../../../shared/constants/swagger-examples.constants';
import { EStatementStatus, StatementAnswerType } from '../entities/statement.entity';

import { StatementTypeItemResponse } from './statement-list-item.response';

export class StatementCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  number: string;

  @Expose()
  @ApiProperty({ type: StatementTypeItemResponse, nullable: false })
  @Type(() => StatementTypeItemResponse)
  type: StatementTypeItemResponse;

  @Expose()
  @ApiProperty({ enum: EStatementStatus, enumName: 'EStatementStatus' })
  status: EStatementStatus;

  @Expose()
  @ApiProperty({ enum: StatementAnswerType, enumName: 'StatementAnswerType' })
  answerType: StatementAnswerType;

  @Expose()
  @ApiProperty()
  sendOnMail: string;

  @Expose()
  @ApiProperty({ type: 'string', nullable: true })
  comment: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  startedWorkAt: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  flowCompletedAt: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  sendOnSigningAt: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  rejectReason: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  rejectedAt: string | null;
}
