import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserEntity } from '../users/entities/user.entity';

import { SubstitutorEntity } from './entities/substitutor.entity';
import { SubstitutorsController } from './substitutors.controller';
import { SubstitutorsService } from './substitutors.service';

@Module({
  imports: [TypeOrmModule.forFeature([SubstitutorEntity, UserEntity])],
  providers: [SubstitutorsService],
  controllers: [SubstitutorsController],
})
export class SubstitutorsModule {}
