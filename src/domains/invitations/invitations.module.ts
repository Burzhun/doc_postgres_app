import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MailModule } from '../../mail/mail.module';
import { SmsModule } from '../../sms/sms.module';

import { InvitationEntity } from './entities/invitation.entity';
import { InvitationsService } from './invitations.service';

@Module({
  imports: [SmsModule, MailModule, TypeOrmModule.forFeature([InvitationEntity])],
  providers: [InvitationsService],
  exports: [InvitationsService],
})
export class InvitationsModule {}
