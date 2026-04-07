import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsBoolean, IsDateString } from 'class-validator';

import { PoaStatus } from '../entities/poa.entity';

export enum PoaCurrentStage {
  QueuedToSendToRegistry = 'QueuedToSendToRegistry',
  SentToRegistry = 'SentToRegistry',
  RejectedByRegistry = 'RejectedByRegistry',
}

class PoaFullName {
  @ApiProperty({ type: String })
  @Expose()
  name: string;

  @ApiProperty({ type: String })
  @Expose()
  patronymic: string;

  @ApiProperty({ type: String })
  @Expose()
  surname: string;
}

class PoaIdentityDocument {
  @ApiPropertyOptional({ type: String })
  @Expose()
  dateOfIssue: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  issuerName: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  numberSeries: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  issuerCode: string;
}

class PoaAddressResponse {
  @ApiProperty({ type: String })
  @Expose()
  value: string;

  @ApiProperty({ type: String })
  @Expose()
  regionCode: string;
}

class PoaPrivatePerson {
  @ApiPropertyOptional({ type: PoaAddressResponse })
  @Type(() => PoaAddressResponse)
  @Expose()
  address?: PoaAddressResponse;

  @ApiPropertyOptional({ type: String })
  @Expose()
  birthDate: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  birthPlace: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  citizenshipCountry: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  citizenshipType: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  gender: string;

  @ApiProperty({ type: String })
  @Expose()
  inn: string;

  @ApiProperty({ type: String })
  @Expose()
  snils: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  ogrnip: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  name: string;

  @ApiProperty({ type: String })
  @Expose()
  position: string;

  @ApiProperty({ type: PoaFullName })
  @Type(() => PoaFullName)
  @Expose()
  fullName: PoaFullName;

  @ApiProperty({ type: PoaIdentityDocument })
  @Type(() => PoaIdentityDocument)
  @Expose()
  identityDocument: PoaIdentityDocument;
}

class PoaExecutiveBodyResponse {
  @ApiProperty({ type: String })
  @Expose()
  soleExecutiveBodyType: string;

  @ApiProperty({ type: PoaPrivatePerson })
  @Type(() => PoaPrivatePerson)
  @Expose()
  privatePerson: PoaPrivatePerson;
}

class PoaRusOrganizationResponse {
  @ApiProperty({ type: String })
  @Expose()
  inn: string;

  @ApiProperty({ type: String })
  @Expose()
  kpp: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  ogrnip: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  ogrn: string;

  @ApiPropertyOptional({ type: String })
  @Expose()
  name: string;

  @ApiPropertyOptional({ type: PoaAddressResponse })
  @Type(() => PoaAddressResponse)
  @Expose()
  address?: PoaAddressResponse;

  @ApiPropertyOptional({ type: Boolean })
  @Expose()
  @IsBoolean()
  hasSoleExecutiveIndividualEntrepreneur?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @Expose()
  @IsBoolean()
  hasSoleExecutiveManagingOrganization?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @Expose()
  @IsBoolean()
  hasSoleExecutivePrivatePerson?: boolean;

  @Expose()
  @ApiProperty({ type: PoaExecutiveBodyResponse, isArray: true })
  @Type(() => PoaExecutiveBodyResponse)
  soleExecutiveBodies: PoaExecutiveBodyResponse[];
}

class PoaPrincipalResponse {
  @ApiProperty({ type: String })
  @Expose()
  principalType: string;

  @ApiPropertyOptional({ type: PoaPrivatePerson })
  @Type(() => PoaPrivatePerson)
  @Expose()
  individualEntrepreneur?: PoaPrivatePerson;

  @ApiPropertyOptional({ type: PoaRusOrganizationResponse })
  @Type(() => PoaRusOrganizationResponse)
  @Expose()
  rusOrganization?: PoaRusOrganizationResponse;
}

class PoaRepresentativeResponse {
  @ApiProperty({ type: String })
  @Expose()
  representativeType: string;

  @ApiProperty({ type: PoaPrivatePerson })
  @Type(() => PoaPrivatePerson)
  @Expose()
  privatePerson: PoaPrivatePerson;
}

class PoaEmpowermentResponse {
  @ApiProperty({ type: String })
  @Expose()
  description: string;

  @ApiProperty({ type: Boolean })
  @Expose()
  isJointPowers: boolean;

  @ApiProperty({ type: Boolean })
  @Expose()
  isLosingEmpowerment: boolean;

  @ApiProperty({ type: Boolean })
  @Expose()
  isMachineReadable: boolean;

  @ApiProperty({ type: Boolean })
  @Expose()
  machineReadableEmpowermentList: boolean;
}

class PoaDataResponse {
  @ApiProperty({ type: String })
  @Expose()
  internalPoaNumber: string;

  @ApiProperty({ type: Boolean })
  @Expose()
  flagFns: boolean;

  @ApiProperty({ type: Boolean })
  @Expose()
  isTransfer: boolean;

  @ApiProperty({ type: String })
  @IsDateString()
  @Expose()
  startDate: Date;

  @ApiProperty({ type: String })
  @IsDateString()
  @Expose()
  endDate: Date;

  @ApiProperty({ type: PoaEmpowermentResponse })
  @Type(() => PoaEmpowermentResponse)
  @Expose()
  empowerment: PoaEmpowermentResponse;

  @Expose()
  @ApiProperty({ type: PoaPrincipalResponse, isArray: true })
  @Type(() => PoaPrincipalResponse)
  principals: PoaPrincipalResponse[];

  @Expose()
  @ApiProperty({ type: PoaRepresentativeResponse, isArray: true })
  @Type(() => PoaRepresentativeResponse)
  representatives: PoaRepresentativeResponse[];

  @ApiProperty({ enum: PoaCurrentStage, enumName: 'EPoaCurrentStage' })
  @Expose()
  currentStage: PoaCurrentStage;

  @ApiProperty({ enum: PoaStatus, enumName: 'EPoaStatus' })
  @Expose()
  status?: PoaStatus;

  @ApiProperty({ type: 'string', format: 'uuid' })
  @Expose()
  principalPersonId: string;

  @ApiProperty({ type: 'string', format: 'uuid', nullable: true })
  @Expose()
  principalSignatureFileId: string | null;

  @ApiPropertyOptional({ type: 'string', nullable: true })
  @Expose()
  rejectionReason?: string | null;
}

export class PoaResponse {
  @ApiProperty({ type: String })
  @Expose()
  poaRegistryType: string;

  @ApiProperty({ type: String })
  @Expose()
  poaNumber: string;

  @ApiProperty({ type: String })
  @Expose()
  relationshipType: string;

  @ApiProperty({ type: String })
  @IsDateString()
  @Expose()
  startDate: Date;

  @ApiProperty({ type: String })
  @IsDateString()
  @Expose()
  endDate: Date;

  @ApiProperty({ type: String })
  @IsDateString()
  @Expose()
  creationDate: Date;

  @ApiProperty({ type: PoaDataResponse })
  @Type(() => PoaDataResponse)
  @Expose()
  data: PoaDataResponse;
}

export class PoaCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ enum: PoaStatus, enumName: 'EPoaStatus' })
  status: PoaStatus;

  @Expose()
  @ApiProperty()
  number: string;
}
