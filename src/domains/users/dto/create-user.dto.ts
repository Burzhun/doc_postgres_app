import { IsNotEmpty, IsString, IsUUID, Matches, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  login: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @Matches(/[0-9]/)
  @Matches(/[a-zA-Z]/)
  password: string;

  @IsUUID()
  personId: string;

  @IsUUID()
  spaceId: string;
}
