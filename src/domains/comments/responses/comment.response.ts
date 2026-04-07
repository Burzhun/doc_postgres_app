import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

class CommentResponsePerson {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;
}

export class CommentResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: CommentResponsePerson })
  @Type(() => CommentResponsePerson)
  person: CommentResponsePerson;

  @Expose()
  @ApiProperty()
  text: string;

  @Expose()
  @ApiProperty({ type: Date })
  createdAt: Date;
}
