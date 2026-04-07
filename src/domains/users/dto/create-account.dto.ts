import { IsNotEmpty, IsString, IsUUID, Matches, MinLength } from 'class-validator';

export class CreateAccountDto {
  @IsUUID()
  personId: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  @Matches(/[0-9a-zA-Z-.\-]/)
  login: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @Matches(/[0-9]/)
  @Matches(/[a-zA-Z]/)
  password: string;
}
