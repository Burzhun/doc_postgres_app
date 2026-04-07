import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateSpaceDto {
  @ApiProperty({ description: 'Название пространства' })
  @IsNotEmpty()
  @IsString()
  name: string;
}
