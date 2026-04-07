import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsOptional } from 'class-validator';

import { ApplicationCompactResponse } from '../../applications/responses/application-compact.response';
import { CompactDocumentResponse } from '../../documents/responses/document-compact.response';
import { StatementCompactResponse } from '../../statements/responses/statement-compact.response';
import { RelationType } from '../relations.constants';

export class RelatedEntityResponse {
  @Expose()
  @ApiProperty({ enum: RelationType, enumName: 'ERelationType' })
  type: RelationType;

  @Expose()
  @ApiPropertyOptional({ type: () => CompactDocumentResponse })
  @Type(() => CompactDocumentResponse)
  @IsOptional()
  document?: CompactDocumentResponse;

  @Expose()
  @ApiPropertyOptional({ type: () => ApplicationCompactResponse })
  @Type(() => ApplicationCompactResponse)
  @IsOptional()
  application?: ApplicationCompactResponse;

  @Expose()
  @ApiPropertyOptional({ type: () => StatementCompactResponse })
  @Type(() => StatementCompactResponse)
  @IsOptional()
  statement?: StatementCompactResponse;
}
