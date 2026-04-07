import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsString } from 'class-validator';

export class CreateAnnulingDocumentDto {
  @ApiProperty({ type: String, nullable: false })
  @IsString()
  annulingReason: string;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true })
  date: string;
}
