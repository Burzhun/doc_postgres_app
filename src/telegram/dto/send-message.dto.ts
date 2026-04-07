import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';
import {
  EMPTY_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
} from 'src/shared/lib/validation-messages';

export class SendTelegramMessageDto {
  @ApiProperty({
    description: 'Номер телефона в международном формате',
    example: '+79001234567',
    nullable: true,
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @Matches(/^\+7[0-9]{10}$/, {
    message:
      'Некорректный формат телефона, должен быть в международном формате (например: +79123456789)',
  })
  phone: string;

  @ApiProperty()
  @IsString()
  message: string;
}
