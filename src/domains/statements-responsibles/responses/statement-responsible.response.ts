import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { PersonCompactResponse } from '../../people/responses/person.response';

export class StatementResponsibleResponse {
  @Expose()
  @ApiProperty({ type: OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: PersonCompactResponse, nullable: false })
  @Type(() => PersonCompactResponse)
  person: PersonCompactResponse;
}
