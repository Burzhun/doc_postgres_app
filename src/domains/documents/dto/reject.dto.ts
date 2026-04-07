import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RejectDto {
  @ApiProperty({ type: String, nullable: false })
  @IsString()
  @IsNotEmpty()
  reason: string;
}
