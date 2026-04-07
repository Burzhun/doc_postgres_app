import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class SignNqesDto {
  @ApiProperty({ description: 'Токен активации УНЭП' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ description: 'Код активации УНЭП, полученный по сотрудником' })
  @IsString()
  @IsNotEmpty()
  code: string;
}
