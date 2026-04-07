import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class FileBufferResponse {
  @ApiProperty({ type: Number, isArray: true })
  @IsNumber({ allowNaN: false, allowInfinity: false }, { each: true })
  @IsArray()
  data: number[];

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  type: string;
}
