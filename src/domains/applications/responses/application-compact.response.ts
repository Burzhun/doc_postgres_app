import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../files/responses/file.response';
import {
  swaggerDateStringExample,
  swaggerDateTimeStringExample,
} from '../../../shared/constants/swagger-examples.constants';
import { ApplicationTypeListItemResponse } from '../../applications-types/responses/application-type-list-item.response';

export class ApplicationCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ example: swaggerDateStringExample })
  date: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  notice: string | null;

  @Expose()
  @ApiProperty({ type: () => ApplicationTypeListItemResponse })
  @Type(() => ApplicationTypeListItemResponse)
  applicationType: ApplicationTypeListItemResponse;

  @Expose()
  @ApiProperty({ type: FileResponse })
  @Type(() => FileResponse)
  file: FileResponse;

  @Expose()
  @ApiProperty({ type: FileResponse })
  @Type(() => FileResponse)
  printFormFile: FileResponse;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  flowCompletedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  updatedAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  deletedAt: Date | null;
}
