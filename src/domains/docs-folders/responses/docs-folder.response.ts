import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { DepartmentResponse } from '../../departments/responses/department.response';
import { DocumentResponse } from '../../documents/responses/document.response';
import { OrganizationResponse } from '../../organizations/responses/organization.response';
import { PositionResponse } from '../../positions/responses/position.response';

export class DocsFolderResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  spaceId: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiPropertyOptional({ type: String, nullable: true })
  description: string | null;

  @Expose()
  @ApiProperty()
  organizationId: string;

  @Expose()
  @ApiProperty({ type: () => OrganizationResponse })
  @Type(() => OrganizationResponse)
  organization: OrganizationResponse;

  @Expose()
  @ApiProperty({ type: () => DocumentResponse, isArray: true })
  @Type(() => DocumentResponse)
  documents: DocumentResponse[];

  @Expose()
  @ApiProperty({ type: () => DepartmentResponse, isArray: true })
  @Type(() => DepartmentResponse)
  departments: DepartmentResponse[];

  @Expose()
  @ApiProperty({ type: () => PositionResponse, isArray: true })
  @Type(() => PositionResponse)
  positions: PositionResponse[];

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;
}
